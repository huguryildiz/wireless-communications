"""Re-derives every number a worked practice-question solution states.

A worked solution ends with a step that checks its own answer. That step is
where a wrong answer is most likely to survive, because a solution that
miscalculates in the middle usually miscalculates in the check as well and
agrees with itself. Each entry reaches the same number by a route the
solution does not take: a linear-unit Friis product, a root found
numerically, a least-squares solve, a seeded Monte Carlo run, or a numerical
integral over the cell area.

The checks live one module to a file, `drills_m1.py` ... `drills_m6.py`, each
a `CHECKS` list of dicts {name, stated, derive} with either `dp` (the stated
number is rounded to that many decimal places, so it passes when the
re-derived value rounds to it) or `tol` (a relative tolerance). This runner
collects the files that exist, so the gate stays one command.

Run from verify/:  ../.venv/bin/python verify_drills.py
"""

import importlib
import importlib.util
import math
import re
import sys
from pathlib import Path

from scipy.stats import norm

MODULES = [f"drills_m{n}" for n in range(1, 7)]
DEFAULT_TOL = 5e-3


def judge(c, got, default_tol):
    """Pass when the re-derived value agrees with the stated one to the
    precision it is printed with, or within the relative tolerance."""
    stated = c["stated"]
    if "abs" in c:                                     # an absolute bound, for a stated zero
        err = abs(got - stated)
        return err <= c["abs"], f"absolute difference {err:.2e} (limit {c['abs']:.2e})"
    if "dp" in c:
        err = abs(got - stated)
        lim = 0.5 * 10 ** (-c["dp"]) + 1e-9            # half a unit in the last printed place
        return err <= lim, f"absolute difference {err:.2e} (limit {lim:.2e})"
    tol = c.get("tol", default_tol)
    rel = abs(got - stated) / max(abs(stated), 1e-300)
    return rel <= tol, f"relative difference {rel:.2e}"


# ── the printed solutions themselves ──────────────────────────────────────
# A check list typed by hand can drift from the page it checks: a number can
# change on the page and its check still pass. So the runner also reads the
# drill source and requires two things of every question's solution text.
#   1. Every decimal number printed in the solution (sol and err) is either
#      given in the statement, or matches, to its printed precision, the
#      stated value of a check named after that question.
#   2. Every printed Gaussian tail "Q(x)=v", inverse "Q^{-1}(p)=z" and power
#      "10^{x}=v" is true to the precision v is printed with.

SRC = Path(__file__).resolve().parent.parent / "build" / "src"
# a number with its sign; a decimal exponent (10^{1.294}) is a computed value too
NUM = re.compile(r"(?<![\w.])(-?)(?<!\^\{)(\d+\.\d+|\d+)(?![\w.])|(?<=\^\{)(-?\d+\.\d+)(?=\})")
# numbers a solution may print without a check: the -174 dBm/Hz floor, log10 e,
# and the published constants of the Hata model
FREE = {174.0, 0.4343, 69.55, 26.16, 13.82, 44.9, 6.55}
# a mantissa times a power of ten, as the source spells it: 3.43\\times10^{-5}
SCI = re.compile(r"(?<![\w.])(-?\d+(?:\.\d+)?)\s*\\\\times\s*10\^\{(-?\d+)\}")


def questions(n):
    """(id, statement text, solution text) for each question of module n."""
    files = sorted(SRC.glob(f"9?_drill_m{n}.js"))
    if not files:
        return []
    src = files[0].read_text()
    out = []
    for m in re.finditer(r"\{ id:'(D\d+-\d+)'(.*?)(?=\n\{ id:'D|\n\]\);)", src, re.S):
        body = m.group(2)
        def field(name):
            f = re.search(name + r":(.*?)(?=,\n  [a-zA-Z]+:|\s*\}\s*,?\s*$)", body, re.S)
            return f.group(1) if f else ""
        out.append((m.group(1), field("stem") + field("parts") + field("figure"), field("sol") + field("err")))
    return out


def tokens(text):
    """Every printed number in a text, with its sign."""
    # a TeX command name ends where a number starts (\\le8476), so blank the names first
    text = re.sub(r"\\\\+[A-Za-z]+", " ", text)
    return [(m[0] + m[1]) if m[1] else m[2] for m in NUM.findall(text)]


def decimals(tok):
    """How many decimal places a printed number carries."""
    return len(tok.split(".")[1]) if "." in tok else 0


