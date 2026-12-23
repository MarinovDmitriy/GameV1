// Shaders are compiled and textures decoded + uploaded the first time they are DRAWN, which in a fight is a visible freeze
// (Windows drivers need tens of ms per shader). warm() does all of it ahead: under the black screen of a location change, or bit by bit on the title.
export async function warm(renderer, list, { gentle = false, limit = 8000, visibleOnly = false } = {}) {
  const t0 = performance.now(), seen = new Set(), late = () => performance.now() - t0 > limit;
  const frame = () => new Promise((r) => { setTimeout(r, gentle ? 24 : 0); });
  for (const [scene] of list) scene[visibleOnly ? 'traverseVisible' : 'traverse']((o) => { for (const m of [].concat(o.material ?? [])) for (const k in m) if (m[k]?.isTexture && !m[k].isRenderTargetTexture && m[k].image) seen.add(m[k]); });
  let mark = performance.now();
  for (const t of seen) {
    if (late()) return;
    if (t.image.complete === false) await Promise.race([t.image.decode?.().catch(() => {}), new Promise((r) => { setTimeout(r, 400); })]);
    renderer.initTexture(t);
    if (performance.now() - mark > (gentle ? 4 : 60)) { await frame(); mark = performance.now(); }
  }
  for (const [scene, camera] of list) await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => { setTimeout(r, Math.max(0, limit - (performance.now() - t0))); })]);
}
