#!/usr/bin/env python3
"""
Subset the variable source fonts down to Latin + Latin Extended-A (everything needed
for Czech: a a c d e e i n o r s t u u y z and friends) and compress to woff2.

Run once, commit the output. Source TTFs come from github.com/google/fonts (OFL).

    python3 scripts/subset-fonts.py <src-dir> <out-dir>
"""
import sys, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont

# latin + latin-ext + the punctuation/symbols an editorial site actually sets
UNICODES = ",".join([
    "U+0000-00FF", "U+0100-017F", "U+0180-024F",
    "U+0259", "U+02BB-02BC", "U+02C6", "U+02DA", "U+02DC",
    "U+0300-030F", "U+0327-0329",
    "U+2000-206F", "U+2070", "U+2074-2079", "U+2080-2089",
    "U+20A0-20BF", "U+2113", "U+2122", "U+2190-2199",
    "U+2212", "U+2215", "U+25A0", "U+25CF", "U+2605",
    "U+FEFF", "U+FFFD",
])

def run(src: pathlib.Path, out: pathlib.Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for ttf in sorted(src.glob("*.ttf")):
        name = ttf.stem.split("[")[0]          # "Archivo[wdth,wght]" -> "Archivo"
        dest = out / f"{name}-subset.woff2"
        args = [
            str(ttf),
            f"--unicodes={UNICODES}",
            "--layout-features=kern,liga,calt,tnum,case,ccmp,locl,mark,mkmk,rlig,frac,ss01,ss02",
            "--no-hinting",
            "--desubroutinize",
            "--drop-tables+=DSIG",
            "--name-IDs=*",
            "--flavor=woff2",
            f"--output-file={dest}",
        ]
        subset.main(args)
        src_kb = ttf.stat().st_size / 1024
        out_kb = dest.stat().st_size / 1024
        axes = TTFont(ttf)["fvar"].axes if "fvar" in TTFont(ttf) else []
        axis_s = ",".join(f"{a.axisTag}[{a.minValue:g}..{a.maxValue:g}]" for a in axes) or "static"
        print(f"{dest.name:<34} {src_kb:7.1f}kB -> {out_kb:6.1f}kB   {axis_s}")

if __name__ == "__main__":
    run(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]))
