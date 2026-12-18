export function makeEvents() {
  const map = new Map();
  return {
    on(name, fn) { (map.get(name) ?? map.set(name, new Set()).get(name)).add(fn); return () => map.get(name)?.delete(fn); },
    emit(name, data) { map.get(name)?.forEach((fn) => fn(data)); },
    clear() { map.clear(); },
  };
}
