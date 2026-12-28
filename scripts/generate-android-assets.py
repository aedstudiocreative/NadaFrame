#!/usr/bin/env python3
"""
Generate cohesive NadaFrame Android launcher icons and splash screens
matching the amber/gold vinyl-frame brand aesthetic using pure Python 3.
Zero external dependencies required.
"""
import math
import os
import struct
import sys
import zlib


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def sdf_round_rect(px: float, py: float, cx: float, cy: float, hw: float, hh: float, r: float) -> float:
    dx = max(abs(px - cx) - hw + r, 0.0)
    dy = max(abs(py - cy) - hh + r, 0.0)
    return math.hypot(dx, dy) - r + min(max(abs(px - cx) - hw + r, abs(py - cy) - hh + r), 0.0)


def amber_grad(u: float, v: float):
    t = max(0.0, min(1.0, (u + v) * 0.5))
    if t < 0.48:
        k = t / 0.48
        return (lerp(253, 245, k), lerp(230, 158, k), lerp(138, 11, k))
    k = (t - 0.48) / 0.52
    return (lerp(245, 180, k), lerp(158, 83, k), lerp(11, 9, k))


BARS = [
    (176, 220, 22, 72, False),
    (214, 176, 22, 160, False),
    (252, 148, 22, 216, True),
    (290, 192, 22, 128, False),
    (328, 228, 22, 56, False),
]


def save_png(path: str, width: int, height: int, buf: bytearray) -> None:
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    raw = bytearray()
    row_bytes = width * 4
    for y in range(height):
        raw.append(0)
        start = y * row_bytes
        raw.extend(buf[start : start + row_bytes])

    def chunk(ctype: bytes, data: bytes) -> bytes:
        c = ctype + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 6))
        + chunk(b"IEND", b"")
    )
    with open(path, "wb") as f:
        f.write(png)


def render_icon(size: int, mode: str = "square") -> bytearray:
    """
    mode:
      - 'square': rounded-square app icon (transparent outer corners)
      - 'round': circular launcher icon (transparent outer corners)
      - 'foreground': adaptive icon foreground (transparent bg, icon inside 66% safe zone)
      - 'full': full-bleed background icon
    """
    ss = 2 if size <= 192 else 1
    buf = bytearray(size * size * 4)
    scale = 0.62 if mode == "foreground" else 0.92 if mode == "round" else 1.0

    for y in range(size):
        row_off = y * size * 4
        for x in range(size):
            r_acc = g_acc = b_acc = a_acc = 0.0
            for sy in range(ss):
                for sx in range(ss):
                    nx = (x + (sx + 0.5) / ss) / size
                    ny = (y + (sy + 0.5) / ss) / size
                    px = (nx - 0.5) / scale * 512.0 + 256.0
                    py = (ny - 0.5) / scale * 512.0 + 256.0

                    if mode == "foreground":
                        cr = cg = cb = 0.0
                        ca = 0.0
                    else:
                        bg_t = max(0.0, min(1.0, (nx + ny) * 0.5))
                        cr = lerp(31, 16, bg_t)
                        cg = lerp(27, 14, bg_t)
                        cb = lerp(22, 12, bg_t)
                        ca = 255.0

                        if mode == "round":
                            if math.hypot(nx - 0.5, ny - 0.5) > 0.495:
                                ca = 0.0
                        elif mode == "square":
                            if sdf_round_rect(nx * 512.0, ny * 512.0, 256, 256, 256, 256, 112) > 0.5:
                                ca = 0.0

                    if mode == "foreground" or ca > 0:
                        if mode != "foreground":
                            d_frame = abs(sdf_round_rect(px, py, 256, 256, 216, 216, 84)) - 3.0
                            if d_frame < 0.0 and ca > 0:
                                ar, ag, ab = amber_grad((px - 96) / 320, (py - 96) / 320)
                                cr = lerp(cr, ar, 0.30)
                                cg = lerp(cg, ag, 0.30)
                                cb = lerp(cb, ab, 0.30)

                        d_ring = abs(math.hypot(px - 256, py - 256) - 142.0) - 13.0
                        if d_ring < 0.0:
                            ar, ag, ab = amber_grad((px - 96) / 320, (py - 96) / 320)
                            cr, cg, cb = ar, ag, ab
                            ca = 255.0

                        for bx, by, bw, bh, bright in BARS:
                            d_bar = sdf_round_rect(px, py, bx + bw / 2, by + bh / 2, bw / 2, bh / 2, bw / 2)
                            if d_bar < 0.0:
                                if bright:
                                    cr, cg, cb = 254.0, 243.0, 199.0
                                else:
                                    cr, cg, cb = amber_grad((px - 96) / 320, (py - 96) / 320)
                                ca = 255.0

                    w = ca / 255.0
                    r_acc += cr * w
                    g_acc += cg * w
                    b_acc += cb * w
                    a_acc += ca

            ao = a_acc / (ss * ss)
            idx = row_off + x * 4
            if ao > 0.5:
                inv = 1.0 / (a_acc / 255.0)
                buf[idx] = max(0, min(255, int(r_acc * inv + 0.5)))
                buf[idx + 1] = max(0, min(255, int(g_acc * inv + 0.5)))
                buf[idx + 2] = max(0, min(255, int(b_acc * inv + 0.5)))
                buf[idx + 3] = max(0, min(255, int(ao + 0.5)))

    return buf


