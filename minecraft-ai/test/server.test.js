import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { after, test } from 'node:test';
import { WebSocket } from 'ws';
import { parseTrigger } from '../server/agent.js';
import { buildCommands } from '../server/build.js';
import { startServer } from '../server/index.js';
import { splitText } from '../server/minecraft.js';

const cleanup = [];
after(() => cleanup.forEach((f) => f()));

// Поддельные Minecraft и нейросеть: проверяют весь путь от чата до команд.
async function setup(replies, { addon = true, apiKey = 'k' } = {}) {
  const requests = [];
  const ai = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    requests.push(JSON.parse(raw));
    const next = replies.shift();
    if (typeof next === 'number') { res.statusCode = next; return res.end('{}'); }
    if (next === 'hang') return;
    res.end(JSON.stringify({ choices: [{ message: next }] }));
  }).listen(0, '127.0.0.1');
  await once(ai, 'listening');
  const server = startServer({ port: 0, owner: '', apiKey, model: 'm', baseUrl: `http://127.0.0.1:${ai.address().port}` });
  await once(server, 'listening');
  const game = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  cleanup.push(() => { game.terminate(); server.close(); ai.closeAllConnections(); ai.close(); });
  const commands = [];
  game.on('message', (raw) => {
    const { header, body } = JSON.parse(raw);
    if (header.messagePurpose !== 'commandRequest') return;
    const c = body.commandLine;
    commands.push(c);
    let out = { statusCode: 0, statusMessage: 'ok' };
    if (c === 'getlocalplayername') out = { statusCode: 0, localplayername: 'Steve' };
    if (c === 'ai:state') out = addon
      ? { statusCode: 0, statusMessage: JSON.stringify({ player: { x: 10.5, y: 64, z: 20.5, yaw: 0 } }) }
      : { statusCode: -2147483648, statusMessage: 'Unknown command' };
    if (c === 'querytarget @s') out = { statusCode: 0, details: JSON.stringify([{ position: { x: 10.5, y: 65.62, z: 20.5 }, yRot: 90 }]) };
    if (c.startsWith('testfor') && !addon) out = { statusCode: -1, statusMessage: 'No targets' };
    game.send(JSON.stringify({ header: { requestId: header.requestId, messagePurpose: 'commandResponse' }, body: out }));
  });
  const until = async (match) => {
    for (let i = 0; i < 300; i++) {
      const hit = commands.find((c) => c.includes(match));
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 10));
    }
    assert.fail(`Не дождались "${match}": ${commands.join(' | ')}`);
  };
  const chat = (message, sender = 'Steve') => game.send(JSON.stringify({
    header: { messagePurpose: 'event', eventName: 'PlayerMessage' }, body: { type: 'chat', sender, message },
  }));
  await until(apiKey ? 'Я на связи' : 'Связь с игрой');
  return { commands, requests, until, chat };
}
const call = (name, args) => ({ content: null, tool_calls: [{ id: '1', type: 'function', extra_content: { sig: 'x' }, function: { name, arguments: JSON.stringify(args) } }] });

test('обращение', () => {
  assert.equal(parseTrigger('ии, построй дом'), 'построй дом');
  assert.equal(parseTrigger('ИИ привет'), 'привет');
  assert.equal(parseTrigger('ии'), '');
  assert.equal(parseTrigger('иионный'), null);
  assert.equal(parseTrigger('привет ии'), null);
});

test('длинный текст режется без потерь', () => {
  const text = 'слово '.repeat(200).trim();
  const parts = splitText(text);
  assert.ok(parts.every((p) => Buffer.byteLength(p) <= 380));
  assert.equal(parts.join(' '), text);
});

test('поворот постройки', () => {
  const at = (yaw) => buildCommands([{ from: [1, 0, 2], block: 'stone' }], { x: 0.5, y: 64, z: 0.5, yaw })[0];
  assert.equal(at(0), 'fill -1 64 5 -1 64 5 stone replace');
  assert.equal(at(90), 'fill -5 64 -1 -5 64 -1 stone replace');
  assert.equal(at(-180), 'fill 1 64 -5 1 64 -5 stone replace');
  assert.equal(at(-90), 'fill 5 64 1 5 64 1 stone replace');
  assert.throws(() => buildCommands([{ from: [0, 0, 0], block: 'stone\nop x' }], { x: 0, y: 0, z: 0, yaw: 0 }));
  assert.ok(buildCommands([{ from: [-64, 0, -64], to: [64, 9, 64], block: 'air' }], { x: 0, y: 0, z: 0, yaw: 0 }).length > 1);
});

test('стройка, память и сохранение подписи', async () => {
  const g = await setup([call('build', { parts: [{ from: [0, 0, 0], to: [2, 2, 2], block: 'oak_planks', mode: 'hollow' }] }), { content: 'Готово!' }, { content: 'Второй' }]);
  g.chat('ии построй куб');
  await g.until('fill 8 64 23 10 66 25 oak_planks hollow');
  await g.until('Готово!');
  assert.equal(g.requests[1].messages.at(-2).tool_calls[0].extra_content.sig, 'x');
  g.chat('ии что ты построил?');
  await g.until('Второй');
  assert.ok(g.requests[2].messages.length > 5);
});

test('запрещённая команда не выполняется, чужой игрок не слушается', async () => {
  const g = await setup([call('run_commands', { commands: ['execute as @a run op Bob'] }), { content: 'Нельзя' }]);
  g.chat('ии дай алмаз', 'Bob');
  g.chat('ии сделай оператора');
  await g.until('Нельзя');
  assert.ok(!g.commands.some((c) => c.includes('op Bob')));
  assert.equal(g.requests.length, 2);
});

test('без аддона: честная ошибка и запасное определение позиции', async () => {
  const g = await setup([call('build', { parts: [{ from: [0, 0, 0], block: 'stone' }] }), { content: 'Есть' }], { addon: false });
  g.chat('ии за мной');
  await g.until('Аддон включён');
  g.chat('ии поставь камень');
  await g.until('fill 7 64 20 7 64 20 stone');
});

test('стоп прерывает нейросеть, лимит объясняется, следующий запрос работает', async () => {
  const g = await setup(['hang', 429, { content: 'Снова тут' }]);
  g.chat('ии думай долго');
  while (!g.requests.length) await new Promise((r) => setTimeout(r, 10));
  g.chat('ии стоп');
  await g.until('Остановился');
  g.chat('ии ещё');
  await g.until('кончился лимит');
  g.chat('ии а теперь');
  await g.until('Снова тут');
});

test('без ключа работает связь и приказы', async () => {
  const g = await setup([], { apiKey: '' });
  g.chat('ии, за мной!');
  assert.match(await g.until('scriptevent ai:act'), /"a":"follow","p":"Steve"/);
  g.chat('ии построй дом');
  await g.until('npm run setup');
});
