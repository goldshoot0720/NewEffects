#!/usr/bin/env python3
"""Validate deployed artwork and the shared outlines of adjacent cutouts (Pillow)."""
from collections import defaultdict
from hashlib import sha256
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CAST = Path('assets/ref/cast')
RASTER = {'.png', '.webp', '.jpg', '.jpeg', '.gif', '.avif'}
tracked = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
sizes = {}
for name in tracked:
    file = ROOT / name
    if file.suffix.lower() in RASTER:
        with Image.open(file) as image:
            image.load()
            if image.mode == 'RGBA':
                assert image.getchannel('A').getbbox(), f'Invisible image: {name}'
            sizes[name] = image.size
    elif file.suffix == '.svg':
        assert ET.parse(file).getroot().tag == '{http://www.w3.org/2000/svg}svg', name

# Match the repository spelling too, since a case-insensitive checkout can hide a bad URL.
for page in ('pv.js', 'v2.html', 'characters.html', 'archive.css'):
    source = (ROOT / page).read_text()
    for url in re.findall(r"""['"](assets/[^'"\n]+\.(?:png|webp|jpg))['"]""", source):
        assert url in sizes, f'{page}: missing {url}'

cast = json.loads((ROOT / CAST / 'cast.json').read_text())
for members in cast.values():
    for member in members:
        name = (CAST / member['file']).as_posix()
        assert sizes.get(name) == (member['w'], member['h']), f'Incorrect cutout dimensions: {name}'

# Gallery artwork can be rearranged across sheets. Check every pair of
# intersecting crop rectangles in source space, including hands and footwear.
sheets = defaultdict(list)
portraits, hashes = set(), set()
for group, members in cast.items():
    if group == 'mirai':  # Retired composite, never listed as an individual.
        continue
    for member in members:
        file = ROOT / CAST / member['file']
        sheet = member['sheet']
        assert sheet.startswith('live/'), f'Unexpected artwork source: {file}'
        assert member['portrait'] not in portraits, f'Repeated portrait: {file}'
        portraits.add(member['portrait'])
        digest = sha256(file.read_bytes()).digest()
        assert digest not in hashes, f'Duplicate figure: {file}'
        hashes.add(digest)
        with Image.open(file) as image:
            assert image.mode == 'RGBA', f'Missing alpha: {file}'
            alpha = image.getchannel('A')
            l, t, r, b = alpha.getbbox()
            assert min(l, t, image.width - r, image.height - b) >= 4, f'Insufficient padding: {file}'
            assert 0 <= member['headX'] < image.width and 0 <= member['headY'] < image.height, file
        sx, sy = member['source']
        for x, y, other, filename in sheets[sheet]:
            left, top = max(x, sx), max(y, sy)
            right = min(x + other.width, sx + alpha.width)
            bottom = min(y + other.height, sy + alpha.height)
            if left >= right or top >= bottom:
                continue
            a = alpha.crop((left - sx, top - sy, right - sx, bottom - sy))
            b = other.crop((left - x, top - y, right - x, bottom - y))
            assert all(not (i and j) for i, j in zip(a.tobytes(), b.tobytes())), (file, filename)
        sheets[sheet].append((sx, sy, alpha, file.name))

assert len(portraits) >= 437 and portraits == set(range(len(portraits))), 'Incomplete cast or portrait indices'
atlas_width, atlas_height = sizes[str(CAST / 'portraits.webp')]
assert atlas_width == 16 * 96 and atlas_height % 96 == 0 and atlas_height // 96 * 16 >= len(portraits)
print(f'Checked {len(sizes)} raster images and {len(portraits)} cutouts from {len(sheets)} sheets.')