def render_splash(width: int, height: int) -> bytearray:
    """Renders warm dark vinyl background with soft amber glow + centered NadaFrame emblem."""
    buf = bytearray(width * height * 4)
    min_dim = min(width, height)
    cx = width * 0.5
    cy = height * 0.47
    emblem_r = min_dim * 0.165
    glow_r = min_dim * 0.52

    for y in range(height):
        row_off = y * width * 4
        dy = y - cy
        ny = y / max(1, height - 1)
        for x in range(width):
            dx = x - cx
            dist = math.hypot(dx, dy)
            nx = x / max(1, width - 1)

            # Deep warm obsidian base gradient
            bg_t = max(0.0, min(1.0, (nx + ny) * 0.5))
            cr = lerp(26, 15, bg_t)
            cg = lerp(22, 13, bg_t)
            cb = lerp(18, 11, bg_t)

            # Soft radial amber ambient glow behind emblem
            if dist < glow_r:
                g = (1.0 - dist / glow_r) ** 2.1
                cr += 195 * g * 0.18
                cg += 118 * g * 0.18
                cb += 22 * g * 0.18

            # Subtle concentric vinyl grooves
            if dist > emblem_r * 1.15 and dist < min_dim * 0.48:
                groove = math.sin(dist / max(1.0, min_dim * 0.011))
                if groove > 0.88:
                    fade = max(0.0, 1.0 - dist / (min_dim * 0.48))
                    cr += 245 * 0.028 * fade
                    cg += 158 * 0.028 * fade
                    cb += 11 * 0.028 * fade

            # Emblem inside rounded dark card with amber ring + 5 equalizer bars
            card_hw = emblem_r * 1.16
            d_card = sdf_round_rect(x, y, cx, cy, card_hw, card_hw, emblem_r * 0.46)
            if d_card < 0.0:
                cr = lerp(32, 18, (dx / card_hw + dy / card_hw + 2.0) * 0.25)
                cg = lerp(28, 15, (dx / card_hw + dy / card_hw + 2.0) * 0.25)
                cb = lerp(23, 13, (dx / card_hw + dy / card_hw + 2.0) * 0.25)

                # Thin outer amber rim
                if d_card > -max(1.5, min_dim * 0.004):
                    ar, ag, ab = amber_grad((dx / card_hw + 1) * 0.5, (dy / card_hw + 1) * 0.5)
                    cr = lerp(cr, ar, 0.48)
                    cg = lerp(cg, ag, 0.48)
                    cb = lerp(cb, ab, 0.48)

                # Scale coordinates into 512 icon space
                px = dx / (card_hw * 0.96) * 256.0 + 256.0
                py = dy / (card_hw * 0.96) * 256.0 + 256.0

                d_ring = abs(math.hypot(px - 256.0, py - 256.0) - 142.0) - 13.0
                if d_ring < 0.0:
                    cr, cg, cb = amber_grad((px - 96) / 320, (py - 96) / 320)

                for bx, by, bw, bh, bright in BARS:
                    d_bar = sdf_round_rect(px, py, bx + bw / 2, by + bh / 2, bw / 2, bh / 2, bw / 2)
                    if d_bar < 0.0:
                        if bright:
                            cr, cg, cb = 254.0, 243.0, 199.0
                        else:
                            cr, cg, cb = amber_grad((px - 96) / 320, (py - 96) / 320)

            # Subtle equalizer underline accent below emblem
            bar_y = cy + card_hw + min_dim * 0.055
            if abs(y - bar_y) < max(2.0, min_dim * 0.0045):
                half_w = min_dim * 0.11
                if abs(dx) < half_w:
                    ar, ag, ab = amber_grad(0.2 + 0.6 * (dx / half_w + 1) * 0.5, 0.35)
                    cr = lerp(cr, ar, 0.72)
                    cg = lerp(cg, ag, 0.72)
                    cb = lerp(cb, ab, 0.72)

            idx = row_off + x * 4
            buf[idx] = max(0, min(255, int(cr + 0.5)))
            buf[idx + 1] = max(0, min(255, int(cg + 0.5)))
            buf[idx + 2] = max(0, min(255, int(cb + 0.5)))
            buf[idx + 3] = 255

    return buf


