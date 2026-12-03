"""Render chosen moments of the build to JPEG files for visual review.

Usage: python scene/fox_spring/shot.py 0 4.2 9 [--eval "js"] [--name tag] [--sheet]
Frames go to output/fox_spring/shots (already ignored by git).
"""
import base64
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parents[2] / "output" / "fox_spring"
shots = out / "shots"
shots.mkdir(parents=True, exist_ok=True)
args = sys.argv[1:]
tag, setup, sheet = "shot", "", False
times = []
while args:
    a = args.pop(0)
    if a == "--eval":
        setup = args.pop(0)
    elif a == "--name":
        tag = args.pop(0)
    elif a == "--sheet":
        sheet = True
    else:
        times.append(float(a))

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge", args=["--enable-gpu"])
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((out / "spring.html").as_uri() + "#capture")
    assert not errors, errors
    page.evaluate("window.shot=document.createElement('canvas'); shot.width=1280;shot.height=720")
    if setup:
        page.evaluate(setup)
    files = []
    for t in times:
        data = base64.b64decode(page.evaluate("""t=>{
          seek(t);const b=shot.getContext('2d')
          b.drawImage(canvas,0,0);b.drawImage(overlay,0,0)
          return shot.toDataURL('image/jpeg',.93).split(',')[1]
        }""", t))
        f = shots / f"{tag}-{t:06.2f}.jpg"
        f.write_bytes(data)
        files.append(f)
    assert not errors, errors
    browser.close()
if sheet and files:
    from PIL import Image
    cols = 3 if len(files) > 4 else 2
    rows = -(-len(files) // cols)
    sheet_img = Image.new("RGB", (640 * cols, 360 * rows))
    for i, f in enumerate(files):
        sheet_img.paste(Image.open(f).resize((640, 360), Image.LANCZOS), (640 * (i % cols), 360 * (i // cols)))
    sheet_img.save(shots / f"{tag}-sheet.jpg", quality=88)
    print(shots / f"{tag}-sheet.jpg")
else:
    print(*files, sep="\n")
