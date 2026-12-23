from __future__ import annotations

import argparse
from datetime import datetime
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps, ImageFont

STRIP_WIDTH = 600
FRAME_HEIGHT = 420
BORDER = 28
GAP = 18
FOOTER_HEIGHT = 105


def make_variations(source: Image.Image) -> list[Image.Image]:
    """Создаёт три варианта фотографии с разным визуальным настроением."""
    source = ImageOps.exif_transpose(source).convert("RGB")
    variants = []

    # 1. Чёрно-белый кадр с мягким контрастом.
    bw = ImageOps.grayscale(source)
    bw = ImageEnhance.Contrast(bw).enhance(1.12)
    variants.append(bw.convert("RGB"))

    # 2. Тёплый кадр: немного больше насыщенности и яркости.
    warm = ImageEnhance.Color(source).enhance(1.22)
    warm = ImageEnhance.Brightness(warm).enhance(1.04)
    variants.append(warm)

    # 3. Мягкий винтажный кадр с лёгким размытием.
    vintage = ImageEnhance.Color(source).enhance(0.72)
    vintage = ImageEnhance.Contrast(vintage).enhance(0.92)
    vintage = vintage.filter(ImageFilter.GaussianBlur(radius=0.35))
    variants.append(vintage)

    return variants


def crop_to_frame(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Заполняет кадр изображением, сохраняя пропорции и обрезая лишнее."""
    return ImageOps.fit(image, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))


def create_strip(
    input_path: str | Path,
    output_path: str | Path,
    caption: str = "МОЯ ФОТОБУДКА",
    add_date: bool = True,
) -> Path:
    """Создаёт вертикальную фотоленту из трёх обработанных вариантов одного фото."""
    input_path = Path(input_path)
    output_path = Path(output_path)

    if not input_path.exists():
        raise FileNotFoundError(f"Исходное изображение не найдено: {input_path}")

    with Image.open(input_path) as opened:
        source = ImageOps.exif_transpose(opened).convert("RGB")

    variants = make_variations(source)
    canvas_width = STRIP_WIDTH
    canvas_height = BORDER * 2 + FRAME_HEIGHT * 3 + GAP * 2 + FOOTER_HEIGHT

    strip = Image.new("RGB", (canvas_width, canvas_height), "#f5f0e6")
    draw = ImageDraw.Draw(strip)
    font_path = Path(__file__).parent / "assets" / "DejaVuSans.ttf"
    caption_font = ImageFont.truetype(str(font_path), 24)
    date_font = ImageFont.truetype(str(font_path), 17)

    y = BORDER
    for index, variant in enumerate(variants, start=1):
        frame = crop_to_frame(variant, (STRIP_WIDTH - BORDER * 2, FRAME_HEIGHT))
        strip.paste(frame, (BORDER, y))
        # Тонкая рамка помогает визуально отделить кадры.
        draw.rectangle(
            (BORDER - 1, y - 1, STRIP_WIDTH - BORDER, y + FRAME_HEIGHT),
            outline="#d4cbbb",
            width=2,
        )
        y += FRAME_HEIGHT + GAP

    footer_y = canvas_height - FOOTER_HEIGHT
    draw.text((BORDER, footer_y + 15), caption[:42], fill="#28231e", font=caption_font)
    if add_date:
        date_text = datetime.now().strftime("%d.%m.%Y")
        draw.text((BORDER, footer_y + 52), f"СОЗДАНО: {date_text}", fill="#6f665b", font=date_font)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    strip.save(output_path, quality=95)
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Создание винтажной фотоленты из одного изображения."
    )
    parser.add_argument("image", help="Путь к исходной фотографии")
    parser.add_argument("-o", "--output", default="output/photostrip.jpg",
                        help="Куда сохранить фотоленту")
    parser.add_argument("--caption", default="МОЯ ФОТОБУДКА",
                        help="Подпись внизу фотоленты")
    parser.add_argument("--no-date", action="store_true",
                        help="Не добавлять дату (режим исходной версии)")
    args = parser.parse_args()

    result = create_strip(
        args.image,
        args.output,
        caption=args.caption,
        add_date=not args.no_date,
    )
    print(f"Готово! Фотолента сохранена: {result.resolve()}")


if __name__ == "__main__":
    main()
