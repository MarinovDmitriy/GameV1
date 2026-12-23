# Uploaded gun -> noir viewmodel GLB (v0.21). Successor of convert_gun.py: textures recoloured (candy colours -> dried blood,
# whites -> smoked steel, AO multiplied in), planes cut away, named moving parts, engraved name, extra Blender-built parts.
#   <blender-python> -I tools/pipeline/py/noir_gun.py <id> <asset root> <out dir>      (then tools/pipeline/gt/gunpack.mjs)
# gun space: Blender +Y = barrel forward (three -Z), +Z up, origin = trigger blade.
import bpy, bmesh, sys, os, re, math, glob, mathutils, importlib.util
import numpy as np
ID, ROOT, OUT = sys.argv[-3:]
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('guns_cfg', os.path.join(HERE, 'noir_guns_cfg.py')); C_ = importlib.util.module_from_spec(spec); spec.loader.exec_module(C_)
cfg = C_.GUNS[ID]
V = mathutils.Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
src = os.path.join(ROOT, cfg['src']); ext = src.lower().rsplit('.', 1)[1]
{'usdc': lambda: bpy.ops.wm.usd_import(filepath=src), 'fbx': lambda: bpy.ops.import_scene.fbx(filepath=src),
 'obj': lambda: bpy.ops.wm.obj_import(filepath=src), 'glb': lambda: bpy.ops.import_scene.gltf(filepath=src)}[ext]()
sc = bpy.context.scene
for o in list(sc.objects):
    if o.type == 'MESH' and (not re.search(cfg.get('keep', '.'), o.name) or re.search(cfg.get('drop', '^$'), o.name)): bpy.data.objects.remove(o)
