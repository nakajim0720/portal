import base64
from io import BytesIO
from pathlib import Path
from PIL import Image


def flatten_to_opaque(img: Image.Image, bg_color: tuple[int, int, int] = (255, 255, 255)) -> Image.Image:
    """透過ピクセルを指定した単色背景に合成し、不透明なRGB画像にする"""
    rgba = img.convert("RGBA")
    background = Image.new("RGBA", rgba.size, (*bg_color, 255))
    return Image.alpha_composite(background, rgba).convert("RGB")


def generate_icons(
    input_path: str = "./public/icon.png",
    output_dir: str = "./public",
    bg_color: tuple[int, int, int] = (255, 255, 255),
) -> None:
    src_file = Path(input_path)
    if not src_file.exists():
        raise FileNotFoundError(f"入力画像が見つかりません: {src_file.resolve()}")

    out_dir = Path(output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(src_file) as raw_img:
        opaque_base = flatten_to_opaque(raw_img, bg_color=bg_color)

        # 1. apple-touch-icon.png (180x180, 不透明)
        apple_icon = opaque_base.resize((180, 180), Image.Resampling.LANCZOS)
        apple_icon.save(out_dir / "apple-touch-icon.png", format="PNG", optimize=True)

        # 2. pwa-192x192.png (192x192)
        pwa_192 = opaque_base.resize((192, 192), Image.Resampling.LANCZOS)
        pwa_192.save(out_dir / "pwa-192x192.png", format="PNG", optimize=True)

        # 3. pwa-512x512.png (512x512)
        pwa_512 = opaque_base.resize((512, 512), Image.Resampling.LANCZOS)
        pwa_512.save(out_dir / "pwa-512x512.png", format="PNG", optimize=True)

        # 4. favicon.ico (16x16, 32x32 を同梱)
        ico_32 = opaque_base.resize((32, 32), Image.Resampling.LANCZOS)
        ico_32.save(
            out_dir / "favicon.ico",
            format="ICO",
            sizes=[(16, 16), (32, 32)],
        )

        # 5. favicon.svg (64x64 または 128x128 のPNGをBase64で埋め込み)
        svg_source = opaque_base.resize((128, 128), Image.Resampling.LANCZOS)
        buf = BytesIO()
        svg_source.save(buf, format="PNG", optimize=True)
        b64_png = base64.b64encode(buf.getvalue()).decode("ascii")

        svg_content = f"""<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <image width="128" height="128" href="data:image/png;base64,{b64_png}" />
</svg>
"""
        (out_dir / "favicon.svg").write_text(svg_content, encoding="utf-8")

    print(f"完了: {out_dir.resolve()} にアイコンを生成しました。")


if __name__ == "__main__":
    # 「案A」の背景色に合わせて bg_color=(R, G, B) を調整してください
    generate_icons(input_path="./public/icon.png", output_dir="./public", bg_color=(255, 255, 255))
