import { AiError, chat } from './ai.js';
import { buildCommands, facing } from './build.js';

const MAX_STEPS = 6;
const MAX_TURNS = 8;
const FORBIDDEN = /(^|[\s/])(op|deop|stop|kick|ban|allowlist|whitelist|permission|reload|transfer|wsserver|connect|scriptevent|changesetting)(\s|$)/i;

const SYSTEM = `Ты - ИИ-напарник игрока в Minecraft Bedrock Edition. У тебя есть тело: моб рядом с игроком.
Отвечай по-русски, живо и коротко (1-3 предложения), без markdown: текст идёт в игровой чат.
Если игрок просит что-то сделать - делай это инструментами, а не описывай. Не говори, что сделал, если инструмент вернул ошибку.
Команды пиши в синтаксисе Bedrock, не Java: например "give @s diamond 5", "effect @s speed 60 1", "time set day", "summon zombie ~ ~ ~". @s - это игрок.
Телом управляй через companion. Добыча идёт сама, о её конце напарник сообщит в чат.
Строй через build одним вызовом и продумай форму: пол, стены (mode hollow или отдельные части), дверной проём из air размером 1x2 на ближней к игроку стороне, окна, крыша, свет.
Необратимое или опасное для мира (стереть большую территорию, убить всех) делай только по прямой просьбе игрока.`;

const fn = (name, description, properties, required) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required } },
});
const point = { type: 'array', items: { type: 'integer' }, description: '[вправо, вверх, вперёд] относительно точки в 3 блоках перед игроком на уровне его ног' };

export const TOOLS = [
  fn('run_commands', 'Выполнить команды Minecraft Bedrock от имени игрока.', {
    commands: { type: 'array', items: { type: 'string' }, description: 'До 20 команд' },
  }, ['commands']),
  fn('build', 'Построить что-нибудь перед игроком. Части ставятся по порядку, поздние заменяют ранние. up=-1 - это слой земли, туда кладут пол.', {
    parts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          from: point, to: point,
          block: { type: 'string', description: 'ID блока Bedrock, например oak_planks, glass, air' },
          mode: { type: 'string', enum: ['replace', 'hollow', 'outline', 'keep'] },
        },
        required: ['from', 'to', 'block'],
      },
    },
  }, ['parts']),
  fn('companion', 'Управлять телом напарника. follow - идти за игроком, stay - стоять, come - подойти, guard - ходить следом и бить монстров, goto - идти в точку x y z, mine - добыть блоки рядом и отдать игроку, stop - бросить дело, dismiss - исчезнуть.', {
    action: { type: 'string', enum: ['follow', 'stay', 'come', 'guard', 'goto', 'mine', 'stop', 'dismiss'] },
    blocks: { type: 'array', items: { type: 'string' }, description: 'Для mine: ID блоков, например ["iron_ore","deepslate_iron_ore"]' },
    count: { type: 'integer', description: 'Для mine: сколько, 1-64' },
    x: { type: 'integer' }, y: { type: 'integer' }, z: { type: 'integer' },
  }, ['action']),
];

// Простые приказы понимаем сами: мгновенно и без расхода лимита нейросети.
const QUICK = [
  [/^(стоп|хватит|stop)$/, 'stop', 'Остановился.'],
  [/^(за мной|иди за мной|следуй за мной)$/, 'follow', 'Иду за тобой!'],
  [/^(стой|жди|стой тут|жди тут|стой здесь|жди здесь)$/, 'stay', 'Стою здесь.'],
  [/^(ко мне|иди сюда|подойди|приди|появись)$/, 'come', 'Я тут!'],
  [/^(охраняй|защищай|охраняй меня|защищай меня)$/, 'guard', 'Прикрываю тебя!'],
  [/^(исчезни|уйди|пропади)$/, 'dismiss', 'Пока! Позови, если что.'],
];

export function parseTrigger(text) {
  return text.match(/^\s*(?:ии|ai)(?:[\s,:!.]+(.*))?$/isu)?.[1]?.trim() ?? (/^\s*(?:ии|ai)\s*$/iu.test(text) ? '' : null);
}

export class Agent {
  constructor(mc, config, owner = '') {
    this.mc = mc;
    this.config = config;
    this.owner = owner;
    this.turns = [];
    this.queue = Promise.resolve();
    this.abort = new AbortController();
  }