meshes = [o for o in sc.objects if o.type == 'MESH']
for o in meshes: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in list(sc.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
for o in meshes:
    if o.data.users > 1: o.data = o.data.copy()
    o.data.transform(o.matrix_world); o.matrix_world = mathutils.Matrix()
# parts that lie beside the gun in the source file: segment a-b (with a width direction) goes to segment c-d
for pat, a, b, w, c, d, w2 in cfg.get('place', []):
    fr = lambda p, q, w: (lambda f: (lambda n: mathutils.Matrix((f, n, f.cross(n))).transposed())((V(w) - f * V(w).dot(f)).normalized()))((V(q) - V(p)).normalized())
    Q = fr(c, d, w2) @ fr(a, b, w).transposed()
    for o in meshes:
        if re.search(pat, o.name): o.data.transform(mathutils.Matrix.Translation(V(c)) @ Q.to_4x4() @ mathutils.Matrix.Translation(-V(a)))
C, T, O = V(cfg['C']), V(cfg['T']), V(cfg['O'])
F = (T - C).normalized(); U = V(cfg.get('U', (0, 0, 1))); U = (U - F * U.dot(F)).normalized(); R = F.cross(U)
M = mathutils.Matrix(((R.x, R.y, R.z, 0), (F.x, F.y, F.z, 0), (U.x, U.y, U.z, 0), (0, 0, 0, 1)))
S = mathutils.Matrix.Diagonal((cfg.get('wide', 1), 1, 1, 1)) @ mathutils.Matrix.Scale(cfg['scale'], 4) @ M @ mathutils.Matrix.Translation(-O)
for o in meshes: o.data.transform(S); o.data.update()
G = lambda p: (S @ V(p).to_4d()).to_3d()

# ---------------------------------------------------------------- textures
def arr(im):
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)
def resize(a, n):
    k = max(1, a.shape[0] // n); a = a[:a.shape[0] // k * k, :a.shape[1] // k * k]
    return a.reshape(a.shape[0] // k, k, a.shape[1] // k, k, a.shape[2]).mean((1, 3))
def put(a, name, cs):
    im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=False); im.colorspace_settings.name = cs; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.pack(); return im
def noir(a, g):
    """candy -> dried blood; whites -> smoked steel; contrast; everything a stop darker"""
    rgb = a[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-4)
    hue = np.zeros_like(mx); d = np.maximum(mx - mn, 1e-5); r, gg, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.where(mx == r, ((gg - b) / d) % 6, np.where(mx == gg, (b - r) / d + 2, (r - gg) / d + 4)) / 6
    lum = rgb @ np.array([.3, .59, .11], np.float32)
    lo, hi = g.get('candy', (0.0, 0.0)); smin = g.get('smin', .45)
    inh = ((hue >= lo) & (hue <= hi)) if lo <= hi else ((hue >= lo) | (hue <= hi))
    k = np.clip((sat - smin) / .15, 0, 1) * np.clip((mx - .1) / .1, 0, 1) * (inh if hi != lo else 0)
    blood = np.stack([np.clip(.10 + mx * .42, 0, .5), mx * .035, mx * .05], -1)
    ds = g.get('desat', .5); base = rgb * (1 - ds) + lum[..., None] * ds
    base = np.clip(base, 0, 1); w = g.get('white', .5)       # soft shoulder: nothing on the body is brighter than w
    base = w * (1 - np.exp(-base * g.get('gain', 1.0) / w)); base = base * np.array(g.get('tint', (1, .97, .98)), np.float32)
    out = base * (1 - k[..., None]) + blood * k[..., None]
    a = a.copy(); a[..., :3] = np.clip(out, 0, 1); return a, k
def find(pat):
    r = sorted(p for p in glob.glob(os.path.join(ROOT, cfg.get('texdir', '')) + '/**/*', recursive=True) if re.search(pat, os.path.basename(p)))
    if not r: raise SystemExit('no texture ' + pat)
    return r[0]
SIZE = cfg.get('size', 1024)
def source_maps(m):
    """{base, rough, metal, nrm, ao, emis} as arrays, from the config's file patterns or from the imported node tree"""
    for pat, t in cfg.get('tex', {}).items():
        if re.search(pat, m.name):
            return {k: arr(bpy.data.images.load(find(p))) for k, p in t.items() if isinstance(p, str)}
    out = {}; bsdf = next((n for n in (m.node_tree.nodes if m.node_tree else []) if n.type == 'BSDF_PRINCIPLED'), None)
    def up(sock):
        seen = [sock]
        while seen:
            s = seen.pop()
            for l in s.links:
                if l.from_node.type == 'TEX_IMAGE': return l.from_node.image, l.from_socket.name, l.from_node
                seen += [i for i in l.from_node.inputs if i.links]
        return None
    if bsdf:
        for k, s in (('base', 'Base Color'), ('rough', 'Roughness'), ('metal', 'Metallic'), ('nrm', 'Normal'), ('emis', 'Emission Color')):
            r = up(bsdf.inputs[s])
            if r and r[0] and r[0].size[0]: out[k] = arr(r[0])
        # a packed metallic-roughness texture (glTF): roughness = G, metalness = B
        if 'rough' in out and 'metal' in out and out['rough'].shape == out['metal'].shape and np.abs(out['rough'] - out['metal']).max() < 1e-4 and np.abs(out['rough'][..., 1] - out['rough'][..., 2]).mean() > .02:
            p = out['rough']; out['rough'] = np.repeat(p[..., 1:2], 4, -1); out['metal'] = np.repeat(p[..., 2:3], 4, -1)
    base = os.path.dirname(src)
    ao = [p for p in glob.glob(base + '/0/*occl*') if os.path.basename(p).startswith(m.name.rsplit('_metal')[0].replace('Material_001', 'Material_001'))]
    if ao: out['ao'] = arr(bpy.data.images.load(ao[0]))
    return out
done = {}
for o in meshes:
    for i, m in enumerate(o.data.materials):
        if m is None: continue
        sw = next((v for k, v in cfg.get('swap', {}).items() if k in m.name), None)   # untextured parts take one of the game's own materials
        if sw: o.data.materials[i] = C_.named(bpy, sw); continue
        if m.name not in done:
            t = source_maps(m); g = {**cfg.get('grade', {}), **next((v for k, v in cfg.get('gradeBy', {}).items() if re.search(k, m.name)), {})}
            n = bpy.data.materials.new('n_' + re.sub(r'\W', '', m.name)); n.use_nodes = True; nt = n.node_tree; b = nt.nodes['Principled BSDF']; k = None
            print('MAT', m.name, {a: x.shape[:2] for a, x in t.items()})
            sz = g.get('size', SIZE); t = {a: resize(x, sz) for a, x in t.items()}
            node = lambda im: (lambda q: (setattr(q, 'image', im), q)[1])(nt.nodes.new('ShaderNodeTexImage'))
            if 'base' in t:
                a, k = noir(t['base'], g)
                if 'ao' in t and t['ao'].shape == a.shape: a[..., :3] *= .3 + .7 * t['ao'][..., :1]
                nt.links.new(node(put(a, n.name + '_base', 'sRGB')).outputs[0], b.inputs['Base Color'])
            else: b.inputs['Base Color'].default_value = (*g.get('col', (.05, .05, .055)), 1)
            # roughness + metalness in one ORM image (the exporter keeps it as a single texture)
            ref = t.get('rough', t.get('metal'))
            if ref is not None:
                orm = np.ones((*ref.shape[:2], 4), np.float32); r = t['rough'][..., 0] if 'rough' in t else np.full(ref.shape[:2], g.get('rough', .5), np.float32)
                orm[..., 1] = np.clip(r * g.get('rk', 1.0) + g.get('ra', 0.0), .12, 1); orm[..., 2] = t['metal'][..., 0] * g.get('mk', 1) if 'metal' in t and t['metal'].shape == ref.shape else g.get('metal', .6)
                if g.get('mmin'): orm[..., 2] = np.maximum(orm[..., 2], g['mmin'])
                q = node(put(orm, n.name + '_orm', 'Non-Color')); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(q.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
            else: b.inputs['Roughness'].default_value = g.get('rough', .45); b.inputs['Metallic'].default_value = g.get('metal', .9)
            if 'nrm' in t:
                a = t['nrm'].copy()
                if cfg.get('dx') or g.get('dx'): a[..., 1] = 1 - a[..., 1]
                nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(node(put(a, n.name + '_nrm', 'Non-Color')).outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
            if g.get('glow') and ('emis' in t or k is not None):   # what used to glow in candy colours smoulders red
                e = t['emis'][..., :3].max(-1) if 'emis' in t and g['glow'] != 'candy' else k * t['base'][..., :3].max(-1)
                e = resize(np.repeat(e[..., None], 4, -1), 512) * g.get('glowk', 1.0); e[..., 0] *= 1; e[..., 1] *= .06; e[..., 2] *= .04
                nt.links.new(node(put(e, n.name + '_glow', 'sRGB')).outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
            done[m.name] = n
        o.data.materials[i] = done[m.name]

# ---------------------------------------------------------------- cuts (source-space planes: keep the side the normal points to)
for c in cfg.get('cut', []):
    p, nrm = c[0], c[1]; pat = c[2] if len(c) > 2 else '.'
    for o in meshes:
        if not re.search(pat, o.name): continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        if len(c) > 3:      # only faces inside this gun-space box are cut (drop loose bits)
            lo, hi = c[3]; fs = [f for f in bm.faces if all(lo[i] <= f.calc_center_median()[i] <= hi[i] for i in range(3))]; bmesh.ops.delete(bm, geom=fs, context='FACES')
        else:
            nn = (M @ V(nrm).to_4d()).to_3d(); r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=G(p), plane_no=nn, clear_inner=True)
            if cfg.get('cap', True): bmesh.ops.holes_fill(bm, edges=[e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)], sides=0)
        bm.to_mesh(o.data); bm.free()
for o in meshes:
    n = len(o.data.polygons); q = cfg.get('dec', {}); r = next((v for k, v in q.items() if re.search(k, o.name)), 1)
    if n < cfg.get('decmin', 0): r = 1
    if r < 1 and n:
        md = o.modifiers.new('d', 'DECIMATE'); md.ratio = r; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')

# ---------------------------------------------------------------- moving parts, engraving, extras
def join(obs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o
nodes = []; left = list(meshes)
for name, (pat, piv) in cfg.get('parts', {}).items():
    obs = [o for o in left if re.fullmatch(pat, o.name)]
    if not obs: raise SystemExit('no part ' + name)
    left = [o for o in left if o not in obs]; o = join(obs, name); p = G(piv) if piv else V((0, 0, 0)); o.data.transform(mathutils.Matrix.Translation(-p)); o.location = p; nodes.append(o)
body = join(left, 'body')
dg = bpy.context.evaluated_depsgraph_get()
H = C_.Kit(bpy, body, G, cfg)
extra = getattr(C_, 'extra_' + ID, None)
if extra:
    for name, obs in extra(H).items():
        if name == 'body': body = join([body] + obs, 'body')
        else:
            piv = None
            if isinstance(obs, tuple): obs, piv = obs
            o = join(obs, name)
            if piv is not None: o.data.transform(mathutils.Matrix.Translation(-V(piv))); o.location = V(piv)
            nodes.append(o)
mz = V(cfg['muzzle']) if 'muzzle' in cfg else G(cfg['T'])
if cfg.get('blade'): marks = {'tip': cfg['tip'], 'base': V((0, .06, cfg['tip'].z + (body and .2)))}
else: marks = {'muzzle': mz}
for name, p in {**marks, **{k: G(v) for k, v in cfg.get('empties', {}).items()}}.items():
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = p
P = [o.matrix_world @ v.co for o in [body] + nodes for v in o.data.vertices]
print('OUT', ID, 'min', [round(min(p[i] for p in P), 3) for i in range(3)], 'max', [round(max(p[i] for p in P), 3) for i in range(3)], 'muzzle', [round(x, 3) for x in mz], 'tris', sum(len(p.vertices) - 2 for o in [body] + nodes for p in o.data.polygons), 'mats', len({m.name for o in [body] + nodes for m in o.data.materials}))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, ID + '.glb'), export_format='GLB', export_image_format='WEBP', export_animations=False, export_extras=False, export_yup=True)
