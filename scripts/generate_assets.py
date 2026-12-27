#!/usr/bin/env python3
"""
Bitogranja 16-bit Retro Dark-Neon Pixel Art Asset Generator & Optimizer.
Generates crisp, transparent PNG spritesheets, icons, cosmetics, and optimizes
evolutionary backgrounds and logo into public/assets/.
"""

import os
import math
from collections import deque
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(ROOT, "public", "assets")
ARTIFACTS_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f2fc1c60-2dee-41fe-a7c8-d380dae62293"

for sub in ["backgrounds", "skins", "sprites", "icons", "cosmetics", "ui"]:
    os.makedirs(os.path.join(ASSETS_DIR, sub), exist_ok=True)


def hex_rgba(h: str, a: int = 255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


# Cohesive 16-bit Dark Neon Palette
P = {
    "T": (0, 0, 0, 0),
    "OUT": hex_rgba("#060812"),
    "DARK": hex_rgba("#0d1224"),
    "SLATE0": hex_rgba("#161d36"),
    "SLATE1": hex_rgba("#243052"),
    "SLATE2": hex_rgba("#3b4d78"),
    "SLATE3": hex_rgba("#5f75a6"),
    "STEEL": hex_rgba("#8da3cc"),
    "WHITE": hex_rgba("#eef8ff"),
    # Cyan Neon
    "CY0": hex_rgba("#06374d"),
    "CY1": hex_rgba("#087b9e"),
    "CY2": hex_rgba("#12d6f5"),
    "CY3": hex_rgba("#99f6ff"),
    # Emerald / Matrix Green
    "GR0": hex_rgba("#083824"),
    "GR1": hex_rgba("#128a52"),
    "GR2": hex_rgba("#24f58c"),
    "GR3": hex_rgba("#a8ffd4"),
    # Bitocoin Gold
    "GD0": hex_rgba("#4f2804"),
    "GD1": hex_rgba("#a85d08"),
    "GD2": hex_rgba("#f5aa14"),
    "GD3": hex_rgba("#ffe45e"),
    "GD4": hex_rgba("#fff7bd"),
    # Warning Amber / Red / Copper
    "RD0": hex_rgba("#4d0816"),
    "RD1": hex_rgba("#a8132c"),
    "RD2": hex_rgba("#ff3355"),
    "RD3": hex_rgba("#ff99aa"),
    "COP0": hex_rgba("#542412"),
    "COP1": hex_rgba("#9c4924"),
    "COP2": hex_rgba("#d97c43"),
    # Neon Magenta / Pink (for accents & LEDs)
    "MG0": hex_rgba("#450838"),
    "MG1": hex_rgba("#a3147f"),
    "MG2": hex_rgba("#ff33c4"),
    "MG3": hex_rgba("#ffabf0"),
}


def save_png(img: Image.Image, rel_path: str):
    out = os.path.join(ASSETS_DIR, rel_path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out, format="PNG", optimize=True)
    kb = os.path.getsize(out) / 1024
    print(f"  [OK] {rel_path} ({img.width}x{img.height}, {kb:.1f} KB)")


def process_backgrounds():
    print("1. Optimizing evolutionary backgrounds...")
    mapping = [
        ("bg_tier1_gamer", "backgrounds/bg_tier1_gamer.png"),
        ("bg_tier2_garage", "backgrounds/bg_tier2_garage.png"),
        ("bg_tier3_warehouse", "backgrounds/bg_tier3_warehouse.png"),
        ("bg_tier4_datacenter", "backgrounds/bg_tier4_datacenter.png"),
    ]
    files = os.listdir(ARTIFACTS_DIR)
    for prefix, target in mapping:
        matches = sorted([f for f in files if f.startswith(prefix) and f.endswith((".jpg", ".png"))])
        if not matches:
            raise FileNotFoundError(f"Missing generated background for {prefix}")
        src = os.path.join(ARTIFACTS_DIR, matches[-1])
        img = Image.open(src).convert("RGB")
        # Crisp 16-bit vertical resolution (360x640), keeping pixel sharpness
        img = img.resize((360, 640), Image.Resampling.LANCZOS)
        # Quantize to rich 128-color 16-bit palette for authentic retro crispness & tiny mobile file size
        img_q = img.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        save_png(img_q, target)


def process_skins():
    print("1b. Optimizing famous-theme room skins...")
    mapping = [
        ("skin_cyber_tokyo", "skins/skin_cyber_tokyo.png"),
        ("skin_matrix_code", "skins/skin_matrix_code.png"),
        ("skin_moon_base", "skins/skin_moon_base.png"),
        ("skin_retro_arcade", "skins/skin_retro_arcade.png"),
        ("skin_dragon_dojo", "skins/skin_dragon_dojo.png"),
        ("skin_emerald_craft", "skins/skin_emerald_craft.png"),
        ("skin_investor_citadel", "skins/skin_investor_citadel.png"),
    ]
    files = os.listdir(ARTIFACTS_DIR)
    for prefix, target in mapping:
        matches = sorted([f for f in files if f.startswith(prefix) and f.endswith((".jpg", ".png"))])
        if not matches:
            raise FileNotFoundError(f"Missing generated skin for {prefix}")
        src = os.path.join(ARTIFACTS_DIR, matches[-1])
        img = Image.open(src).convert("RGB")
        img = img.resize((360, 640), Image.Resampling.LANCZOS)
        img_q = img.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        save_png(img_q, target)


def process_city_map():
    print("1c. Optimizing interactive 4-zone city map...")
    files = os.listdir(ARTIFACTS_DIR)
    matches = sorted([f for f in files if f.startswith("city_map") and f.endswith((".jpg", ".png"))])
    if not matches:
        raise FileNotFoundError("Missing generated city_map")
    src = os.path.join(ARTIFACTS_DIR, matches[-1])
    img = Image.open(src).convert("RGB")
    img = img.resize((400, 225), Image.Resampling.LANCZOS)
    img_q = img.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    save_png(img_q, "ui/city_map.png")


def process_isometric_maps():
    print("1d. Optimizing HD 2.5D isometric 3/4 overview & district maps...")
    mapping = [
        ("iso_world_overview", "map/iso_world_overview.png"),
        ("iso_suburbio", "map/iso_suburbio.png"),
        ("iso_valle_frio", "map/iso_valle_frio.png"),
        ("iso_parque_industrial", "map/iso_parque_industrial.png"),
        ("iso_distrito_central", "map/iso_distrito_central.png"),
    ]
    files = os.listdir(ARTIFACTS_DIR)
    for prefix, target in mapping:
        matches = sorted([f for f in files if f.startswith(prefix) and f.endswith((".jpg", ".png"))])
        if not matches:
            raise FileNotFoundError(f"Missing generated isometric map for {prefix}")
        src = os.path.join(ARTIFACTS_DIR, matches[-1])
        img = Image.open(src).convert("RGB")
        # High-definition 2.5D 3:4 portrait pixel-art resolution (420x560)
        img = img.resize((420, 560), Image.Resampling.LANCZOS)
        img_q = img.quantize(colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        save_png(img_q, target)


def process_logo():
    print("2. Processing transparent pixel art logo...")
    files = os.listdir(ARTIFACTS_DIR)
    matches = sorted([f for f in files if f.startswith("logo_bitogranja") and f.endswith((".jpg", ".png"))])
    if not matches:
        raise FileNotFoundError("Missing generated logo_bitogranja")
    src = os.path.join(ARTIFACTS_DIR, matches[-1])
    img = Image.open(src).convert("RGBA")
    w, h = img.size
    px = img.load()

    # Flood-fill from corners to remove pure/near black background cleanly without eating dark navy logo outlines
    visited = [[False] * w for _ in range(h)]
    q = deque()
    for sx, sy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        q.append((sx, sy))
        visited[sy][sx] = True

    def is_bg(r, g, b):
        return r < 18 and g < 18 and b < 22

    while q:
        x, y = q.popleft()
        r, g, b, a = px[x, y]
        if is_bg(r, g, b):
            px[x, y] = (0, 0, 0, 0)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Also remove enclosed near-black background holes inside letters (B, O, R, A)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0 and r < 10 and g < 10 and b < 12:
                px[x, y] = (0, 0, 0, 0)

    bbox = img.getbbox()
    if bbox:
        pad = 8
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad))
        img = img.crop(bbox)

    # Scale cleanly to width 320 preserving aspect ratio
    new_w = 320
    new_h = max(1, int(img.height * (new_w / img.width)))
    img = img.resize((new_w, new_h), Image.Resampling.NEAREST)
    save_png(img, "ui/logo_bitogranja.png")


def draw_rect(draw, x, y, w, h, fill, outline=None):
    draw.rectangle([x, y, x + w - 1, y + h - 1], fill=fill, outline=outline)


def draw_bevel_box(draw, x, y, w, h, base, hi, lo, out=P["OUT"]):
    draw.rectangle([x, y, x + w - 1, y + h - 1], fill=base, outline=out)
    if w > 3 and h > 3:
        draw.line([(x + 1, y + 1), (x + w - 2, y + 1)], fill=hi)
        draw.line([(x + 1, y + 1), (x + 1, y + h - 2)], fill=hi)
        draw.line([(x + 1, y + h - 2), (x + w - 2, y + h - 2)], fill=lo)
        draw.line([(x + w - 2, y + 1), (x + w - 2, y + h - 2)], fill=lo)


