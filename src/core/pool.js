// Generic object pool. Instanced meshes read `active` items each frame.
export function makePool(create, size) {
  const items = Array.from({ length: size }, (_, i) => Object.assign(create(i), { _i: i, active: false }));
  const free = items.map((_, i) => size - 1 - i);
  return {
    items,
    get() { const i = free.pop(); if (i === undefined) return null; items[i].active = true; return items[i]; },
    release(o) { if (!o.active) return; o.active = false; free.push(o._i); },
    reset() { free.length = 0; for (let i = size - 1; i >= 0; i--) { items[i].active = false; free.push(i); } },
    *active() { for (const o of items) if (o.active) yield o; },
    get count() { return size - free.length; },
  };
}
