"""Render the approved Mesa OG card: python3 scripts/render-mesa-og.py (Pillow)."""
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.mesa-test-og-fonts'
CACHE.mkdir(exist_ok=True)
FONTS = {
    'heading': 'https://fonts.gstatic.com/s/cormorantgaramond/v21/co3umX5slCNuHLi8bLeY9MK7whWMhyjypVO7abI26QOD_iE9GnM.ttf',
    'body': 'https://fonts.gstatic.com/s/lato/v25/S6uyw4BMUTPHvxk.ttf',
    'bold': 'https://fonts.gstatic.com/s/lato/v25/S6u9w4BMUTPHh6UVew8.ttf',
}

def font(name, size):
    target = CACHE / (name + '.ttf')
    if not target.exists():
        with urlopen(FONTS[name], timeout=30) as response:
            target.write_bytes(response.read())
    return ImageFont.truetype(BytesIO(target.read_bytes()), size)

image = Image.new('RGB', (1200, 630), '#F9F7F2')
art = Image.open(ROOT / 'public/mesa-de-salomao-mandala.jpeg').convert('RGB')
image.paste(ImageOps.fit(art, (550, 630), method=Image.Resampling.LANCZOS), (650, 0))
draw = ImageDraw.Draw(image)
draw.rectangle((648, 0, 650, 630), fill='#D4AF37')
draw.rectangle((0, 624, 1200, 630), fill='#D4AF37')

for text, xy, face, size, color in [
    ('INSTITUTO ARIANA BORGES', (64, 58), 'bold', 19, '#6A4BB8'),
    ('Mesa de', (60, 151), 'heading', 112, '#2C2C2C'),
    ('Salomão', (60, 265), 'heading', 112, '#2C2C2C'),
    ('21 dias com Ariana Borges', (64, 417), 'bold', 29, '#6A4BB8'),
    ('21/12/2026 a 10/01/2027', (64, 480), 'body', 25, '#2C2C2C'),
    ('arianaborges.com', (64, 565), 'body', 20, '#2C2C2C'),
]:
    face = font(face, size)
    box = draw.textbbox(xy, text, font=face, anchor='lt')
    assert box[0] >= 0 and box[2] <= 620 and box[3] <= 610, (text, box)
    draw.text(xy, text, font=face, fill=color, anchor='lt')
draw.line((64, 108, 132, 108), fill='#D4AF37', width=3)
draw.line((64, 459, 132, 459), fill='#D4AF37', width=2)

output = ROOT / 'public/og-mesa-de-salomao.jpg'
image.save(output, 'JPEG', quality=92, optimize=True, subsampling=0)
with Image.open(output) as result:
    assert result.size == (1200, 630) and result.format == 'JPEG'
assert output.stat().st_size < 500_000
print(f'OG_OK 1200x630 JPEG {output.stat().st_size} bytes: {output}')