def write_android_res(res_dir: str) -> None:
    densities = {
        "mdpi": (48, 108),
        "hdpi": (72, 162),
        "xhdpi": (96, 216),
        "xxhdpi": (144, 324),
        "xxxhdpi": (192, 432),
    }
    for name, (icon_px, fg_px) in densities.items():
        mip_dir = os.path.join(res_dir, f"mipmap-{name}")
        save_png(os.path.join(mip_dir, "ic_launcher.png"), icon_px, icon_px, render_icon(icon_px, "square"))
        save_png(os.path.join(mip_dir, "ic_launcher_round.png"), icon_px, icon_px, render_icon(icon_px, "round"))
        save_png(
            os.path.join(mip_dir, "ic_launcher_foreground.png"),
            fg_px,
            fg_px,
            render_icon(fg_px, "foreground"),
        )
        print(f"wrote mipmap-{name} ({icon_px}px / fg {fg_px}px)")

    splashes = {
        "drawable/splash.png": (720, 1280),
        "drawable-port-mdpi/splash.png": (320, 480),
        "drawable-port-hdpi/splash.png": (480, 800),
        "drawable-port-xhdpi/splash.png": (720, 1280),
        "drawable-port-xxhdpi/splash.png": (960, 1600),
        "drawable-port-xxxhdpi/splash.png": (1080, 1920),
        "drawable-land-mdpi/splash.png": (480, 320),
        "drawable-land-hdpi/splash.png": (800, 480),
        "drawable-land-xhdpi/splash.png": (1280, 720),
        "drawable-land-xxhdpi/splash.png": (1600, 960),
        "drawable-land-xxxhdpi/splash.png": (1920, 1080),
    }
    for rel, (w, h) in splashes.items():
        save_png(os.path.join(res_dir, rel), w, h, render_splash(w, h))
        print(f"wrote {rel} ({w}x{h})")

    # Adaptive icon background color & theme colors matching NadaFrame
    values_dir = os.path.join(res_dir, "values")
    os.makedirs(values_dir, exist_ok=True)
    with open(os.path.join(values_dir, "colors.xml"), "w", encoding="utf-8") as f:
        f.write(
            '<?xml version="1.0" encoding="utf-8"?>\n'
            "<resources>\n"
            '    <color name="colorPrimary">#d97706</color>\n'
            '    <color name="colorPrimaryDark">#12110f</color>\n'
            '    <color name="colorAccent">#f59e0b</color>\n'
            '    <color name="ic_launcher_background">#12110f</color>\n'
            '    <color name="splash_background">#12110f</color>\n'
            "</resources>\n"
        )

    # Ensure splash background XML exists so Android 12+ SplashScreen API looks cohesive
    anydpi_dir = os.path.join(res_dir, "mipmap-anydpi-v26")
    os.makedirs(anydpi_dir, exist_ok=True)
    adaptive_xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background"/>\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
        "</adaptive-icon>\n"
    )
    with open(os.path.join(anydpi_dir, "ic_launcher.xml"), "w", encoding="utf-8") as f:
        f.write(adaptive_xml)
    with open(os.path.join(anydpi_dir, "ic_launcher_round.xml"), "w", encoding="utf-8") as f:
        f.write(adaptive_xml)

    with open(os.path.join(values_dir, "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
        f.write(
            '<?xml version="1.0" encoding="utf-8"?>\n'
            "<resources>\n"
            '    <color name="ic_launcher_background">#12110f</color>\n'
            "</resources>\n"
        )
    print("wrote colors.xml, ic_launcher_background.xml, and adaptive icon XMLs")


def main() -> None:
    if len(sys.argv) >= 2 and sys.argv[1] == "--public-splash":
        out = sys.argv[2] if len(sys.argv) >= 3 else "public/splash.png"
        save_png(out, 540, 960, render_splash(540, 960))
        print(f"wrote {out}")
        return
    res_dir = sys.argv[1] if len(sys.argv) >= 2 else "android/app/src/main/res"
    write_android_res(res_dir)


if __name__ == "__main__":
    main()
