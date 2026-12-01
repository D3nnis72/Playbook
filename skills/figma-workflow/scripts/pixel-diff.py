#!/usr/bin/env python3
"""Compare two PNG screenshots pixel by pixel, without third party packages.

Usage: python3 -I pixel-diff.py BEFORE.png AFTER.png [--tolerance N]

Both images are converted to BMP with macOS `sips`, then compared. Prints one JSON line with the
share of differing pixels, the largest channel difference and the bounding box of the difference.
Exit code 0 when the images are identical within the tolerance, 1 when they differ, 2 on errors.
A refactor that must not change the design (frames to components) passes at tolerance 0 or 2.
"""
import json
import struct
import subprocess
import sys
import tempfile
from pathlib import Path


def to_bmp(png: Path, out: Path) -> None:
    subprocess.run(["sips", "-s", "format", "bmp", str(png), "--out", str(out)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def read_bmp(path: Path):
    data = path.read_bytes()
    offset = struct.unpack_from("<I", data, 10)[0]
    width, height = struct.unpack_from("<ii", data, 18)
    bpp = struct.unpack_from("<H", data, 28)[0]
    if bpp not in (24, 32):
        raise ValueError(f"unsupported BMP depth {bpp}")
    bottom_up = height > 0
    height = abs(height)
    step = bpp // 8
    stride = (width * step + 3) // 4 * 4
    return data, offset, width, height, step, stride, bottom_up


def main() -> int:
    args = sys.argv[1:]
    tolerance = 0
    if "--tolerance" in args:
        index = args.index("--tolerance")
        tolerance = int(args[index + 1])
        del args[index:index + 2]
    if len(args) != 2:
        print(__doc__)
        return 2
    with tempfile.TemporaryDirectory() as tmp:
        bmps = []
        for number, source in enumerate(args):
            target = Path(tmp) / f"{number}.bmp"
            to_bmp(Path(source), target)
            bmps.append(read_bmp(target))
    (a, ao, aw, ah, astep, astride, aup), (b, bo, bw, bh, bstep, bstride, bup) = bmps
    if (aw, ah) != (bw, bh):
        print(json.dumps({"identical": False, "reason": "size", "before": [aw, ah], "after": [bw, bh]}))
        return 1
    differing = 0
    largest = 0
    min_x, min_y, max_x, max_y = aw, ah, -1, -1
    for y in range(ah):
        row_a = ao + (ah - 1 - y if aup else y) * astride
        row_b = bo + (bh - 1 - y if bup else y) * bstride
        # fast path: identical rows
        if a[row_a:row_a + aw * astep] == b[row_b:row_b + bw * bstep] and astep == bstep:
            continue
        for x in range(aw):
            pa = row_a + x * astep
            pb = row_b + x * bstep
            delta = max(abs(a[pa] - b[pb]), abs(a[pa + 1] - b[pb + 1]), abs(a[pa + 2] - b[pb + 2]))
            if delta > tolerance:
                differing += 1
                largest = max(largest, delta)
                min_x, max_x = min(min_x, x), max(max_x, x)
                min_y, max_y = min(min_y, y), max(max_y, y)
    total = aw * ah
    result = {"identical": differing == 0, "differingPixels": differing, "share": round(differing / total, 6), "largestChannelDelta": largest, "size": [aw, ah]}
    if differing:
        result["box"] = [min_x, min_y, max_x, max_y]
    print(json.dumps(result))
    return 0 if differing == 0 else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:  # keep the output machine readable
        print(json.dumps({"error": str(error)}))
        sys.exit(2)
