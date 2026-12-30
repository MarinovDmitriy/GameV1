"""Создаёт JSON-файлы, текстуру и собирает ai-mob.mcaddon (нужен только Python)."""
import json, struct, zipfile, zlib
from pathlib import Path

ROOT = Path(__file__).parent
BP, RP = ROOT / "addon/BP", ROOT / "addon/RP"
VERSION = [1, 0, 0]
ENGINE = [1, 21, 100]
BP_ID, RP_ID = "6f0a3b52-8f0e-4a35-9d0c-2f4c1f7f5a01", "6f0a3b52-8f0e-4a35-9d0c-2f4c1f7f5a02"


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def png(size, pixel):
    raw = b"".join(b"\0" + b"".join(bytes(pixel(x, y)) for x in range(size)) for y in range(size))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def skin(x, y):
    """Развёртка 64x64: робот с бирюзовыми глазами и полосой на груди."""
    glow, dark, metal = (70, 240, 230, 255), (38, 46, 66, 255), (150, 162, 184, 255)
    if 8 <= x < 16 and 8 <= y < 16:  # лицо
        if y in (11, 12) and x in (9, 10, 13, 14):
            return glow
        if y == 14 and 10 <= x < 14:
            return glow
        return dark
    if 20 <= x < 28 and 20 <= y < 32:  # грудь
        if 23 <= x < 25 and 22 <= y < 26:
            return glow
        return metal if y < 28 else dark
    if y < 16 and x < 32:
        return metal
    if y >= 28:
        return dark
    shade = 8 if (x + y) % 2 else 0
    return (92 + shade, 104 + shade, 134 + shade, 255)


write(BP / "manifest.json", {
    "format_version": 2,
    "header": {"name": "ИИ-напарник (поведение)", "description": "Моб, которым управляет нейросеть", "uuid": BP_ID,
               "version": VERSION, "min_engine_version": ENGINE},
    "modules": [
        {"type": "data", "uuid": "6f0a3b52-8f0e-4a35-9d0c-2f4c1f7f5a03", "version": VERSION},
        {"type": "script", "language": "javascript", "entry": "scripts/main.js",
         "uuid": "6f0a3b52-8f0e-4a35-9d0c-2f4c1f7f5a04", "version": VERSION},
    ],
    "dependencies": [{"module_name": "@minecraft/server", "version": "2.1.0"}, {"uuid": RP_ID, "version": VERSION}],
})
write(RP / "manifest.json", {
    "format_version": 2,
    "header": {"name": "ИИ-напарник (внешний вид)", "description": "Модель и текстура", "uuid": RP_ID,
               "version": VERSION, "min_engine_version": ENGINE},
    "modules": [{"type": "resources", "uuid": "6f0a3b52-8f0e-4a35-9d0c-2f4c1f7f5a05", "version": VERSION}],
})

MODES = ["ai:following", "ai:guarding"]
FOLLOW = {"minecraft:behavior.follow_owner": {"priority": 4, "speed_multiplier": 1.2, "start_distance": 5, "stop_distance": 2}}
mode_event = lambda *add: {"remove": {"component_groups": [m for m in MODES if m not in add]},
                           **({"add": {"component_groups": list(add)}} if add else {})}
write(BP / "entities/ai.json", {
    "format_version": "1.21.0",
    "minecraft:entity": {
        "description": {"identifier": "gamev1:ai", "is_spawnable": True, "is_summonable": True},
        "component_groups": {
            "ai:following": FOLLOW,
            "ai:guarding": {
                **FOLLOW,
                "minecraft:behavior.owner_hurt_by_target": {"priority": 1},
                "minecraft:behavior.owner_hurt_target": {"priority": 2},
                "minecraft:behavior.nearest_attackable_target": {
                    "priority": 3, "must_see": True, "reselect_targets": True,
                    "entity_types": [{"filters": {"test": "is_family", "subject": "other", "value": "monster"}, "max_dist": 12}],
                },
                "minecraft:behavior.melee_attack": {"priority": 3, "speed_multiplier": 1.4, "track_target": True},
            },
        },
        "components": {
            "minecraft:type_family": {"family": ["ai", "mob"]},
            "minecraft:collision_box": {"width": 0.6, "height": 1.9},
            "minecraft:health": {"value": 60, "max": 60},
            "minecraft:attack": {"damage": 8},
            "minecraft:movement": {"value": 0.32},
            "minecraft:movement.basic": {},
            "minecraft:jump.static": {},
            "minecraft:navigation.walk": {"can_path_over_water": True, "avoid_damage_blocks": True, "can_open_doors": True, "can_pass_doors": True},
            "minecraft:physics": {},
            "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
            "minecraft:persistent": {},
            "minecraft:nameable": {"always_show": True, "allow_name_tag_renaming": False},
            "minecraft:tameable": {"probability": 1.0, "tame_items": []},
            "minecraft:fire_immune": {},
            "minecraft:breathable": {"breathes_water": True},
            "minecraft:damage_sensor": {"triggers": [
                {"cause": "fall", "deals_damage": "no"},
                {"cause": "suffocation", "deals_damage": "no"},
                {"on_damage": {"filters": {"test": "is_family", "subject": "other", "value": "player"}}, "deals_damage": "no"},
            ]},
            "minecraft:behavior.float": {"priority": 0},
            "minecraft:behavior.look_at_player": {"priority": 8, "look_distance": 8},
            "minecraft:behavior.random_look_around": {"priority": 9},
        },
        "events": {
            "minecraft:entity_spawned": {"add": {"component_groups": ["ai:following"]}},
            "ai:follow": mode_event("ai:following"),
            "ai:guard": mode_event("ai:guarding"),
            "ai:stay": mode_event(),
        },
    },
})

