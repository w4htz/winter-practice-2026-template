"""Создаёт демонстрационную фотографию, чтобы проект можно было проверить сразу."""
from pathlib import Path
from PIL import Image, ImageDraw

def main():
    width, height = 900, 650
    image = Image.new("RGB", (width, height), "#d8e6e8")
    draw = ImageDraw.Draw(image)

    # Стилизованный городской пейзаж — тестовый источник для фотобудки.
    draw.rectangle((0, 420, width, height), fill="#a9b9a2")
    draw.rectangle((70, 180, 280, 440), fill="#b68e78")
    draw.rectangle((310, 120, 560, 440), fill="#d3b99a")
    draw.rectangle((590, 210, 830, 440), fill="#9dabb7")
    for x in (100, 160, 220, 350, 420, 490, 640, 710, 780):
        for y in (220, 290, 360):
            draw.rectangle((x, y, x + 28, y + 38), fill="#f3dfaa")
    draw.ellipse((650, 35, 760, 145), fill="#f4d28a")
    draw.text((28, 25), "DEMO PHOTO", fill="#263238")
    Path("assets").mkdir(exist_ok=True)
    image.save("assets/demo_photo.jpg", quality=94)
    print("Создан файл assets/demo_photo.jpg")

if __name__ == "__main__":
    main()