def draw_pixel_fan(draw, cx, cy, r, frame, blade_col=P["CY2"], hub_col=P["STEEL"], housing_col=P["SLATE0"]):
    # Circular housing
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=P["DARK"], outline=P["OUT"])
    draw.ellipse([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1], fill=housing_col, outline=P["SLATE2"])
    # Rotating blades (4 frames -> 0, 22.5, 45, 67.5 deg)
    base_angle = frame * (math.pi / 8.0)
    for i in range(4):
        ang = base_angle + i * (math.pi / 2.0)
        x1 = cx + int(round(math.cos(ang) * (r - 2)))
        y1 = cy + int(round(math.sin(ang) * (r - 2)))
        ang2 = ang + 0.35
        x2 = cx + int(round(math.cos(ang2) * (r - 3)))
        y2 = cy + int(round(math.sin(ang2) * (r - 3)))
        draw.line([(cx, cy), (x1, y1)], fill=blade_col, width=2)
        draw.line([(cx, cy), (x2, y2)], fill=P["CY1"] if blade_col == P["CY2"] else P["SLATE3"], width=1)
    # Center hub
    draw.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=hub_col, outline=P["OUT"])


def draw_led(draw, x, y, color_on, color_hi, is_on: bool):
    if is_on:
        draw.rectangle([x, y, x + 2, y + 1], fill=color_on)
        draw.point((x, y), fill=color_hi)
    else:
        draw.rectangle([x, y, x + 2, y + 1], fill=P["DARK"])