write(RP / "entity/ai.entity.json", {
    "format_version": "1.10.0",
    "minecraft:client_entity": {"description": {
        "identifier": "gamev1:ai",
        "materials": {"default": "entity_alphatest"},
        "textures": {"default": "textures/entity/ai"},
        "geometry": {"default": "geometry.gamev1.ai"},
        "render_controllers": ["controller.render.gamev1.ai"],
        "animations": {"walk": "animation.gamev1.ai.walk", "look": "animation.gamev1.ai.look"},
        "scripts": {"animate": ["walk", "look"]},
        "spawn_egg": {"base_color": "#262E42", "overlay_color": "#46F0E6"},
    }},
})
write(RP / "render_controllers/ai.render_controllers.json", {
    "format_version": "1.8.0",
    "render_controllers": {"controller.render.gamev1.ai": {
        "geometry": "Geometry.default", "materials": [{"*": "Material.default"}], "textures": ["Texture.default"]}},
})
bone = lambda name, pivot, origin, size, uv, **extra: {
    "name": name, "pivot": pivot, "cubes": [{"origin": origin, "size": size, "uv": uv}], **extra}
write(RP / "models/entity/ai.geo.json", {
    "format_version": "1.12.0",
    "minecraft:geometry": [{
        "description": {"identifier": "geometry.gamev1.ai", "texture_width": 64, "texture_height": 64,
                        "visible_bounds_width": 2, "visible_bounds_height": 3, "visible_bounds_offset": [0, 1, 0]},
        "bones": [
            bone("body", [0, 24, 0], [-4, 12, -2], [8, 12, 4], [16, 16]),
            bone("head", [0, 24, 0], [-4, 24, -4], [8, 8, 8], [0, 0]),
            bone("rightArm", [-5, 22, 0], [-8, 12, -2], [4, 12, 4], [40, 16]),
            bone("leftArm", [5, 22, 0], [4, 12, -2], [4, 12, 4], [40, 16], mirror=True),
            bone("rightLeg", [-1.9, 12, 0], [-3.9, 0, -2], [4, 12, 4], [0, 16]),
            bone("leftLeg", [1.9, 12, 0], [-0.1, 0, -2], [4, 12, 4], [0, 16], mirror=True),
        ],
    }],
})
swing = lambda sign, power: {"rotation": [
    f"{sign}math.cos(query.modified_distance_moved * 38.17) * {power} * math.min(query.modified_move_speed, 1.0)", 0, 0]}
write(RP / "animations/ai.animation.json", {
    "format_version": "1.8.0",
    "animations": {
        "animation.gamev1.ai.walk": {"loop": True, "bones": {
            "rightArm": swing("-", 50), "leftArm": swing("", 50), "rightLeg": swing("", 60), "leftLeg": swing("-", 60)}},
        "animation.gamev1.ai.look": {"loop": True, "bones": {
            "head": {"rotation": ["query.target_x_rotation", "query.target_y_rotation", 0]}}},
    },
})
write(RP / "texts/languages.json", ["en_US", "ru_RU"])
for lang in ("en_US", "ru_RU"):
    (RP / f"texts/{lang}.lang").write_text("entity.gamev1:ai.name=ИИ\nitem.spawn_egg.entity.gamev1:ai.name=ИИ-напарник\n", encoding="utf-8")
(RP / "textures/entity/ai.png").parent.mkdir(parents=True, exist_ok=True)
(RP / "textures/entity/ai.png").write_bytes(png(64, skin))
icon = png(64, lambda x, y: skin(8 + x // 8, 8 + y // 8))
for pack in (BP, RP):
    (pack / "pack_icon.png").write_bytes(icon)

out = ROOT / "ai-mob.mcaddon"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for path in sorted((ROOT / "addon").rglob("*")):
        if path.is_file():
            info = zipfile.ZipInfo(str(path.relative_to(ROOT / "addon")), (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, path.read_bytes())
print("Готово:", out.name)
