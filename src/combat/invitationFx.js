// The Last Invitation: a dark, broken seal on the ground and fine blood threads.
// Call only on skill casts. Existing fx pools own the lifetime; no render-loop allocations or extra lights.
export function drawInvitation(fx, x, y, z, R, power, points) {
  const r = Math.min(30, R), steps = 16, red = 0x74101e, ash = 0x4a302f;
  // Segmented seal, not a solid wall or flash: clear centre, even at narrow FOV.
  for (let i = 0; i < steps; i++) {
    const a = i * Math.PI * 2 / steps, b = a + Math.PI * 2 / steps * 0.72;
    fx.line(x + Math.cos(a) * r, y + 0.09, z + Math.sin(a) * r, x + Math.cos(b) * r, y + 0.09, z + Math.sin(b) * r, i % 2 ? ash : red, 0.55 * power);
    fx.emit(x + Math.cos(a) * r * 0.6, y + 0.12, z + Math.sin(a) * r * 0.6, Math.cos(a) * 1.2, 0.4, Math.sin(a) * 1.2, 0.12, red, 0.5, { a: 0.45, drag: 2 });
  }
  // Six inward-facing sepals make a broken funeral flower, leaving the centre and reticle clear.
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3, b=a+.18, c=a-.18, rr=r*.73;
    const sx=x+Math.cos(a)*r*.44, sz=z+Math.sin(a)*r*.44;
    fx.line(sx,y+.12,sz,x+Math.cos(b)*rr,y+.08,z+Math.sin(b)*rr,ash,.78*power);
    fx.line(x+Math.cos(c)*rr,y+.08,z+Math.sin(c)*rr,sx,y+.12,sz,red,.78*power);
  }
  for (let i = 0; i < Math.min(8, points.length); i++) {
    const p = points[i], ax = x + (p.x - x) * 0.14, az = z + (p.z - z) * 0.14;
    const mx = (ax + p.x) * 0.5, mz = (az + p.z) * 0.5, my = Math.min(y + 0.45, p.y);
    const tone = p.mark ? red : ash;
    fx.line(ax, y + 0.16, az, mx, my, mz, tone, 0.36 * power);
    fx.line(mx, my, mz, p.x, p.y, p.z, tone, 0.48 * power);
    if (p.mark) {
      for (let j = 0; j < 5; j++) { const a = j * Math.PI * 2 / 5; fx.emit(p.x, p.y, p.z, Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8, 0.13, red, 0.5, { a: 0.65, g: -1.2, drag: 2 }); }
    }
  }
}