def generate_rig_gpu_starter():
    """64x64 x 4 frames: Open-frame Dual-GPU Retro Rig with blinking LEDs & spinning fans."""
    sheet = Image.new("RGBA", (256, 64), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(4):
        ox = f * 64
        # Floor shadow
        d.ellipse([ox + 8, 54, ox + 55, 61], fill=(4, 6, 16, 170))
        # Metal base tray + feet
        draw_bevel_box(d, ox + 10, 47, 44, 10, P["SLATE1"], P["SLATE2"], P["DARK"])
        draw_rect(d, ox + 12, 55, 5, 3, P["SLATE0"], P["OUT"])
        draw_rect(d, ox + 47, 55, 5, 3, P["SLATE0"], P["OUT"])

        # Power supply unit on bottom left
        draw_bevel_box(d, ox + 13, 41, 14, 12, P["SLATE0"], P["SLATE2"], P["DARK"])
        for gy in range(43, 51, 2):
            d.line([(ox + 15, gy), (ox + 24, gy)], fill=P["DARK"])

        # Open aluminum frame posts
        draw_rect(d, ox + 11, 15, 3, 33, P["SLATE2"], P["OUT"])
        draw_rect(d, ox + 50, 15, 3, 33, P["SLATE2"], P["OUT"])
        draw_rect(d, ox + 11, 14, 42, 3, P["STEEL"], P["OUT"])
        draw_rect(d, ox + 11, 34, 42, 3, P["SLATE2"], P["OUT"])

        # Copper cables
        d.line([(ox + 27, 45), (ox + 33, 45), (ox + 33, 36)], fill=P["COP2"])
        d.line([(ox + 27, 47), (ox + 42, 47), (ox + 42, 36)], fill=P["GD2"])

        # Two chunky retro GPUs mounted side-by-side
        for gi, gx in enumerate([16, 34]):
            draw_bevel_box(d, ox + gx, 18, 15, 22, P["SLATE1"], P["SLATE3"], P["SLATE0"])
            # Top neon edge bar
            bar_col = P["CY2"] if (f + gi) % 2 == 0 else P["CY1"]
            d.line([(ox + gx + 2, 19), (ox + gx + 12, 19)], fill=bar_col)
            # Copper heatpipe peek
            d.line([(ox + gx + 3, 17), (ox + gx + 11, 17)], fill=P["COP2"])
            # GPU Fan
            draw_pixel_fan(d, ox + gx + 7, 29, 5, (f + gi) % 4, blade_col=P["CY2"])

        # Blinking status LEDs on PSU & front bar
        draw_led(d, ox + 30, 50, P["GR2"], P["GR3"], f % 2 == 0)
        draw_led(d, ox + 35, 50, P["CY2"], P["CY3"], f in (1, 2))
        draw_led(d, ox + 40, 50, P["GD2"], P["GD4"], f == 3)
        draw_led(d, ox + 45, 50, P["GR2"], P["GR3"], f in (0, 2, 3))

        # Top antenna / wifi dongle
        d.line([(ox + 51, 8), (ox + 51, 14)], fill=P["STEEL"])
        d.point((ox + 51, 7), fill=P["CY3"] if f % 2 == 0 else P["CY1"])

    save_png(sheet, "sprites/rig_gpu_starter.png")


def generate_rig_gpu_pro():
    """64x64 x 4 frames: 6-GPU Neon Overclocked Rack with animated cyan/gold LEDs & fans."""
    sheet = Image.new("RGBA", (256, 64), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(4):
        ox = f * 64
        d.ellipse([ox + 4, 54, ox + 59, 62], fill=(4, 6, 16, 180))
        # Wide heavy chassis
        draw_bevel_box(d, ox + 6, 10, 52, 48, P["SLATE0"], P["SLATE2"], P["DARK"])
        # Inner cavity
        draw_rect(d, ox + 9, 13, 46, 34, P["DARK"], P["OUT"])

        # Top row: 6 vertical GPU blades with glowing LED strips
        for i in range(6):
            gx = ox + 11 + i * 7
            draw_bevel_box(d, gx, 14, 6, 16, P["SLATE1"], P["SLATE3"], P["SLATE0"])
            # Copper top pipe
            d.line([(gx + 1, 13), (gx + 4, 13)], fill=P["COP2"])
            # Animated wave LED strip
            phase = (i + f) % 4
            led_c = P["CY3"] if phase == 0 else (P["CY2"] if phase == 1 else (P["GR2"] if phase == 2 else P["CY1"]))
            d.line([(gx + 2, 16), (gx + 2, 26)], fill=led_c)
            d.line([(gx + 3, 16), (gx + 3, 26)], fill=P["CY0"])

        # Middle separator with glowing gold rail
        draw_rect(d, ox + 9, 31, 46, 3, P["SLATE2"], P["OUT"])
        d.line([(ox + 10, 32), (ox + 53, 32)], fill=P["GD2"] if f % 2 == 0 else P["GD1"])

        # Bottom row: 3 high-speed cooling fans
        for fi, fx in enumerate([17, 32, 47]):
            draw_pixel_fan(d, ox + fx, 40, 5, (f + fi) % 4, blade_col=P["GR2"])

        # Bottom control panel with blinking matrix LEDs
        draw_bevel_box(d, ox + 9, 48, 46, 8, P["SLATE1"], P["SLATE2"], P["DARK"])
        # Mini LCD hash readout
        draw_rect(d, ox + 11, 50, 14, 4, P["CY0"], P["OUT"])
        bar_len = 4 + ((f * 3) % 9)
        d.line([(ox + 12, 51), (ox + 12 + bar_len, 51)], fill=P["CY3"])
        d.line([(ox + 12, 52), (ox + 12 + max(2, bar_len - 2), 52)], fill=P["GR2"])

        # Blinking LEDs
        for li in range(5):
            lx = ox + 29 + li * 5
            on = ((f + li) % 3) != 0
            c_on, c_hi = (P["GR2"], P["GR3"]) if li % 2 == 0 else (P["GD2"], P["GD4"])
            draw_led(d, lx, 51, c_on, c_hi, on)

    save_png(sheet, "sprites/rig_gpu_pro.png")


def generate_rig_asic_rack():
    """64x64 x 4 frames: Industrial Dual-Tower ASIC Blade Server."""
    sheet = Image.new("RGBA", (256, 64), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(4):
        ox = f * 64
        d.ellipse([ox + 8, 55, ox + 55, 62], fill=(4, 6, 16, 185))
        # Tall monolithic server cabinet
        draw_bevel_box(d, ox + 10, 6, 44, 52, P["SLATE1"], P["STEEL"], P["SLATE0"])
        # Top heat exhaust grille
        for gx in range(14, 50, 3):
            d.line([(ox + gx, 4), (ox + gx, 6)], fill=P["SLATE3"])
        # 3 stacked ASIC server blades
        for bi, by in enumerate([9, 24, 39]):
            draw_bevel_box(d, ox + 13, by, 38, 13, P["SLATE0"], P["SLATE2"], P["DARK"])
            # Twin high-RPM turbines per blade
            draw_pixel_fan(d, ox + 20, by + 6, 4, (f + bi) % 4, blade_col=P["GD2"])
            draw_pixel_fan(d, ox + 32, by + 6, 4, (f + bi + 2) % 4, blade_col=P["GD2"])
            # Right side LED indicator column
            draw_led(d, ox + 40, by + 3, P["GR2"], P["GR3"], (f + bi) % 2 == 0)
            draw_led(d, ox + 45, by + 3, P["CY2"], P["CY3"], (f + bi) % 3 != 0)
            draw_led(d, ox + 40, by + 7, P["GD2"], P["GD4"], f == bi or f == 3)
            draw_led(d, ox + 45, by + 7, P["RD2"], P["RD3"], f == (bi + 1) % 4)

        # Glowing side power rails
        rail_c = P["CY2"] if f % 2 == 0 else P["CY1"]
        d.line([(ox + 11, 9), (ox + 11, 53)], fill=rail_c)
        d.line([(ox + 52, 9), (ox + 52, 53)], fill=rail_c)

    save_png(sheet, "sprites/rig_asic_rack.png")


def generate_rig_quantum_cryo():
    """64x64 x 4 frames: Cryo-Quantum Liquid-Cooled Mining Core."""
    sheet = Image.new("RGBA", (256, 64), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(4):
        ox = f * 64
        d.ellipse([ox + 8, 54, ox + 55, 62], fill=(4, 18, 30, 195))
        # Pedestal base
        draw_bevel_box(d, ox + 10, 44, 44, 14, P["SLATE1"], P["STEEL"], P["SLATE0"])
        # Top cap
        draw_bevel_box(d, ox + 12, 6, 40, 9, P["SLATE1"], P["STEEL"], P["SLATE0"])
        # Side cryo pipes
        draw_bevel_box(d, ox + 10, 14, 5, 31, P["SLATE2"], P["STEEL"], P["SLATE0"])
        draw_bevel_box(d, ox + 49, 14, 5, 31, P["SLATE2"], P["STEEL"], P["SLATE0"])
        d.line([(ox + 12, 16), (ox + 12, 42)], fill=P["CY2"])
        d.line([(ox + 51, 16), (ox + 51, 42)], fill=P["CY2"])

        # Liquid cryo glass tank
        draw_rect(d, ox + 16, 15, 32, 29, P["CY0"], P["OUT"])
        draw_rect(d, ox + 17, 16, 30, 27, P["CY1"])
        # Glass vertical specular highlight
        d.line([(ox + 19, 17), (ox + 19, 41)], fill=P["CY3"])
        d.line([(ox + 20, 17), (ox + 20, 35)], fill=P["CY2"])

        # Floating golden quantum core (bobs up/down & pulses)
        bob = [0, -1, 0, 1][f]
        cy = 29 + bob
        # Energy ring
        ring_c = P["GD3"] if f % 2 == 0 else P["CY3"]
        d.ellipse([ox + 23, cy - 7, ox + 41, cy + 7], outline=ring_c)
        # Core hexagon/diamond
        draw_bevel_box(d, ox + 26, cy - 5, 12, 10, P["GD2"], P["GD4"], P["GD1"])
        d.rectangle([ox + 29, cy - 2, ox + 34, cy + 2], fill=P["WHITE"] if f % 2 == 0 else P["GD3"])

        # Rising cryo bubbles
        bubbles = [(23, (40 - f * 6)), (40, (36 - f * 5)), (35, (42 - f * 7)), (26, (28 - f * 4))]
        for bx, by in bubbles:
            by_wrap = 17 + ((by - 17) % 24)
            d.rectangle([ox + bx, by_wrap, ox + bx + 1, by_wrap + 1], fill=P["CY3"])

        # Pedestal telemetry LEDs
        for li in range(6):
            lx = ox + 15 + li * 6
            draw_led(d, lx, 49, P["CY2"], P["CY3"], (li + f) % 2 == 0)
            draw_led(d, lx, 53, P["GD2"], P["GD4"], (li + f) % 3 == 0)

    save_png(sheet, "sprites/rig_quantum_cryo.png")


def generate_rig_pc_gamer():
    """64x64 x 4 frames: Starter Retro Gamer PC Tower with glowing single GPU & blinking LEDs."""
    sheet = Image.new("RGBA", (256, 64), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(4):
        ox = f * 64
        d.ellipse([ox + 12, 54, ox + 51, 61], fill=(4, 6, 16, 175))
        # Mid-tower dark chassis
        draw_bevel_box(d, ox + 15, 11, 34, 46, P["SLATE1"], P["SLATE3"], P["SLATE0"])
        # Side tempered glass window
        draw_rect(d, ox + 19, 15, 22, 32, P["DARK"], P["OUT"])
        # Motherboard PCB trace
        draw_rect(d, ox + 21, 17, 18, 28, P["SLATE0"])
        d.line([(ox + 23, 19), (ox + 23, 42)], fill=P["CY0"])
        # CPU fan top
        draw_pixel_fan(d, ox + 28, 24, 4, f, blade_col=P["CY2"])
        # Single horizontal retro GPU card inside
        draw_bevel_box(d, ox + 21, 33, 17, 7, P["SLATE2"], P["STEEL"], P["DARK"])
        led_bar = P["GR2"] if f % 2 == 0 else P["CY2"]
        d.line([(ox + 23, 35), (ox + 35, 35)], fill=led_bar)
        # Front vertical LED strip
        d.line([(ox + 45, 15), (ox + 45, 52)], fill=P["CY2"] if f in (0, 2) else P["CY1"])
        # Power & disk LEDs
        draw_led(d, ox + 20, 50, P["GR2"], P["GR3"], True)
        draw_led(d, ox + 26, 50, P["GD2"], P["GD4"], f % 2 == 0)
        draw_led(d, ox + 32, 50, P["CY2"], P["CY3"], f == 3)

    save_png(sheet, "sprites/rig_pc_gamer.png")


def generate_rig_asic_cluster():
    """64x64 x 4 frames: High-Density 16-Bit ASIC Blade Cluster Rack (Gold & Neon Cyan)."""
    sheet = Image.new("RGBA", (256, 64), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(4):
        ox = f * 64
        d.ellipse([ox + 5, 55, ox + 58, 62], fill=(4, 6, 16, 195))
        # Double-wide industrial steel cluster cabinet
        draw_bevel_box(d, ox + 6, 6, 52, 52, P["SLATE0"], P["GD2"], P["DARK"])
        draw_rect(d, ox + 9, 9, 46, 46, P["DARK"], P["OUT"])

        # Top busbar conduits
        for cx in [14, 24, 34, 44, 50]:
            d.rectangle([ox + cx, 3, ox + cx + 2, 7], fill=P["COP2"], outline=P["OUT"])

        # 4 stacked high-density blade rows with 4 micro-fans & strobe matrix LEDs
        for row in range(4):
            ry = 11 + row * 11
            draw_bevel_box(d, ox + 11, ry, 42, 9, P["SLATE1"], P["SLATE3"], P["SLATE0"])
            draw_pixel_fan(d, ox + 17, ry + 4, 3, (f + row) % 4, blade_col=P["CY2"])
            draw_pixel_fan(d, ox + 26, ry + 4, 3, (f + row + 2) % 4, blade_col=P["GD2"])
            # Telemetry LED matrix
            for col_i in range(4):
                lx = ox + 34 + col_i * 4
                active = ((f + row + col_i) % 3) != 0
                c_on, c_hi = (P["GR2"], P["GR3"]) if col_i < 2 else (P["CY2"], P["CY3"])
                draw_led(d, lx, ry + 2, c_on, c_hi, active)
                draw_led(d, lx, ry + 5, P["GD2"], P["GD4"], (f + row) % 4 == col_i)

        # Glowing side voltage busbars
        bus_c = P["GD3"] if f % 2 == 0 else P["GD1"]
        d.line([(ox + 7, 10), (ox + 7, 53)], fill=bus_c)
        d.line([(ox + 56, 10), (ox + 56, 53)], fill=bus_c)

    save_png(sheet, "sprites/rig_asic_cluster.png")


def generate_smoke_overheat():
    """6 frames of 48x48 rising pixel smoke clouds + hot orange/red sparks."""
    sheet = Image.new("RGBA", (48 * 6, 48), P["T"])
    d = ImageDraw.Draw(sheet)

    for f in range(6):
        ox = f * 48
        # Rising smoke puffs (3 staggered puffs)
        for pi in range(3):
            t = ((f + pi * 2) % 6) / 5.0
            y = int(40 - t * 32)
            x = ox + 24 + int(math.sin((f + pi) * 1.4) * (4 + t * 6))
            rad = int(4 + t * 6)
            alpha = int(210 * (1.0 - t * 0.72))
            c_dark = (40, 44, 62, alpha)
            c_mid = (92, 98, 122, alpha)
            c_hi = (156, 162, 186, max(40, alpha - 20))
            d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=c_dark)
            d.ellipse([x - rad + 2, y - rad + 1, x + rad - 1, y + rad - 2], fill=c_mid)
            d.ellipse([x - rad + 3, y - rad + 2, x + rad - 3, y + rad - 4], fill=c_hi)

        # Hot red/amber pixel sparks
        spark_positions = [
            (18 + (f * 3) % 14, 38 - f * 5),
            (30 - (f * 2) % 12, 34 - ((f + 2) % 6) * 5),
            (22 + (f * 5) % 10, 42 - ((f + 4) % 6) * 5),
        ]
        for sx, sy in spark_positions:
            if 4 <= sy <= 44:
                d.rectangle([ox + sx, sy, ox + sx + 1, sy + 1], fill=P["GD3"])
                d.point((ox + sx, sy + 2), fill=P["RD2"])

    save_png(sheet, "sprites/smoke_overheat.png")


def generate_coin_spin_and_icon():
    """8-frame 32x32 spinning golden Bitocoin sprite sheet + standalone 32x32 icon."""
    sheet = Image.new("RGBA", (32 * 8, 32), P["T"])
    d = ImageDraw.Draw(sheet)

    widths = [24, 20, 14, 6, 4, 6, 14, 20]
    for f, cw in enumerate(widths):
        ox = f * 32
        cx, cy = ox + 16, 16
        rx = cw // 2
        ry = 12

        # Outer dark outline
        d.ellipse([cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1], fill=P["OUT"])
        # Edge rim (3D thickness when rotated)
        if cw < 24:
            d.ellipse([cx - rx + 1, cy - ry, cx + rx + 1, cy + ry], fill=P["GD1"])
        # Main gold face
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=P["GD2"])
        # Inner bevel ring
        if rx >= 5:
            d.ellipse([cx - rx + 2, cy - ry + 2, cx + rx - 2, cy + ry - 2], fill=P["GD3"], outline=P["GD1"])
            d.ellipse([cx - rx + 3, cy - ry + 3, cx + rx - 3, cy + ry - 3], fill=P["GD2"])
            # Top-left shine arc
            d.arc([cx - rx + 2, cy - ry + 2, cx + rx - 2, cy + ry - 2], start=200, end=290, fill=P["GD4"])
        else:
            # Thin edge highlight
            d.line([(cx, cy - ry + 2), (cx, cy + ry - 2)], fill=P["GD4"])

        # Crisp pixel 'B' emblem when wide enough
        if rx >= 7:
            bx = cx - 3
            # Vertical bars of B
            d.line([(bx, cy - 5), (bx, cy + 5)], fill=P["GD0"])
            d.line([(bx + 1, cy - 5), (bx + 1, cy + 5)], fill=P["GD4"])
            # Top/mid/bottom horizontals
            for by_off in (-4, 0, 4):
                d.line([(bx, cy + by_off), (bx + 4, cy + by_off)], fill=P["GD4"])
            # Loops
            d.line([(bx + 5, cy - 3), (bx + 5, cy - 1)], fill=P["GD4"])
            d.line([(bx + 5, cy + 1), (bx + 5, cy + 3)], fill=P["GD4"])
            # Crypto vertical ticks
            d.point((bx + 2, cy - 6), fill=P["GD4"])
            d.point((bx + 2, cy + 6), fill=P["GD4"])

        # Sparkle twinkle on frames 0 and 4
        if f in (0, 1):
            d.line([(ox + 6, 6), (ox + 10, 6)], fill=P["WHITE"])
            d.line([(ox + 8, 4), (ox + 8, 8)], fill=P["WHITE"])

    save_png(sheet, "sprites/coin_spin.png")

    # Standalone bitocoin icon = frame 0
    icon = sheet.crop((0, 0, 32, 32))
    save_png(icon, "icons/bitocoin.png")


def generate_icons():
    print("3. Generating crisp 32x32 16-bit pixel art icons...")

    # 1) Hash icon (electric cyan chip + # symbol)
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    # Chip pins
    for p in (8, 13, 18, 23):
        d.rectangle([p, 2, p + 1, 6], fill=P["STEEL"])
        d.rectangle([p, 25, p + 1, 29], fill=P["STEEL"])
        d.rectangle([2, p, 6, p + 1], fill=P["STEEL"])
        d.rectangle([25, p, 29, p + 1], fill=P["STEEL"])
    draw_bevel_box(d, 5, 5, 22, 22, P["SLATE0"], P["CY2"], P["DARK"])
    draw_rect(d, 8, 8, 16, 16, P["CY0"], P["OUT"])
    # Glowing '#' hash symbol
    for x in (12, 18):
        d.rectangle([x, 10, x + 1, 21], fill=P["CY3"])
    for y in (13, 18):
        d.rectangle([10, y, 21, y + 1], fill=P["CY2"])
    d.point((12, 13), fill=P["WHITE"])
    d.point((18, 18), fill=P["WHITE"])
    save_png(img, "icons/hash.png")

    # 2) Cooling Fan icon (standalone + 4-frame spinning sheet)
    fan_sheet = Image.new("RGBA", (128, 32), P["T"])
    fd = ImageDraw.Draw(fan_sheet)
    for f in range(4):
        ox = f * 32
        draw_bevel_box(fd, ox + 2, 2, 28, 28, P["SLATE1"], P["SLATE3"], P["SLATE0"])
        # Corner bolts
        for bx, by in [(4, 4), (26, 4), (4, 26), (26, 26)]:
            fd.rectangle([ox + bx, by, ox + bx + 1, by + 1], fill=P["STEEL"])
        draw_pixel_fan(fd, ox + 16, 16, 10, f, blade_col=P["CY2"], hub_col=P["CY3"])
    save_png(fan_sheet, "sprites/fan_spin_sheet.png")
    save_png(fan_sheet.crop((0, 0, 32, 32)), "icons/fan_cooling.png")

    # 3) Staking Lock icon (Golden & Cyan Cryptographic Padlock)
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    # Shackle arc
    d.arc([8, 3, 24, 19], start=180, end=360, fill=P["OUT"], width=5)
    d.arc([9, 4, 23, 18], start=180, end=360, fill=P["STEEL"], width=3)
    d.arc([10, 5, 22, 17], start=180, end=360, fill=P["CY3"], width=1)
    d.rectangle([8, 11, 12, 16], fill=P["STEEL"], outline=P["OUT"])
    d.rectangle([20, 11, 24, 16], fill=P["STEEL"], outline=P["OUT"])
    # Lock body
    draw_bevel_box(d, 5, 14, 22, 15, P["GD2"], P["GD4"], P["GD1"])
    draw_rect(d, 8, 17, 16, 9, P["SLATE0"], P["GD0"])
    # Glowing cyan keyhole
    d.ellipse([14, 18, 18, 22], fill=P["CY3"])
    d.rectangle([15, 21, 17, 25], fill=P["CY2"])
    save_png(img, "icons/staking_lock.png")

    # 4) Thermometer icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    # Outer glass tube
    d.rounded_rectangle([11, 3, 21, 22], radius=4, fill=P["SLATE1"], outline=P["OUT"])
    d.ellipse([8, 17, 24, 30], fill=P["SLATE1"], outline=P["OUT"])
    # Inner channel
    d.rectangle([14, 6, 18, 22], fill=P["DARK"])
    # Red mercury fill
    d.rectangle([14, 11, 18, 22], fill=P["RD2"])
    d.ellipse([10, 19, 22, 28], fill=P["RD2"])
    d.ellipse([12, 20, 16, 24], fill=P["RD3"])
    # Tick marks
    for ty in (8, 12, 16):
        d.line([(20, ty), (23, ty)], fill=P["STEEL"])
    save_png(img, "icons/thermometer.png")

    # 5) Power Bill Lightning Bolt icon (Electricity)
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 4, 4, 24, 24, P["SLATE0"], P["GD2"], P["DARK"])
    bolt = [(18, 6), (10, 17), (16, 17), (13, 26), (22, 14), (16, 14)]
    d.polygon(bolt, fill=P["GD3"], outline=P["OUT"])
    d.line([(17, 8), (12, 16)], fill=P["WHITE"])
    save_png(img, "icons/power_bill.png")

    # 6) USD Neon Dollar Bill / Coin icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 2, 7, 28, 18, P["GR1"], P["GR2"], P["GR0"])
    draw_rect(d, 5, 10, 22, 12, P["GR0"], P["OUT"])
    # Corner accents
    for cx, cy in [(6, 11), (24, 11), (6, 20), (24, 20)]:
        d.rectangle([cx, cy, cx + 1, cy + 1], fill=P["GR2"])
    # Crisp pixel '$' symbol
    d.line([(16, 10), (16, 21)], fill=P["GR3"], width=1)
    d.line([(13, 12), (19, 12)], fill=P["GR3"])
    d.line([(13, 12), (13, 15)], fill=P["GR3"])
    d.line([(13, 15), (19, 15)], fill=P["GR3"])
    d.line([(19, 15), (19, 19)], fill=P["GR3"])
    d.line([(13, 19), (19, 19)], fill=P["GR3"])
    save_png(img, "icons/usd.png")

    # 7) Market Chart icon (Bull/Bear candlesticks)
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 3, 3, 26, 26, P["DARK"], P["SLATE2"], P["OUT"])
    # Grid lines
    for gy in (10, 17, 23):
        d.line([(5, gy), (26, gy)], fill=P["SLATE0"])
    # Candlesticks (red dip -> green bull rally)
    # Red candle 1
    d.line([(9, 11), (9, 23)], fill=P["RD2"])
    d.rectangle([8, 13, 10, 20], fill=P["RD2"])
    # Green candle 2
    d.line([(15, 12), (15, 22)], fill=P["GR2"])
    d.rectangle([14, 14, 16, 20], fill=P["GR2"])
    # Green tall bull candle 3
    d.line([(21, 7), (21, 18)], fill=P["GR3"])
    d.rectangle([20, 9, 22, 16], fill=P["GR2"])
    d.point((21, 7), fill=P["WHITE"])
    save_png(img, "icons/market_chart.png")

    # 6) Shop Bag / Virtual USD Store icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    # Handle
    d.arc([10, 3, 22, 14], start=180, end=360, fill=P["GD3"], width=2)
    # Bag body
    draw_bevel_box(d, 5, 10, 22, 19, P["GR1"], P["GR2"], P["GR0"])
    # Dollar emblem on bag
    d.rectangle([14, 14, 17, 25], fill=P["GD3"])
    d.rectangle([12, 15, 19, 17], fill=P["GD4"])
    d.rectangle([12, 19, 19, 20], fill=P["GD3"])
    d.rectangle([12, 22, 19, 24], fill=P["GD2"])
    save_png(img, "icons/shop_bag.png")

    # 6b) Investor Trophy icon (Top Inversores floating badge)
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 9, 24, 14, 5, P["SLATE1"], P["STEEL"], P["DARK"])
    draw_rect(d, 14, 18, 4, 7, P["GD1"], P["OUT"])
    d.polygon([(7, 5), (25, 5), (21, 19), (11, 19)], fill=P["GD2"], outline=P["OUT"])
    d.line([(10, 7), (13, 17)], fill=P["GD4"], width=2)
    d.arc([3, 7, 10, 16], start=90, end=270, fill=P["GD3"], width=2)
    d.arc([22, 7, 29, 16], start=-90, end=90, fill=P["GD3"], width=2)
    # Green star/crown jewel
    d.polygon([(16, 8), (19, 12), (16, 16), (13, 12)], fill=P["GR2"], outline=P["OUT"])
    save_png(img, "icons/investor_trophy.png")

    # 7) Hardware GPU Icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 3, 8, 26, 16, P["SLATE1"], P["STEEL"], P["SLATE0"])
    draw_pixel_fan(d, 11, 16, 5, 0, blade_col=P["GR2"])
    draw_pixel_fan(d, 22, 16, 5, 2, blade_col=P["GR2"])
    d.rectangle([7, 24, 23, 27], fill=P["GD2"], outline=P["OUT"])
    d.line([(5, 10), (26, 10)], fill=P["CY2"])
    save_png(img, "icons/hardware_gpu.png")

    # 8) Map Pin / Folded Map Icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    # Folded retro map base
    d.polygon([(3, 12), (12, 9), (20, 12), (29, 9), (29, 25), (20, 28), (12, 25), (3, 28)], fill=P["SLATE1"], outline=P["OUT"])
    d.polygon([(5, 13), (12, 11), (12, 24), (5, 26)], fill=P["CY0"])
    d.polygon([(12, 11), (20, 14), (20, 26), (12, 24)], fill=P["GR0"])
    d.polygon([(20, 14), (27, 11), (27, 24), (20, 26)], fill=P["SLATE0"])
    # Neon location pin on top
    d.ellipse([11, 3, 21, 13], fill=P["GD2"], outline=P["OUT"])
    d.polygon([(12, 11), (20, 11), (16, 19)], fill=P["GD2"], outline=P["OUT"])
    d.ellipse([14, 6, 18, 10], fill=P["CY3"])
    save_png(img, "icons/map_pin.png")

    # 8b) Retro Gamepad / Minigames Icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 3, 9, 26, 15, P["SLATE1"], P["SLATE3"], P["DARK"])
    d.ellipse([2, 13, 12, 26], fill=P["SLATE1"], outline=P["OUT"])
    d.ellipse([20, 13, 30, 26], fill=P["SLATE1"], outline=P["OUT"])
    # D-pad left
    d.rectangle([7, 15, 13, 17], fill=P["CY3"])
    d.rectangle([9, 13, 11, 19], fill=P["CY3"])
    # Action buttons right
    d.ellipse([19, 12, 22, 15], fill=P["MG2"])
    d.ellipse([23, 15, 26, 18], fill=P["GD3"])
    d.ellipse([19, 17, 22, 20], fill=P["GR2"])
    save_png(img, "icons/gamepad.png")

    # 8c) Isometric Inventory Crate / Locker Icon
    img = Image.new("RGBA", (32, 32), P["T"])
    d = ImageDraw.Draw(img)
    # Top diamond
    d.polygon([(16, 4), (28, 10), (16, 16), (4, 10)], fill=P["CY2"], outline=P["OUT"])
    # Left face
    d.polygon([(4, 10), (16, 16), (16, 28), (4, 22)], fill=P["SLATE2"], outline=P["OUT"])
    # Right face
    d.polygon([(28, 10), (16, 16), (16, 28), (28, 22)], fill=P["SLATE0"], outline=P["OUT"])
    # Gold clasp
    d.rectangle([14, 15, 18, 20], fill=P["GD3"], outline=P["OUT"])
    save_png(img, "icons/inventory_box.png")

    # 8) Sound On & Sound Off icons
    for on in (True, False):
        img = Image.new("RGBA", (32, 32), P["T"])
        d = ImageDraw.Draw(img)
        d.polygon([(6, 12), (12, 12), (18, 6), (18, 26), (12, 20), (6, 20)], fill=P["CY2"] if on else P["SLATE2"], outline=P["OUT"])
        d.rectangle([7, 13, 12, 19], fill=P["CY3"] if on else P["SLATE3"])
        if on:
            d.arc([16, 10, 23, 22], start=-50, end=50, fill=P["GR2"], width=2)
            d.arc([19, 6, 28, 26], start=-55, end=55, fill=P["CY3"], width=2)
        else:
            d.line([(21, 11), (28, 21)], fill=P["RD2"], width=2)
            d.line([(28, 11), (21, 21)], fill=P["RD2"], width=2)
        save_png(img, "icons/sound_on.png" if on else "icons/sound_off.png")


def generate_cosmetics():
    print("4. Generating 48x48 pixel art cosmetic room decorations...")

    # 1) Cyber Neon Bonsai Plant
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    # Pot
    draw_bevel_box(d, 14, 32, 20, 12, P["SLATE1"], P["STEEL"], P["SLATE0"])
    d.line([(16, 36), (31, 36)], fill=P["CY2"])
    # Trunk
    d.line([(24, 32), (22, 22), (26, 15)], fill=P["COP1"], width=3)
    d.line([(22, 24), (15, 20)], fill=P["COP2"], width=2)
    # Neon foliage clouds
    for fx, fy, rx, ry, col in [
        (14, 18, 7, 5, P["GR1"]), (14, 17, 6, 4, P["GR2"]),
        (26, 13, 9, 6, P["GR1"]), (26, 12, 8, 5, P["GR2"]),
        (33, 20, 6, 4, P["CY1"]), (33, 19, 5, 3, P["CY2"]),
    ]:
        d.ellipse([fx - rx, fy - ry, fx + rx, fy + ry], fill=col, outline=P["OUT"])
    d.point((24, 10), fill=P["GR3"])
    d.point((13, 16), fill=P["GR3"])
    save_png(img, "cosmetics/cosmetic_plant.png")

    # 2) Retro Pixel Poster ("TO THE MOON" rocket pixel art)
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 8, 4, 32, 40, P["DARK"], P["CY2"], P["SLATE0"])
    # Starry sky
    for sx, sy in [(13, 10), (34, 9), (15, 24), (33, 28), (29, 14)]:
        d.point((sx, sy), fill=P["GD4"])
    # Moon
    d.ellipse([26, 8, 35, 17], fill=P["GD3"], outline=P["GD1"])
    # Pixel rocket
    d.polygon([(20, 16), (25, 24), (15, 24)], fill=P["WHITE"], outline=P["OUT"])
    draw_rect(d, 16, 24, 9, 10, P["STEEL"], P["OUT"])
    d.rectangle([19, 26, 22, 29], fill=P["CY2"])
    # Thruster flame
    d.polygon([(17, 34), (24, 34), (20, 41)], fill=P["RD2"])
    d.polygon([(18, 34), (23, 34), (20, 38)], fill=P["GD3"])
    save_png(img, "cosmetics/cosmetic_poster.png")

    # 3) Lucky Pixel Cyber-Cat
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    # Cushion
    d.ellipse([10, 35, 38, 44], fill=P["RD1"], outline=P["OUT"])
    d.ellipse([12, 36, 36, 42], fill=P["RD2"])
    # Body
    d.ellipse([14, 22, 34, 40], fill=P["GD3"], outline=P["OUT"])
    # Head
    d.ellipse([15, 11, 33, 27], fill=P["GD3"], outline=P["OUT"])
    # Ears
    d.polygon([(16, 15), (15, 6), (22, 12)], fill=P["GD2"], outline=P["OUT"])
    d.polygon([(32, 15), (33, 6), (26, 12)], fill=P["GD2"], outline=P["OUT"])
    # Cyber visor eyes
    draw_rect(d, 17, 16, 14, 5, P["DARK"], P["OUT"])
    d.line([(18, 18), (29, 18)], fill=P["CY3"])
    # Collar + Bitocoin bell
    d.line([(17, 26), (31, 26)], fill=P["RD2"], width=2)
    d.ellipse([22, 26, 26, 30], fill=P["GD4"], outline=P["OUT"])
    # Raised lucky paw
    d.ellipse([30, 18, 37, 26], fill=P["GD4"], outline=P["OUT"])
    save_png(img, "cosmetics/cosmetic_cat.png")

    # 4) Neon "HODL" Wall Sign
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 3, 13, 42, 22, P["DARK"], P["MG2"], P["SLATE0"])
    draw_rect(d, 5, 15, 38, 18, P["OUT"])
    # Pixel letters H O D L in bright neon cyan/magenta
    # H
    d.line([(8, 18), (8, 29)], fill=P["CY3"], width=2)
    d.line([(14, 18), (14, 29)], fill=P["CY3"], width=2)
    d.line([(8, 23), (14, 23)], fill=P["CY2"], width=2)
    # O
    d.rectangle([18, 18, 24, 29], outline=P["MG3"], width=2)
    # D
    d.line([(28, 18), (28, 29)], fill=P["GD3"], width=2)
    d.line([(28, 18), (32, 18)], fill=P["GD3"], width=2)
    d.line([(28, 29), (32, 29)], fill=P["GD3"], width=2)
    d.line([(33, 20), (33, 27)], fill=P["GD2"], width=2)
    # L
    d.line([(37, 18), (37, 29)], fill=P["GR2"], width=2)
    d.line([(37, 29), (41, 29)], fill=P["GR2"], width=2)
    save_png(img, "cosmetics/cosmetic_led_sign.png")

    # 5) Golden Bitocoin Trophy
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 13, 36, 22, 8, P["SLATE1"], P["STEEL"], P["DARK"])
    draw_rect(d, 21, 28, 6, 9, P["GD1"], P["OUT"])
    # Cup
    d.polygon([(12, 10), (36, 10), (31, 28), (17, 28)], fill=P["GD2"], outline=P["OUT"])
    d.line([(16, 12), (19, 26)], fill=P["GD4"], width=2)
    # Handles
    d.arc([7, 12, 16, 24], start=90, end=270, fill=P["GD3"], width=2)
    d.arc([32, 12, 41, 24], start=-90, end=90, fill=P["GD3"], width=2)
    # Center cyan crest
    d.polygon([(24, 14), (28, 19), (24, 24), (20, 19)], fill=P["CY3"], outline=P["OUT"])
    save_png(img, "cosmetics/cosmetic_trophy.png")

    # 6) Mini Retro Arcade Cabinet
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    draw_bevel_box(d, 11, 5, 26, 40, P["SLATE1"], P["SLATE3"], P["DARK"])
    # Marquee
    draw_rect(d, 13, 7, 22, 6, P["MG2"], P["OUT"])
    d.line([(15, 10), (33, 10)], fill=P["GD4"])
    # CRT screen
    draw_rect(d, 14, 15, 20, 13, P["CY0"], P["OUT"])
    d.rectangle([16, 17, 31, 25], fill=P["DARK"])
    d.rectangle([18, 21, 21, 23], fill=P["GR2"])
    d.rectangle([26, 18, 29, 20], fill=P["CY3"])
    # Joystick deck
    draw_bevel_box(d, 10, 29, 28, 5, P["SLATE2"], P["STEEL"], P["SLATE0"])
    d.line([(16, 26), (16, 30)], fill=P["STEEL"])
    d.ellipse([14, 24, 18, 28], fill=P["RD2"])
    d.point((25, 31), fill=P["CY3"])
    d.point((28, 31), fill=P["GD3"])
    # Coin door
    draw_rect(d, 18, 36, 12, 7, P["SLATE0"], P["OUT"])
    d.rectangle([20, 38, 22, 41], fill=P["RD2"])
    d.rectangle([25, 38, 27, 41], fill=P["RD2"])
    save_png(img, "cosmetics/cosmetic_arcade.png")

    # 7) Cyber Water Fountain (Isometric 2.5D with projected shadow)
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    d.ellipse([6, 33, 42, 45], fill=hex_rgba("#04050a", 160))
    # Stone isometric basin
    d.ellipse([8, 26, 40, 41], fill=P["SLATE2"], outline=P["OUT"])
    d.ellipse([11, 28, 37, 38], fill=P["CY1"], outline=P["CY3"])
    # Center neon pillar & water arcs
    draw_rect(d, 21, 14, 6, 19, P["STEEL"], P["OUT"])
    d.ellipse([19, 10, 29, 16], fill=P["CY3"], outline=P["OUT"])
    d.arc([13, 12, 24, 30], start=180, end=340, fill=P["CY3"], width=2)
    d.arc([24, 12, 35, 30], start=200, end=360, fill=P["CY3"], width=2)
    d.point((24, 8), fill=P["WHITE"])
    d.point((16, 26), fill=P["WHITE"])
    d.point((31, 27), fill=P["WHITE"])
    save_png(img, "cosmetics/cosmetic_fountain.png")

    # 8) Blinking Holographic Terminal (Isometric 2.5D)
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    d.polygon([(8, 39), (24, 46), (42, 39), (26, 32)], fill=hex_rgba("#04050a", 165))
    draw_bevel_box(d, 12, 22, 24, 20, P["SLATE1"], P["SLATE3"], P["DARK"])
    # Angled holographic monitor
    draw_rect(d, 11, 7, 26, 17, P["DARK"], P["CY2"])
    d.line([(14, 11), (32, 11)], fill=P["GR2"], width=2)
    d.line([(14, 15), (27, 15)], fill=P["CY3"], width=2)
    d.line([(14, 19), (30, 19)], fill=P["GD3"], width=2)
    # Keyboard deck LEDs
    d.rectangle([15, 26, 33, 30], fill=P["SLATE0"], outline=P["OUT"])
    d.point((18, 28), fill=P["GR2"])
    d.point((22, 28), fill=P["CY3"])
    d.point((26, 28), fill=P["MG2"])
    save_png(img, "cosmetics/cosmetic_terminal.png")

    # 9) Neon Billiards Table (Isometric 2.5D Minigame Decor)
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    d.polygon([(4, 34), (24, 45), (44, 34), (24, 24)], fill=hex_rgba("#04050a", 165))
    # Table legs
    d.rectangle([8, 26, 12, 38], fill=P["SLATE0"], outline=P["OUT"])
    d.rectangle([36, 26, 40, 38], fill=P["SLATE0"], outline=P["OUT"])
    d.rectangle([22, 31, 26, 43], fill=P["SLATE0"], outline=P["OUT"])
    # Isometric wood/neon frame + green felt
    d.polygon([(4, 23), (24, 12), (44, 23), (24, 34)], fill=P["COP2"], outline=P["OUT"])
    d.polygon([(9, 23), (24, 15), (39, 23), (24, 31)], fill=P["GR1"], outline=P["GR2"])
    # Glowing billiard balls & cue
    d.ellipse([19, 20, 23, 24], fill=P["WHITE"])
    d.ellipse([27, 19, 31, 23], fill=P["GD3"])
    d.ellipse([25, 23, 29, 27], fill=P["MG2"])
    d.line([(10, 27), (20, 22)], fill=P["GD4"], width=2)
    save_png(img, "cosmetics/cosmetic_billiards.png")

    # 10) 16-Bit Pro Console Station (Isometric Minigame Decor)
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    d.polygon([(7, 37), (24, 45), (41, 37), (24, 29)], fill=hex_rgba("#04050a", 165))
    # TV stand & CRT monitor
    draw_bevel_box(d, 10, 26, 28, 13, P["SLATE1"], P["STEEL"], P["DARK"])
    draw_bevel_box(d, 11, 8, 26, 18, P["SLATE2"], P["SLATE3"], P["DARK"])
    draw_rect(d, 14, 11, 20, 12, P["DARK"], P["OUT"])
    # Pixel game screen
    d.rectangle([16, 15, 22, 20], fill=P["CY3"])
    d.rectangle([25, 13, 31, 18], fill=P["MG2"])
    d.rectangle([20, 20, 28, 22], fill=P["GD3"])
    # Console deck + 2 controllers
    draw_rect(d, 15, 29, 18, 6, P["SLATE0"], P["CY2"])
    d.point((18, 32), fill=P["RD2"])
    d.point((30, 32), fill=P["GR2"])
    save_png(img, "cosmetics/cosmetic_console.png")

    # 11) Circuit Test Panel (Isometric Minigame Decor)
    img = Image.new("RGBA", (48, 48), P["T"])
    d = ImageDraw.Draw(img)
    d.rectangle([9, 40, 39, 45], fill=hex_rgba("#04050a", 160))
    draw_bevel_box(d, 9, 6, 30, 36, P["SLATE1"], P["GD2"], P["DARK"])
    draw_rect(d, 12, 10, 24, 26, P["DARK"], P["OUT"])
    # Neon circuit traces
    d.line([(15, 14), (24, 14), (24, 22), (33, 22)], fill=P["CY3"], width=2)
    d.line([(15, 28), (21, 28), (21, 20), (33, 20)], fill=P["GR2"], width=2)
    d.ellipse([13, 12, 17, 16], fill=P["GD3"])
    d.ellipse([31, 20, 35, 24], fill=P["GD3"])
    d.ellipse([13, 26, 17, 30], fill=P["MG2"])
    # Bottom toggle switches
    for sx in (15, 22, 29):
        d.rectangle([sx, 37, sx + 3, 40], fill=P["GD3"])
    save_png(img, "cosmetics/cosmetic_circuit_board.png")


