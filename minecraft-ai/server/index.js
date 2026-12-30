import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { Agent } from './agent.js';
import { loadConfig } from './config.js';
import { MinecraftConnection } from './minecraft.js';

export function startServer(config) {
  // Только 127.0.0.1: подключиться может лишь игра на этом же телефоне.
  const server = new WebSocketServer({ host: '127.0.0.1', port: config.port });
  server.on('connection', async (socket, req) => {
    console.log('Minecraft подключился', req.headers['sec-websocket-protocol'] ?? '');
    let agent;
    const mc = new MinecraftConnection(socket, (sender, text) => agent?.onChat(sender, text));
    socket.on('error', (e) => console.error('Ошибка соединения:', e.message));
    socket.on('close', (code) => {
      agent?.abort.abort();
      console.log(`Minecraft отключился (код ${code})`);
    });
    let owner = config.owner;
    if (!owner) {
      const res = await mc.run('getlocalplayername');
      if (res.ok) owner = res.body?.localplayername ?? res.message;
    }
    agent = new Agent(mc, config, owner);
    await mc.say(config.apiKey ? 'Я на связи! Пиши: ии, привет' : 'Связь с игрой работает! Ключ нейросети ещё не настроен.');
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  const server = startServer(config);
  server.on('listening', () => {
    console.log(`Сервер работает. В чате Minecraft напиши:\n\n  /connect 127.0.0.1:${config.port}\n`);
    if (!config.apiKey) console.log('Ключа нейросети пока нет: добавить можно через npm run setup');
  });
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? 'Сервер уже запущен в другом окне Termux.' : e.message);
    process.exit(1);
  });
}