def printed_checks(n, mod):
    """Failures of the two text requirements for module n."""
    fails = []
    for qid, given, sol in questions(n):
        stated = [c["stated"] for c in mod.CHECKS if c["name"].startswith(qid + " ")]
        # a given number may be printed in another unit: a metric prefix step (GHz as Hz, km as m),
        # a per cent as a share, or a dB value over ten as an exponent; other powers of ten would
        # hide a slipped decimal point
        base = [abs(float(t)) for t in tokens(given)]
        base += [10.0 ** int(e) for e in re.findall(r"10\^\{?(-?[0-9]+)\}?", given)]
        base += [float(m) * 10.0 ** int(e) for m, e in re.findall(r"([0-9.]+)\\\\?times\s*10\^\{?(-?[0-9]+)\}?", given)]
        # a small integer is often a label ("link 2"), so it takes only the dB and per-cent steps
        given_nums = {round(b * 10 ** k, 9) for b in base
                      for k in ((0, -1, -2) if b.is_integer() and b < 10 else (0, -1, 2, -2, 3, -3, 6, -6, 9, -9))}
        # a number in scientific form is one printed value: its mantissa and its exponent are
        # checked together, so a slipped exponent cannot hide behind a correct mantissa
        # a stated or given value may sit in another unit (ms, us, MHz), one metric step away
        steps = (0, 3, -3, 6, -6, 9, -9)
        for mant, exp in SCI.findall(sol):
            v, e, k = float(mant), int(exp), decimals(mant)
            if v * 10 ** e == 3e8:                    # the speed of light
                continue
            if any(math.isclose(abs(v) * 10 ** e, b * 10 ** j, rel_tol=1e-9) for b in base for j in steps):
                continue
            # a stated value is in the same unit as the printed one, so its exponent must agree
            if any(x and abs(round(x / 10 ** e, k) - v) < 1e-9 for x in stated):
                continue
            fails.append(f"{qid}: prints {mant}x10^{exp} with no check that states it")
        # a thin space groups digits (20\\,600); join it before reading the numbers
        sol = re.sub(r"(\d)\\\\,(\d)", r"\1\2", sol)
        for tok in set(tokens(SCI.sub(" ", sol))):
            v = float(tok)
            # small integers and multiples of five are coefficients (20 log, 35 dB a decade)
            if round(abs(v), 9) in given_nums or abs(v) in FREE or ("." not in tok and abs(v) <= 50):
                continue
            k = decimals(tok)
            # a stated share may be printed as a per cent, and a mantissa without its power of ten
            cands = [y for x in stated for y in (x, 100 * x)]
            cands += [x / 10 ** math.floor(math.log10(abs(x))) for x in stated if x]
            if any(abs(round(x, k) - v) < 1e-9 for x in cands):
                continue
            # a printed minus can be the operator of a difference; then only the size must match,
            # but a positive number may never stand for a stated negative one or the reverse
            if v < 0 and any(abs(round(x, k) + v) < 1e-9 for x in cands):
                continue
            fails.append(f"{qid}: prints {tok} with no check that states it")
        for x, val in re.findall(r"(?<![-\w])Q\((-?[0-9.]+)\)=([0-9.]+)(?![0-9.+\-])", sol):
            if abs(round(norm.sf(float(x)), decimals(val)) - float(val)) > 1e-9:
                fails.append(f"{qid}: prints Q({x})={val}, but Q({x})={norm.sf(float(x)):.5g}")
        for p, val in re.findall(r"Q\^\{-1\}\(([0-9.]+)\)=([0-9.]+)", sol):
            if abs(round(norm.isf(float(p)), decimals(val)) - float(val)) > 1e-9:
                fails.append(f"{qid}: prints Q^-1({p})={val}, but it is {norm.isf(float(p)):.5g}")
        for x, val in re.findall(r"(?<!times)10\^\{([0-9.]+)\}=([0-9.]+)(?![0-9.]*\\\\times)", sol):
            if abs(round(10 ** float(x), decimals(val)) - float(val)) > 1e-9:
                fails.append(f"{qid}: prints 10^{{{x}}}={val}, but it is {10 ** float(x):.5g}")
    return fails


def main() -> int:
    passed = failed = 0
    for name in MODULES:
        if importlib.util.find_spec(name) is None:    # a module not written yet has no checks
            continue
        mod = importlib.import_module(name)
        tol = getattr(mod, "DEFAULT_TOL", DEFAULT_TOL)
        for c in mod.CHECKS:
            try:
                got = float(c["derive"]())
            except Exception as exc:                  # a check that cannot run has failed
                print(f"FAIL  {c['name']}: re-derivation raised {type(exc).__name__}: {exc}")
                failed += 1
                continue
            ok, how = judge(c, got, tol)
            print(f"{'PASS' if ok else 'FAIL'}  {c['name']}: solution states {c['stated']:.6g}, "
                  f"re-derived {got:.6g}, {how}")
            passed += ok
            failed += not ok
        n = int(name.rsplit("m", 1)[1])
        for f in printed_checks(n, mod):
            print("FAIL  " + f)
            failed += 1
        passed += 1                                    # the text checks of this module ran
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