  onChat(sender, text) {
    const request = parseTrigger(text);
    if (request === null) return this.queue;
    this.owner ||= sender;
    if (sender !== this.owner) return this.queue;
    console.log(`[${sender}] ${request}`);

    const plain = request.toLowerCase().replace(/[.!?]+$/, '');
    const quick = QUICK.find(([re]) => re.test(plain));
    if (quick) {
      if (quick[1] === 'stop') {
        this.abort.abort();
        this.abort = new AbortController();
      }
      return this.#quick(quick[1], quick[2]).catch((e) => console.error(e));
    }
    if (!request) return this.mc.say('Я тут! Напиши, например: ии, построй домик');
    if (!this.config.apiKey) return this.mc.say('Связь с игрой работает! Осталось добавить ключ: останови сервер и запусти npm run setup');

    const { signal } = this.abort;
    this.queue = this.queue.then(() => this.#answer(request, signal)).catch(async (e) => {
      if (signal.aborted) return;
      console.error(e);
      await this.mc.say(e instanceof AiError ? `Не получилось: ${e.message}.` : 'Что-то сломалось, подробности в Termux.');
    });
    return this.queue;
  }

  async #quick(action, reply) {
    const result = await this.#companion({ action });
    await this.mc.say(result.ok ? reply : 'Тело не отвечает. Аддон включён в этом мире?');
  }

  // Состояние даёт аддон; если его нет, хватит обычной команды querytarget.
  async #state() {
    const custom = await this.mc.run('ai:state');
    try {
      const s = JSON.parse(custom.message);
      if (s.player) return s;
    } catch { /* аддон не включён */ }
    const res = await this.mc.run('querytarget @s');
    try {
      const details = res.body.details;
      const [t] = typeof details === 'string' ? JSON.parse(details) : details;
      const { x, y, z } = t.position;
      // querytarget отдаёт высоту глаз, а не ног.
      return { player: { x, y: y - 1.62, z, yaw: t.yRot }, addon: false };
    } catch {
      return null;
    }
  }

  async #companion({ action, blocks, count, x, y, z }) {
    const payload = { a: action, p: this.owner };
    if (action === 'mine') {
      const ids = (blocks ?? []).map((b) => String(b).replace(/^minecraft:/, ''));
      if (!ids.length || ids.length > 8 || !ids.every((b) => /^[a-z0-9_]{1,40}$/.test(b))) throw new Error('Для mine нужны 1-8 ID блоков');
      payload.b = ids;
      payload.n = Math.max(1, Math.min(64, Math.trunc(count) || 1));
    }
    if (action === 'goto') {
      if (![x, y, z].every(Number.isFinite)) throw new Error('Для goto нужны x, y, z');
      payload.t = [x, y, z];
    }
    const sent = await this.mc.run(`scriptevent ai:act ${JSON.stringify(payload)}`);
    if (!sent.ok || action === 'dismiss') return sent;
    // scriptevent успешен и без аддона, поэтому проверяем, что моб действительно есть.
    const body = await this.mc.run('testfor @e[type=gamev1:ai]');
    return body.ok ? sent : { ok: false, message: 'моба нет: похоже, аддон не включён в этом мире' };
  }

  async #tool(name, args, signal) {
    if (name === 'companion') {
      const r = await this.#companion(args);
      return r.ok ? 'Приказ передан напарнику.' : `Ошибка: ${r.message}`;
    }
    let commands;
    if (name === 'run_commands') {
      commands = args.commands;
      if (!Array.isArray(commands) || !commands.length || commands.length > 20) throw new Error('Нужно от 1 до 20 команд');
      const bad = commands.find((c) => typeof c !== 'string' || FORBIDDEN.test(c));
      if (bad !== undefined) throw new Error(`Команда запрещена: ${bad}`);
    } else if (name === 'build') {
      const state = await this.#state();
      if (!state) throw new Error('Не удалось узнать, где стоит игрок');
      commands = buildCommands(args.parts, state.player);
    } else throw new Error(`Нет инструмента ${name}`);

    const results = [];
    for (const command of commands) {
      if (signal.aborted) break;
      results.push(await this.mc.run(command));
    }
    // "Уже такие блоки" - не ошибка, поэтому тексты игры отдаём нейросети как есть.
    const lines = results.map((r, i) => (name === 'build' && r.ok ? '' : `${commands[i]} -> ${r.ok ? 'ок' : 'ОШИБКА'}: ${r.message}`)).filter(Boolean);
    return `Успешно ${results.filter((r) => r.ok).length} из ${commands.length}.\n${lines.join('\n')}`.slice(0, 3000);
  }

  async #answer(request, signal) {
    if (signal.aborted) return;
    const state = await this.#state();
    const info = state ? JSON.stringify({ ...state, смотрит_на: facing(state.player.yaw).name }) : 'неизвестно';
    const turn = [{ role: 'user', content: `[Состояние игры: ${info}]\n${request}` }];

    for (let step = 0; step < MAX_STEPS; step++) {
      const messages = [{ role: 'system', content: SYSTEM }, ...this.turns.flat(), ...turn];
      const reply = await chat(this.config, messages, TOOLS, signal);
      turn.push(reply);
      if (reply.content.trim()) await this.mc.say(reply.content);
      if (!reply.tool_calls) {
        if (!reply.content.trim() && step === 0) await this.mc.say('Не понял, скажи по-другому.');
        break;
      }
      for (const call of reply.tool_calls) {
        let content;
        try {
          signal.throwIfAborted();
          content = await this.#tool(call.function.name, JSON.parse(call.function.arguments || '{}'), signal);
        } catch (e) {
          if (signal.aborted) throw e;
          content = `Ошибка: ${e.message}`;
        }
        console.log(`  ${call.function.name}: ${content.split('\n')[0]}`);
        turn.push({ role: 'tool', tool_call_id: call.id, content });
      }
      if (step === MAX_STEPS - 1) {
        const content = 'Это слишком длинная задача, я остановился. Скажи "ии, продолжай".';
        turn.push({ role: 'assistant', content });
        await this.mc.say(content);
      }
    }
    // Запоминаем только завершённые ходы, чтобы история не оборвалась посреди вызова инструмента.
    this.turns = [...this.turns, turn].slice(-MAX_TURNS);
  }
}
