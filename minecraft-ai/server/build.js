// Перевод постройки из координат "вправо / вверх / вперёд от игрока" в команды /fill.
const LIMIT = 64;
const MAX_PARTS = 150;
const MAX_FILL = 32768;
const MODES = ['replace', 'hollow', 'outline', 'keep'];

export function facing(yaw) {
  const i = ((Math.round(yaw / 90) % 4) + 4) % 4;
  return [
    { name: 'юг (+z)', x: 0, z: 1 },
    { name: 'запад (-x)', x: -1, z: 0 },
    { name: 'север (-z)', x: 0, z: -1 },
    { name: 'восток (+x)', x: 1, z: 0 },
  ][i];
}

export function buildCommands(parts, player) {
  if (!Array.isArray(parts) || !parts.length) throw new Error('parts должен быть непустым списком');
  if (parts.length > MAX_PARTS) throw new Error(`Не больше ${MAX_PARTS} частей за раз`);
  const f = facing(player.yaw);
  const base = { x: Math.floor(player.x) + f.x * 3, y: Math.floor(player.y), z: Math.floor(player.z) + f.z * 3 };
  const toWorld = ([right, up, forward]) => [
    base.x - f.z * right + f.x * forward,
    base.y + up,
    base.z + f.x * right + f.z * forward,
  ];

  return parts.flatMap(({ from, to = from, block, mode = 'replace' }, n) => {
    for (const p of [from, to]) {
      if (!Array.isArray(p) || p.length !== 3 || !p.every((v) => Number.isInteger(v) && Math.abs(v) <= LIMIT)) {
        throw new Error(`Часть ${n}: координаты - три целых числа от -${LIMIT} до ${LIMIT}`);
      }
    }
    if (!/^[a-z0-9_:]+(\s?\[[^\]\r\n]*\])?$/.test(block ?? '')) throw new Error(`Часть ${n}: неверный блок`);
    if (!MODES.includes(mode)) throw new Error(`Часть ${n}: неверный mode`);
    const a = toWorld(from), b = toWorld(to);
    const lo = a.map((v, i) => Math.min(v, b[i])), hi = a.map((v, i) => Math.max(v, b[i]));
    const layer = (hi[0] - lo[0] + 1) * (hi[2] - lo[2] + 1);
    const height = Math.floor(MAX_FILL / layer);
    const tall = hi[1] - lo[1] + 1;
    if (tall > height && (mode === 'hollow' || mode === 'outline')) throw new Error(`Часть ${n}: слишком большая для ${mode}`);
    const commands = [];
    for (let y = lo[1]; y <= hi[1]; y += height) {
      commands.push(`fill ${lo[0]} ${y} ${lo[2]} ${hi[0]} ${Math.min(y + height - 1, hi[1])} ${hi[2]} ${block} ${mode}`);
    }
    return commands;
  });
}
