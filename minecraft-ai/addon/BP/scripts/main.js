import { BlockVolume, CommandPermissionLevel, CustomCommandStatus, system, world } from '@minecraft/server';

const TYPE = 'gamev1:ai';
const RADIUS = 16;
const SPEED = 0.45; // блоков за тик, когда моб летит к цели

let job = 0; // номер текущего дела: новое дело отменяет старое

const say = (text) => world.sendMessage(`§b<ИИ>§r ${text}`);
const round = (v) => ({ x: Math.round(v.x * 10) / 10, y: Math.round(v.y * 10) / 10, z: Math.round(v.z * 10) / 10 });
const wait = (ticks) => system.waitTicks(ticks);

function findBody() {
  for (const id of ['overworld', 'nether', 'the_end']) {
    const [body] = world.getDimension(id).getEntities({ type: TYPE });
    if (body) return body;
  }
}

function getBody(player) {
  const body = findBody();
  if (body) return body;
  const created = player.dimension.spawnEntity(TYPE, player.location);
  created.nameTag = 'ИИ';
  created.getComponent('minecraft:tameable')?.tame(player);
  return created;
}

function come(body, player) {
  body.teleport(player.location, { dimension: player.dimension });
}

// Ведёт моба к точке по прямой. Возвращает false, если дело отменили.
async function moveTo(body, target, reach, isActive) {
  for (let tick = 0; tick < 600; tick++) {
    if (!isActive() || !body.isValid) return false;
    const { x, y, z } = body.location;
    const d = { x: target.x - x, y: target.y - y, z: target.z - z };
    const distance = Math.hypot(d.x, d.y, d.z);
    if (distance <= reach) return true;
    const k = Math.min(SPEED, distance) / distance;
    body.teleport({ x: x + d.x * k, y: y + d.y * k, z: z + d.z * k }, { facingLocation: target });
    await wait(1);
  }
  body.teleport(target);
  return true;
}

async function goTo(body, target, isActive) {
  if (await moveTo(body, target, 0.5, isActive)) say('Я на месте.');
}

async function mine(body, player, names, count, isActive) {
  const { dimension } = body;
  const c = body.location;
  const { min, max } = dimension.heightRange;
  const volume = new BlockVolume(
    { x: Math.floor(c.x) - RADIUS, y: Math.max(min, Math.floor(c.y) - RADIUS), z: Math.floor(c.z) - RADIUS },
    { x: Math.floor(c.x) + RADIUS, y: Math.min(max - 1, Math.floor(c.y) + RADIUS), z: Math.floor(c.z) + RADIUS },
  );
  const includeTypes = names.map((n) => `minecraft:${n}`);
  const left = [...dimension.getBlocks(volume, { includeTypes }, true).getBlockLocationIterator()];
  let done = 0;
  while (done < count && left.length) {
    const here = body.location;
    const far = (p) => (p.x - here.x) ** 2 + (p.y - here.y) ** 2 + (p.z - here.z) ** 2;
    let best = 0;
    for (let i = 1; i < left.length; i++) if (far(left[i]) < far(left[best])) best = i;
    const [pos] = left.splice(best, 1);
    if (!(await moveTo(body, { x: pos.x + 0.5, y: pos.y, z: pos.z + 0.5 }, 1.8, isActive))) return;
    await wait(8);
    if (!isActive()) return;
    // Пока моб шёл, блок мог сломать игрок.
    if (!includeTypes.includes(dimension.getBlock(pos)?.typeId)) continue;
    const at = `${pos.x} ${pos.y} ${pos.z}`;
    if (player.isValid && player.dimension.id === dimension.id) {
      const p = player.location;
      dimension.runCommand(`loot spawn ${p.x.toFixed(1)} ${(p.y + 0.5).toFixed(1)} ${p.z.toFixed(1)} mine ${at} minecraft:diamond_pickaxe`);
      dimension.runCommand(`setblock ${at} air`);
    } else dimension.runCommand(`setblock ${at} air destroy`);
    done++;
  }
  say(done ? `Готово, добыл: ${done}${done < count ? '. Рядом больше нет.' : '.'}` : 'Рядом такого не нашёл.');
}

async function work(body, task, after) {
  const id = ++job;
  const isActive = () => id === job;
  body.triggerEvent('ai:stay');
  try {
    await task(isActive);
  } catch (e) {
    console.warn(`ai: ${e}`);
    say('Не получилось доделать, что-то помешало.');
  }
  if (isActive() && body.isValid) body.triggerEvent(after);
}

function act({ a: action, p: owner, b: blocks, n: count, t }) {
  const players = world.getPlayers();
  const player = players.find((p) => p.name === owner) ?? players[0];
  if (!player) return;
  job++;

  if (action === 'dismiss') {
    findBody()?.remove();
    return;
  }
  const body = getBody(player);
  switch (action) {
    case 'come':
    case 'follow':
    case 'guard':
      if (action === 'come' || body.dimension.id !== player.dimension.id) come(body, player);
      body.triggerEvent(action === 'guard' ? 'ai:guard' : 'ai:follow');
      break;
    case 'stay':
    case 'stop':
      body.triggerEvent('ai:stay');
      break;
    case 'goto':
      work(body, (isActive) => goTo(body, { x: t[0] + 0.5, y: t[1], z: t[2] + 0.5 }, isActive), 'ai:stay');
      break;
    case 'mine':
      come(body, player);
      work(body, (isActive) => mine(body, player, blocks, count, isActive), 'ai:follow');
      break;
  }
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id !== 'ai:act') return;
  try {
    act(JSON.parse(message));
  } catch (e) {
    console.warn(`ai: ${e}`);
    say(`Ошибка в аддоне: ${e}`);
  }
}, { namespaces: ['ai'] });

// Команда /ai:state отдаёт серверу то, что видит игрок.
function state({ sourceEntity }) {
  const player = sourceEntity ?? world.getPlayers()[0];
  if (!player) return { status: CustomCommandStatus.Failure };
  const mobs = {};
  for (const e of player.dimension.getEntities({ location: player.location, maxDistance: 20, excludeTypes: ['minecraft:player', 'minecraft:item', TYPE] })) {
    const name = e.typeId.replace('minecraft:', '');
    mobs[name] = (mobs[name] ?? 0) + 1;
  }
  const body = findBody();
  const result = {
    player: { ...round(player.location), yaw: Math.round(player.getRotation().y) },
    health: Math.round(player.getComponent('minecraft:health')?.currentValue ?? 0),
    dimension: player.dimension.id.replace('minecraft:', ''),
    hand: player.getComponent('minecraft:equippable')?.getEquipment('Mainhand')?.typeId.replace('minecraft:', '') ?? null,
    look: player.getBlockFromViewDirection({ maxDistance: 16 })?.block.typeId.replace('minecraft:', '') ?? null,
    time: world.getTimeOfDay(),
    mobs,
    companion: body ? round(body.location) : null,
  };
  return { status: CustomCommandStatus.Success, message: JSON.stringify(result) };
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
  customCommandRegistry.registerCommand({
    name: 'ai:state',
    description: 'Состояние игрока для ИИ',
    permissionLevel: CommandPermissionLevel.GameDirectors,
    cheatsRequired: true,
  }, state);
});
