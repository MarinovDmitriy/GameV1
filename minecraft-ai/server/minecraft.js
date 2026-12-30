import { randomUUID } from 'node:crypto';

const MAX_IN_FLIGHT = 40;

// Одно подключение Minecraft Bedrock (/connect): события чата и выполнение команд.
export class MinecraftConnection {
  constructor(socket, onChat) {
    this.socket = socket;
    this.onChat = onChat;
    this.pending = new Map();
    this.waiting = [];
    socket.on('message', (raw) => this.#receive(raw));
    socket.on('close', () => {
      for (const { finish } of [...this.pending.values()]) finish({ ok: false, message: 'Соединение закрыто' });
    });
    this.#send('subscribe', { eventName: 'PlayerMessage' });
  }

  #send(purpose, body, requestId = randomUUID()) {
    this.socket.send(JSON.stringify({
      header: { version: 1, requestId, messageType: 'commandRequest', messagePurpose: purpose },
      body,
    }));
  }

  #receive(raw) {
    let data;
    try { data = JSON.parse(raw.toString()); } catch { return; }
    const { header = {}, body = {} } = data;
    if (header.messagePurpose === 'event') {
      const name = header.eventName ?? body.eventName;
      const p = body.properties ?? body;
      const type = (p.type ?? p.MessageType ?? 'chat').toLowerCase();
      if (name === 'PlayerMessage' && type === 'chat') {
        this.onChat(p.sender ?? p.Sender ?? '', p.message ?? p.Message ?? '');
      }
      return;
    }
    this.pending.get(header.requestId)?.finish({
      ok: header.messagePurpose !== 'error' && (body.statusCode ?? 0) >= 0,
      message: body.statusMessage ?? '',
      body,
    });
  }

  // Всегда завершается: { ok, message, body }.
  async run(command) {
    if (this.pending.size >= MAX_IN_FLIGHT) await new Promise((r) => this.waiting.push(r));
    if (this.socket.readyState !== 1) {
      this.waiting.shift()?.();
      return { ok: false, message: 'Нет соединения с игрой' };
    }
    return new Promise((resolve) => {
      const id = randomUUID();
      const finish = (result) => {
        clearTimeout(timer);
        this.pending.delete(id);
        this.waiting.shift()?.();
        resolve(result);
      };
      const timer = setTimeout(() => finish({ ok: false, message: 'Игра не ответила на команду' }), 10_000);
      this.pending.set(id, { finish });
      this.#send('commandRequest', { version: 1, commandLine: command.replace(/^\//, ''), origin: { type: 'player' } }, id);
    });
  }

  async say(text) {
    for (const part of splitText(text)) {
      await this.run(`tellraw @a ${JSON.stringify({ rawtext: [{ text: `§b<ИИ>§r ${part}` }] })}`);
    }
  }
}

// Длина команды через WebSocket ограничена, поэтому длинный ответ режем (по байтам, русские буквы занимают 2).
export function splitText(text, maxBytes = 380) {
  const parts = [];
  for (const line of text.split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
    let current = '';
    for (const word of line.split(' ').flatMap((w) => w.match(/.{1,90}/gsu) ?? [])) {
      const next = current ? `${current} ${word}` : word;
      if (Buffer.byteLength(next) > maxBytes) {
        parts.push(current);
        current = word;
      } else current = next;
    }
    if (current) parts.push(current);
  }
  return parts.slice(0, 12);
}
