"""Compare image motion at fixed scale and cadence using forward/backward feature tracks."""
import argparse
from pathlib import Path
import subprocess

import cv2
import numpy as np


def motion(path):
    width, height, rate = 216, 384, 30
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-an", "-vf",
                                   f"fps={rate},scale={width}:{height}", "-pix_fmt", "gray", "-f", "rawvideo", "-"])
    frames = np.frombuffer(raw, np.uint8).reshape(-1, height, width)
    mask = np.zeros((height, width), np.uint8)
    # Omit sky and the central rider. Sample architecture and the banks on both sides.
    mask[height//5:height*4//5, 8:width-8] = 255
    mask[height//2:, width//3:2*width//3] = 0
    rates = []
    lk = dict(winSize=(19,19), maxLevel=3)
    for i in range(0, len(frames)-2, 3):
        a, b = frames[i], frames[i+2]
        p = cv2.goodFeaturesToTrack(a, 150, .012, 7, mask=mask)
        if p is None:
            continue
        q, ok, _ = cv2.calcOpticalFlowPyrLK(a,b,p,None,**lk)
        back, rev, _ = cv2.calcOpticalFlowPyrLK(b,a,q,None,**lk)
        keep = (ok.ravel()>0) & (rev.ravel()>0) & (np.linalg.norm((back-p)[:,0],axis=1)<.85)
        if keep.sum() >= 8:
            delta = np.linalg.norm((q-p)[keep,0],axis=1)
            rates.append(np.percentile(delta,75)*rate/2/width)
    if not rates:
        raise ValueError(f"No consistent tracks in {path}")
    print(f"{path}: median of per-pair P75 = {np.median(rates):.3f} frame widths/s ({len(rates)} pairs)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("movies", nargs="+", type=Path)
    for movie in parser.parse_args().movies:
        motion(movie)
