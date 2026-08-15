#!/usr/bin/env python3
"""
Structural lint for the Windows batch files.

cmd.exe cannot be run here, so this catches the failures that would otherwise
only show up on the user's machine: a `goto` to a label that does not exist,
an unbalanced `(` block, stray quotes, non-ASCII bytes (which cmd mangles), and
LF line endings (which make cmd misparse labels).

Usage: python3 tools/lint_bat.py [dir]
"""

import glob
import os
import re
import sys


def lint(path):
    problems = []
    raw = open(path, "rb").read()

    if b"\r\n" not in raw:
        problems.append("no CRLF line endings — cmd.exe misparses labels")
    if re.search(rb"(?<!\r)\n", raw):
        problems.append("contains bare LF line endings")
    if not raw.endswith(b"\r\n"):
        problems.append("last line has no trailing newline (cmd may skip it)")

    try:
        text = raw.decode("ascii")
    except UnicodeDecodeError as exc:
        problems.append("non-ASCII byte at offset %d — cmd.exe will garble it" % exc.start)
        text = raw.decode("ascii", "replace")

    lines = text.split("\r\n")

    labels = set()
    for line in lines:
        stripped = line.strip()
        if stripped.startswith(":") and not stripped.startswith("::"):
            labels.add(stripped[1:].split()[0].lower() if len(stripped) > 1 else "")

    for number, line in enumerate(lines, 1):
        for target in re.findall(r"goto\s+:?([A-Za-z_]\w*)", line, re.I):
            if target.lower() not in labels and target.lower() != "eof":
                problems.append("line %d: goto :%s has no matching label" % (number, target))

    depth = 0
    for number, line in enumerate(lines, 1):
        if line.strip().lower().startswith(("rem", "::")):
            continue
        code = line.split("REM ")[0].replace("^(", "").replace("^)", "")
        depth += code.count("(") - code.count(")")
        if depth < 0:
            problems.append("line %d: unbalanced closing parenthesis" % number)
            depth = 0
    if depth:
        problems.append("%d unclosed parenthesis block(s)" % depth)

    for number, line in enumerate(lines, 1):
        if line.count('"') % 2:
            problems.append("line %d: odd number of double quotes" % number)

    return labels, len(lines), problems


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else "installer"
    paths = sorted(glob.glob(os.path.join(root, "*.bat")))
    if not paths:
        print("no .bat files under %s" % root)
        return 1

    failed = False
    for path in paths:
        labels, count, problems = lint(path)
        print("%-46s labels=%-2d lines=%-3d %s"
              % (path, len(labels), count, "OK" if not problems else "PROBLEMS"))
        for problem in problems:
            print("    x %s" % problem)
            failed = True

    print()
    print("FAILED" if failed else "All batch files pass.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