def generate_map_districts_and_buildings():
    print("5. Generating 16-bit aerial district maps and pixel art building sprites...")

    # Helper to draw a top-down 360x420 district aerial tilemap with roads, lots & theme props
    def make_district_map(
        filename: str,
        ground: tuple,
        ground_alt: tuple,
        road: tuple,
        sidewalk: tuple,
        lane_line: tuple,
        lot_pad: tuple,
        lot_border: tuple,
        theme: str,
    ):
        W, H = 360, 420
        img = Image.new("RGBA", (W, H), ground)
        d = ImageDraw.Draw(img)

        # Subtle 12px pixel terrain grid texture
        for ty in range(0, H, 12):
            for tx in range(0, W, 12):
                if ((tx // 12) + (ty // 12)) % 2 == 0:
                    d.rectangle([tx, ty, tx + 11, ty + 11], fill=ground_alt)

        # Horizontal & vertical avenues (crossroad + perimeter loop)
        # Main vertical avenue centered at x=180 (w=46), main horizontal avenue at y=205 (h=44)
        # Outer ring road along borders
        roads = [
            (0, 184, W, 228),      # Central horizontal street
            (158, 0, 202, H),      # Central vertical street
            (18, 18, W - 18, 42),  # North street
            (18, H - 42, W - 18, H - 18),  # South street
            (18, 18, 42, H - 18),  # West street
            (W - 42, 18, W - 18, H - 18),  # East street
        ]
        # Sidewalks first
        for x0, y0, x1, y1 in roads:
            d.rectangle([x0 - 5, y0 - 5, x1 + 5, y1 + 5], fill=sidewalk)
        # Asphalt roads
        for x0, y0, x1, y1 in roads:
            d.rectangle([x0, y0, x1, y1], fill=road)

        # Dashed lane markings on main crossroad
        for x in range(48, W - 48, 16):
            if 150 <= x <= 208:
                continue
            d.rectangle([x, 205, x + 8, 207], fill=lane_line)
        for y in range(48, H - 48, 16):
            if 176 <= y <= 234:
                continue
            d.rectangle([179, y, 181, y + 8], fill=lane_line)

        # Crosswalks around central intersection
        for i in range(5):
            off = 188 + i * 7
            d.rectangle([150, off, 157, off + 3], fill=P["WHITE"])
            d.rectangle([203, off, 210, off + 3], fill=P["WHITE"])
            offx = 162 + i * 7
            d.rectangle([offx, 176, offx + 3, 183], fill=P["WHITE"])
            d.rectangle([offx, 229, offx + 3, 236], fill=P["WHITE"])

        # 4 paved building lots aligned with the 4 quadrants:
        # NW: center (100, 114), NE: center (260, 114), SW: center (100, 304), SE: center (260, 304)
        lots = [
            (54, 62, 146, 166),
            (214, 62, 306, 166),
            (54, 250, 146, 356),
            (214, 250, 306, 356),
        ]
        for x0, y0, x1, y1 in lots:
            d.rectangle([x0, y0, x1, y1], fill=lot_pad, outline=lot_border, width=2)
            # Inner dashed blueprint corners
            d.rectangle([x0 + 6, y0 + 6, x1 - 6, y1 - 6], outline=sidewalk, width=1)

        # Theme environmental details
        if theme == "suburbio":
            # Pixel trees & bushes around lots
            for tx, ty in [(48, 52), (148, 52), (212, 52), (310, 52), (48, 242), (310, 242), (48, 362), (310, 362)]:
                d.ellipse([tx - 7, ty - 7, tx + 7, ty + 7], fill=P["GR0"], outline=P["OUT"])
                d.ellipse([tx - 5, ty - 6, tx + 5, ty + 4], fill=P["GR1"])
                d.point((tx - 2, ty - 3), fill=P["GR2"])
            # Warm streetlights
            for lx, ly in [(152, 170), (208, 170), (152, 242), (208, 242)]:
                d.ellipse([lx - 4, ly - 4, lx + 4, ly + 4], fill=P["GD3"])
                d.point((lx, ly), fill=P["WHITE"])
        elif theme == "valle_frio":
            # Snowy pine trees & ice crystals
            for tx, ty in [(48, 52), (148, 52), (212, 52), (310, 52), (48, 364), (310, 364)]:
                d.polygon([(tx, ty - 10), (tx - 7, ty + 5), (tx + 7, ty + 5)], fill=hex_rgba("#124852"), outline=P["OUT"])
                d.polygon([(tx, ty - 10), (tx - 4, ty - 2), (tx + 4, ty - 2)], fill=P["WHITE"])
            # Frozen pond accent top-center-left
            d.ellipse([170, 5, 190, 15], fill=P["CY2"], outline=P["CY3"])
            # Cyan cryo conduits along roads
            for lx, ly in [(152, 170), (208, 170), (152, 242), (208, 242)]:
                d.rectangle([lx - 3, ly - 3, lx + 3, ly + 3], fill=P["CY3"], outline=P["OUT"])
        elif theme == "parque_industrial":
            # Hazard yellow striping & high-voltage pylons
            for px, py in [(48, 52), (310, 52), (48, 364), (310, 364)]:
                d.rectangle([px - 6, py - 6, px + 6, py + 6], fill=P["SLATE2"], outline=P["OUT"])
                d.line([(px - 5, py - 5), (px + 5, py + 5)], fill=P["GD2"])
                d.line([(px + 5, py - 5), (px - 5, py + 5)], fill=P["GD2"])
                d.point((px, py), fill=P["RD2"])
            # Power lines across street
            d.line([(48, 52), (310, 52)], fill=P["GD1"], width=1)
            d.line([(48, 364), (310, 364)], fill=P["GD1"], width=1)
        elif theme == "distrito_central":
            # Cyberpunk neon avenue strips & fiber nodes
            d.line([(156, 44), (156, 174)], fill=P["CY2"], width=2)
            d.line([(204, 44), (204, 174)], fill=P["MG2"], width=2)
            d.line([(156, 238), (156, 372)], fill=P["MG2"], width=2)
            d.line([(204, 238), (204, 372)], fill=P["CY2"], width=2)
            for lx, ly in [(152, 170), (208, 170), (152, 242), (208, 242)]:
                d.ellipse([lx - 5, ly - 5, lx + 5, ly + 5], fill=P["CY2"])
                d.ellipse([lx - 2, ly - 2, lx + 2, ly + 2], fill=P["WHITE"])

        save_png(img, f"map/{filename}")

    make_district_map(
        "district_suburbio.png",
        ground=hex_rgba("#12261e"),
        ground_alt=hex_rgba("#162e24"),
        road=hex_rgba("#1b2136"),
        sidewalk=hex_rgba("#3b496b"),
        lane_line=hex_rgba("#d9b343"),
        lot_pad=hex_rgba("#1b3329"),
        lot_border=hex_rgba("#2d5e48"),
        theme="suburbio",
    )
    make_district_map(
        "district_valle_frio.png",
        ground=hex_rgba("#132538"),
        ground_alt=hex_rgba("#193047"),
        road=hex_rgba("#1c243b"),
        sidewalk=hex_rgba("#5a7da3"),
        lane_line=hex_rgba("#6be8ff"),
        lot_pad=hex_rgba("#1c3852"),
        lot_border=hex_rgba("#3888b8"),
        theme="valle_frio",
    )
    make_district_map(
        "district_parque_industrial.png",
        ground=hex_rgba("#1f1d29"),
        ground_alt=hex_rgba("#262333"),
        road=hex_rgba("#14151f"),
        sidewalk=hex_rgba("#4e5369"),
        lane_line=hex_rgba("#f5aa14"),
        lot_pad=hex_rgba("#272838"),
        lot_border=hex_rgba("#7a5c22"),
        theme="parque_industrial",
    )
    make_district_map(
        "district_distrito_central.png",
        ground=hex_rgba("#101126"),
        ground_alt=hex_rgba("#161733"),
        road=hex_rgba("#090b17"),
        sidewalk=hex_rgba("#394070"),
        lane_line=hex_rgba("#ff33c4"),
        lot_pad=hex_rgba("#181a38"),
        lot_border=hex_rgba("#6e35a8"),
        theme="distrito_central",
    )

    # 9 High-Detail 80x80 2D Pseudo-3D Building Assets (front facade + shaded 3D side wall + angled shadow + directional rim light)
    def base_pseudo3d_canvas():
        img = Image.new("RGBA", (80, 80), P["T"])
        d = ImageDraw.Draw(img)
        # Angled pseudo-3D cast ground shadow extending right & down
        d.polygon(
            [(14, 67), (54, 67), (73, 56), (71, 65), (56, 74), (12, 74)],
            fill=hex_rgba("#03050c", 195),
        )
        return img, d

    def draw_pseudo3d_block(d, x, y, w, h, depth_x, depth_y, front_col, side_col, top_col, rim_col):
        # Top roof plane (slanted back-right for pseudo-3D volume)
        d.polygon(
            [
                (x, y),
                (x + depth_x, y - depth_y),
                (x + w + depth_x, y - depth_y),
                (x + w, y),
            ],
            fill=top_col,
            outline=P["OUT"],
        )
        # Right 3D depth wall (shaded)
        d.polygon(
            [
                (x + w, y),
                (x + w + depth_x, y - depth_y),
                (x + w + depth_x, y + h - depth_y),
                (x + w, y + h),
            ],
            fill=side_col,
            outline=P["OUT"],
        )
        # Front lit facade
        draw_rect(d, x, y, w, h, front_col, P["OUT"])
        # Top-left directional lighting rim highlight
        d.line([(x + 1, y + 1), (x + w - 2, y + 1)], fill=rim_col)
        d.line([(x + 1, y + 1), (x + 1, y + h - 2)], fill=rim_col)

    def draw_pitched_pseudo3d_roof(d, x, y, w, peak_h, depth_x, depth_y, front_col, slope_col, ridge_col):
        # Extruded back-right roof slope (pseudo-3D volume)
        d.polygon(
            [
                (x + w // 2, y - peak_h),
                (x + w // 2 + depth_x, y - peak_h - depth_y),
                (x + w + depth_x + 2, y - depth_y + 2),
                (x + w + 2, y + 2),
            ],
            fill=slope_col,
            outline=P["OUT"],
        )
        # Front gable triangle
        d.polygon(
            [(x - 3, y + 2), (x + w // 2, y - peak_h), (x + w + 3, y + 2)],
            fill=front_col,
            outline=P["OUT"],
        )
        # Lit ridge line
        d.line([(x + w // 2, y - peak_h), (x + w // 2 + depth_x, y - peak_h - depth_y)], fill=ridge_col, width=2)

    # 1) Sede Inicial (Gamer House HQ — pseudo-3D solar roof + cyan skylight + glowing garage)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 10, 34, 44, 34, 15, 10, hex_rgba("#3b4a70"), hex_rgba("#222b45"), P["CY1"], hex_rgba("#7a95cc"))
    draw_pitched_pseudo3d_roof(d, 10, 34, 44, 18, 15, 10, P["CY0"], P["CY1"], P["CY3"])
    # Solar panel grid on roof slope
    d.polygon([(38, 22), (50, 15), (61, 25), (49, 32)], fill=hex_rgba("#123966"), outline=P["CY3"])
    d.line([(44, 19), (55, 28)], fill=P["CY2"])
    # Glowing garage + warm room window
    draw_rect(d, 14, 46, 18, 20, P["DARK"], P["OUT"])
    for gy in range(49, 65, 3):
        d.line([(16, gy), (30, gy)], fill=P["SLATE2"])
    d.rectangle([15, 43, 31, 45], fill=P["CY3"])
    draw_rect(d, 36, 44, 13, 12, P["GD3"], P["OUT"])
    d.line([(42, 44), (42, 56)], fill=P["OUT"])
    # Side wall shaded AC unit
    d.polygon([(58, 43), (65, 38), (65, 48), (58, 53)], fill=P["SLATE1"], outline=P["OUT"])
    save_png(img, "map/bldg_sede_inicial.png")

    # 2) Casa Suburbana (pseudo-3D terracotta roof + solar panels + warm windows)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 11, 36, 42, 32, 15, 10, hex_rgba("#5a6588"), hex_rgba("#323a54"), hex_rgba("#b54e4e"), hex_rgba("#99a7cf"))
    draw_pitched_pseudo3d_roof(d, 11, 36, 42, 17, 15, 10, hex_rgba("#963d3d"), hex_rgba("#bd5555"), hex_rgba("#ff9988"))
    # Rooftop solar panel
    d.polygon([(37, 25), (49, 18), (59, 27), (47, 34)], fill=hex_rgba("#154578"), outline=P["CY2"])
    # Windows & door
    draw_rect(d, 15, 44, 10, 10, P["GD3"], P["OUT"])
    draw_rect(d, 39, 44, 10, 10, P["CY2"], P["OUT"])
    draw_rect(d, 27, 49, 9, 18, P["COP1"], P["OUT"])
    # Side wall window
    d.polygon([(57, 42), (64, 37), (64, 46), (57, 51)], fill=P["GD2"], outline=P["OUT"])
    save_png(img, "map/bldg_casa.png")

    # 3) Depósito Barrial (pseudo-3D warehouse with ribbed roof & neon strip)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 8, 28, 48, 40, 16, 11, hex_rgba("#384463"), hex_rgba("#1f263b"), hex_rgba("#5c6d94"), hex_rgba("#8da3cc"))
    # Corrugated roof ribs
    for rx in range(14, 54, 8):
        d.line([(rx, 28), (rx + 14, 18)], fill=P["SLATE0"], width=1)
    # Big rolling door + green status LED bar
    draw_rect(d, 13, 41, 26, 25, P["DARK"], P["OUT"])
    for ry in range(44, 65, 3):
        d.line([(15, ry), (37, ry)], fill=P["SLATE2"])
    d.rectangle([14, 37, 38, 39], fill=P["GR2"])
    draw_rect(d, 43, 44, 9, 12, P["GD3"], P["OUT"])
    # Side power box
    d.polygon([(60, 44), (68, 38), (68, 52), (60, 58)], fill=P["SLATE2"], outline=P["OUT"])
    save_png(img, "map/bldg_deposito.png")

    # 4) Casa Alpina Térmica (pseudo-3D timber lodge with deep snowy roof)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 11, 36, 42, 32, 15, 10, P["COP2"], P["COP1"], P["WHITE"], hex_rgba("#f0b88a"))
    draw_pitched_pseudo3d_roof(d, 11, 36, 42, 18, 15, 10, P["CY3"], P["WHITE"], P["WHITE"])
    draw_rect(d, 15, 44, 11, 11, P["GD4"], P["OUT"])
    draw_rect(d, 38, 44, 11, 11, P["CY2"], P["OUT"])
    draw_rect(d, 28, 50, 8, 17, P["DARK"], P["OUT"])
    d.polygon([(57, 42), (64, 37), (64, 46), (57, 51)], fill=P["GD3"], outline=P["OUT"])
    save_png(img, "map/bldg_casa_alpina.png")

    # 5) Depósito Criogénico (pseudo-3D frosted cyan cryo depot with twin roof turbines)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 7, 28, 48, 40, 17, 11, P["CY0"], hex_rgba("#092b40"), P["CY2"], P["CY3"])
    draw_pixel_fan(d, 26, 22, 6, 0, blade_col=P["WHITE"])
    draw_pixel_fan(d, 48, 22, 6, 2, blade_col=P["WHITE"])
    draw_rect(d, 14, 41, 34, 24, P["DARK"], P["OUT"])
    d.line([(17, 46), (45, 46)], fill=P["CY3"], width=2)
    d.line([(17, 53), (45, 53)], fill=P["CY2"], width=2)
    d.line([(17, 60), (45, 60)], fill=P["WHITE"], width=1)
    # Frosted cryo pipe on right 3D side wall
    d.line([(59, 32), (59, 58)], fill=P["CY3"], width=3)
    save_png(img, "map/bldg_deposito_frio.png")

    # 6) Local Eléctrico 380V (pseudo-3D industrial shop with hazard stripes & coils)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 9, 30, 46, 38, 16, 11, hex_rgba("#3b4259"), hex_rgba("#202433"), hex_rgba("#5c6582"), P["GD3"])
    for hx in range(11, 52, 6):
        d.rectangle([hx, 33, hx + 3, 36], fill=P["GD3"])
    # Copper transformer coils on roof
    draw_rect(d, 18, 16, 8, 9, P["COP2"], P["OUT"])
    draw_rect(d, 44, 16, 8, 9, P["COP2"], P["OUT"])
    d.line([(26, 19), (44, 19)], fill=P["GD4"], width=2)
    draw_rect(d, 14, 43, 36, 22, P["DARK"], P["OUT"])
    d.rectangle([17, 46, 29, 61], fill=P["CY2"])
    d.rectangle([34, 46, 47, 61], fill=P["GD3"])
    save_png(img, "map/bldg_local_industrial.png")

    # 7) Nave Logística Minera (pseudo-3D mega hangar with 3 roof fans & dual bays)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 6, 26, 50, 42, 18, 12, hex_rgba("#323c57"), hex_rgba("#1b2133"), hex_rgba("#526085"), P["STEEL"])
    for fx in (22, 37, 52):
        draw_pixel_fan(d, fx, 20, 5, fx % 4, blade_col=P["GR2"])
    draw_rect(d, 11, 41, 18, 25, P["DARK"], P["OUT"])
    draw_rect(d, 34, 41, 18, 25, P["DARK"], P["OUT"])
    d.rectangle([11, 36, 52, 39], fill=P["GD3"])
    # Side vent slats
    for sy in range(34, 56, 5):
        d.line([(60, sy), (70, sy - 6)], fill=P["GR2"], width=1)
    save_png(img, "map/bldg_nave_industrial.png")

    # 8) Local Tech Fibra 10G (pseudo-3D glass & magenta/cyan storefront)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 9, 26, 46, 42, 16, 11, hex_rgba("#192040"), hex_rgba("#0d1229"), hex_rgba("#3b2663"), P["MG2"])
    draw_rect(d, 13, 32, 38, 14, P["CY1"], P["OUT"])
    d.line([(15, 35), (48, 35)], fill=P["CY3"], width=2)
    draw_rect(d, 13, 50, 16, 16, P["MG1"], P["OUT"])
    draw_rect(d, 33, 50, 18, 16, P["CY0"], P["OUT"])
    # Glowing side glass
    d.polygon([(58, 30), (68, 24), (68, 44), (58, 50)], fill=P["CY0"], outline=P["CY3"])
    # Rooftop fiber spire
    d.line([(40, 6), (40, 20)], fill=P["STEEL"], width=2)
    d.ellipse([36, 4, 44, 11], fill=P["MG3"], outline=P["OUT"])
    save_png(img, "map/bldg_local_central.png")

    # 9) Torre Data Center (pseudo-3D cyberpunk skyscraper with golden/cyan trim & helipad)
    img, d = base_pseudo3d_canvas()
    draw_pseudo3d_block(d, 14, 16, 38, 52, 16, 10, hex_rgba("#121a38"), hex_rgba("#090e21"), hex_rgba("#2f3e6e"), P["GD3"])
    # Vertical neon gold & cyan light corners
    d.line([(16, 18), (16, 66)], fill=P["GD3"], width=2)
    d.line([(50, 18), (50, 66)], fill=P["CY3"], width=2)
    # Lit glass floors front + side
    for fy in range(22, 62, 7):
        col = P["CY2"] if (fy // 7) % 2 == 0 else P["GD2"]
        d.rectangle([20, fy, 46, fy + 4], fill=col)
        d.line([(55, fy), (65, fy - 6)], fill=col, width=2)
    # Roof helipad & green beacon
    d.ellipse([28, 8, 52, 15], fill=P["SLATE1"], outline=P["GD3"])
    d.rectangle([38, 4, 42, 10], fill=P["GR2"])
    save_png(img, "map/bldg_torre_central.png")


def generate_contact_sheet():
    """Creates a scratch preview collage to visually verify all generated sprites & icons."""
    scratch_dir = os.path.join(ARTIFACTS_DIR, "scratch")
    os.makedirs(scratch_dir, exist_ok=True)
    canvas = Image.new("RGBA", (540, 560), hex_rgba("#090b18"))
    y = 12
    for fname in [
        "sprites/rig_pc_gamer.png",
        "sprites/rig_gpu_starter.png",
        "sprites/rig_gpu_pro.png",
        "sprites/rig_asic_rack.png",
        "sprites/rig_asic_cluster.png",
        "sprites/rig_quantum_cryo.png",
        "sprites/smoke_overheat.png",
        "sprites/coin_spin.png",
    ]:
        im = Image.open(os.path.join(ASSETS_DIR, fname)).convert("RGBA")
        canvas.paste(im, (12, y), im)
        y += im.height + 8

    # Paste icons & cosmetics on right column
    iy = 12
    ix = 320
    for fname in [
        "icons/bitocoin.png", "icons/usd.png", "icons/hash.png", "icons/fan_cooling.png",
        "icons/staking_lock.png", "icons/thermometer.png", "icons/power_bill.png",
        "icons/market_chart.png", "icons/shop_bag.png", "icons/investor_trophy.png",
        "icons/hardware_gpu.png", "icons/sound_on.png", "icons/sound_off.png",
    ]:
        im = Image.open(os.path.join(ASSETS_DIR, fname)).convert("RGBA")
        canvas.paste(im, (ix, iy), im)
        ix += 40
        if ix > 490:
            ix = 320
            iy += 40

    iy += 50
    ix = 320
    for fname in [
        "cosmetics/cosmetic_plant.png", "cosmetics/cosmetic_poster.png",
        "cosmetics/cosmetic_cat.png", "cosmetics/cosmetic_led_sign.png",
        "cosmetics/cosmetic_trophy.png", "cosmetics/cosmetic_arcade.png",
    ]:
        im = Image.open(os.path.join(ASSETS_DIR, fname)).convert("RGBA")
        canvas.paste(im, (ix, iy), im)
        ix += 56
        if ix > 470:
            ix = 320
            iy += 56

    logo = Image.open(os.path.join(ASSETS_DIR, "ui/logo_bitogranja.png")).convert("RGBA")
    logo_sm = logo.resize((200, int(logo.height * 200 / logo.width)), Image.Resampling.NEAREST)
    canvas.paste(logo_sm, (320, iy + 20), logo_sm)

    out_path = os.path.join(scratch_dir, "asset_contact_sheet.png")
    canvas.save(out_path)
    print(f"  [PREVIEW] Contact sheet saved to {out_path}")


if __name__ == "__main__":
    process_backgrounds()
    process_skins()
    process_city_map()
    process_isometric_maps()
    process_logo()
    generate_rig_pc_gamer()
    generate_rig_gpu_starter()
    generate_rig_gpu_pro()
    generate_rig_asic_rack()
    generate_rig_asic_cluster()
    generate_rig_quantum_cryo()
    generate_smoke_overheat()
    generate_coin_spin_and_icon()
    generate_icons()
    generate_cosmetics()
    generate_map_districts_and_buildings()
    generate_contact_sheet()
    print("All Bitogranja pixel art assets generated successfully!")
