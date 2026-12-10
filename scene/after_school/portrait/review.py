"""Verify the encoded portrait cut and extract equal-scale comparisons."""

import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dusk"))
from check import check_timing, check_tracks, frame


def main(folder, base, source):
    movie = folder / "portrait.mp4"
    check_timing(movie, source)
    check_tracks(folder)
    still = frame(movie, 117, 2560)
    region = (890, 440, 1770, 1160)
    crop = still.crop(region)
    crop.save(folder / "closeup.jpg", quality=96)
    old = frame(base / "dusk/dusk.mp4", 117, 2560).crop(region)
    heading = 49
    board = Image.new("RGB", (crop.width * 2, crop.height + heading), "#292730")
    font = ImageFont.truetype("msyh.ttc", 25)
    draw = ImageDraw.Draw(board)
    for j, (label, shot) in enumerate([("上一版", old), ("高清参考精修", crop)]):
        left = j * crop.width
        draw.text((left + 18, 6), label, font=font, fill="#f2eae1")
        board.paste(shot, (left, heading))
    board.save(folder / "comparison.jpg", quality=95)
    # The two green irises are disjoint, with fixed facial landmarks. A blink
    # reduces their total visible area and the next pose restores the colours.
    areas = []
    for idx in (77, 81, 86):
        rgb = np.asarray(frame(movie, idx, 2560).crop((1040, 558, 1290, 730)), dtype=np.int16)
        r, g, b = rgb.transpose(2, 0, 1)
        green = (g - r > 17) & (g - b > 9) & (g > 65) & (r < 170)
        areas.append(int(green.sum()))
    assert areas[1] < min(areas[0], areas[2]) * 0.86, areas
    # In this flash frame the original filmed hands change from pink to cyan.
    # Sample either side of each wrist on the decoded, graded output.
    flash = np.asarray(frame(movie, 371, 2560), dtype=np.int16)
    for row in (1005, 1080):
        hand = np.median(flash[row - 2 : row + 3, 1035:1040], axis=(0, 1))
        arm = np.median(flash[row - 2 : row + 3, 1056:1061], axis=(0, 1))
        assert np.max(np.abs(hand - arm)) < 12, (row, hand, arm)
    print(
        f"401 decoded frames, 30 fps, matching AAC, track substitution, wrist colour and blink verified {areas}."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("source", type=Path, help="Original reference film for the audio check.")
    parser.add_argument(
        "--base", type=Path, default=Path(__file__).resolve().parents[3] / "output/after_school"
    )
    args = parser.parse_args()
    main(args.folder, args.base, args.source)
