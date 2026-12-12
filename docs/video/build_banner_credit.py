#!/usr/bin/env python3
"""Create the v2.8.1 credit derivatives without changing user-supplied media.

This typesets exact Unicode credit text; it does not generate scientific imagery.
Requires Pillow, FFmpeg and the installed Noto Japanese / Color Emoji fonts.
Run from the repository root: python docs/video/build_banner_credit.py
"""
from pathlib import Path
from hashlib import sha256
from PIL import Image, ImageDraw, ImageFont
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets/banner"
SOURCE = ASSETS / "museum-web.mp4"
POSTER = ASSETS / "museum-poster.webp"
SOURCE_SHA = "1e9ec0b1af53025e626beb6b0778dba44d9306c80f2811c2cf5312c81e41b339"
TEXT = "🌱まなびたね/manabitane.jp"
JP_FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"


def run(*args):
    subprocess.run([str(arg) for arg in args], check=True)


def credit_layer(width, height, target):
    """Render a fixed 60% alpha credit inside a 3% lower-right safe margin."""
    size = round(height * 32 / 720)
    font = ImageFont.truetype(JP_FONT, size)
    text = TEXT[1:]
    box = font.getbbox(text)
    text_width, text_height = box[2] - box[0], box[3] - box[1]
    emoji_font = ImageFont.truetype(EMOJI_FONT, 109)
    emoji = Image.new("RGBA", (160, 160))
    ImageDraw.Draw(emoji).text((0, 0), TEXT[0], font=emoji_font, embedded_color=True)
    emoji = emoji.crop(emoji.getbbox())
    emoji.thumbnail((size, size), Image.Resampling.LANCZOS)
    emoji.putalpha(emoji.getchannel("A").point(lambda a: round(a * 0.6)))
    gap = max(2, round(size * 0.12))
    credit_width = emoji.width + gap + text_width
    credit_height = max(emoji.height, text_height)
    # Stroke remains inside the intended safe area.
    margin_x, margin_y = round(width * 0.03), round(height * 0.03)
    stroke = max(1, round(size / 20))
    x, y = width - margin_x - credit_width - stroke, height - margin_y - credit_height - stroke
    layer = Image.new("RGBA", (width, height))
    layer.alpha_composite(emoji, (x, y + (credit_height - emoji.height) // 2))
    ImageDraw.Draw(layer).text(
        (x + emoji.width + gap - box[0], y + (credit_height - text_height) // 2 - box[1]),
        text, font=font, fill=(255, 255, 255, 153),
        stroke_width=stroke, stroke_fill=(0, 0, 0, 102),
    )
    layer.save(target)
    return {"text": TEXT, "fontSizePx": size, "fillOpacity": 0.6,
            "safeMarginPercent": 3, "boundsPx": list(layer.getbbox())}


def main():
    if sha256(SOURCE.read_bytes()).hexdigest() != SOURCE_SHA:
        raise SystemExit("Source video changed; review it before generating derivatives.")
    outputs = []
    with tempfile.TemporaryDirectory(prefix="s58-credit-") as temporary:
        work = Path(temporary)
        overlay = work / "credit-720.png"
        placement = credit_layer(1280, 720, overlay)
        graph = "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
        common = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", SOURCE,
                  "-i", overlay, "-filter_complex", graph, "-map", "[v]", "-an"]
        mp4 = work / "museum-web-credit-v281.mp4"
        run(*common, "-c:v", "libx264", "-crf", "21", "-preset", "medium",
            "-maxrate", "1800k", "-bufsize", "3600k", "-movflags", "+faststart",
            "-fps_mode", "passthrough", mp4)
        webm = work / "museum-web-credit-v281.webm"
        run(*common, "-c:v", "libvpx-vp9", "-b:v", "1200k", "-crf", "36",
            "-maxrate", "1500k", "-bufsize", "2400k", "-row-mt", "1",
            "-deadline", "good", "-cpu-used", "4", "-fps_mode", "passthrough", webm)
        with Image.open(POSTER) as image:
            width, height = image.size
        poster_overlay = work / "credit-poster.png"
        poster_placement = credit_layer(width, height, poster_overlay)
        poster = work / "museum-poster-credit-v281.webp"
        run("ffmpeg", "-hide_banner", "-loglevel", "error", "-i", POSTER,
            "-i", poster_overlay, "-filter_complex", "[0:v][1:v]overlay=0:0:format=auto[v]",
            "-map", "[v]", "-frames:v", "1", "-c:v", "libwebp", "-quality", "90", poster)
        for source in (mp4, webm, poster):
            destination = ASSETS / source.name
            data = source.read_bytes()
            # Work may be on a different filesystem, so replace a sibling temporary file.
            stage = destination.with_suffix(destination.suffix + ".tmp")
            stage.write_bytes(data)
            stage.replace(destination)
            outputs.append({"path": str(destination.relative_to(ROOT)), "bytes": len(data),
                            "sha256": sha256(data).hexdigest()})
        print(json.dumps({"credit": placement, "posterCredit": poster_placement,
                          "outputs": outputs}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
