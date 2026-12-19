"""Re-derives every number a teaching scene states.

A scene that states a number is making a claim, and a claim nobody re-derives
is a claim nobody has checked. Each entry names the scene, records the number
as the scene prints it, and computes the same quantity independently:
symbolically with SymPy where the result has a closed form, numerically where
it does not.

A check may not restate the scene's own arithmetic. It reaches the number by a
different route: from the definition, from a different identity, or by
simulation.

The checks live one module to a file, `scenes_m0.py` ... `scenes_m6.py`, each
a `CHECKS` list of dicts {name, stated, derive, tol}. This runner collects the
files that exist, so the gate stays one command. Adding a check is adding a
dict to the module's CHECKS. The runner does not change.
"""

import importlib
import importlib.util
import sys

MODULES = [f"scenes_m{n}" for n in range(0, 7)]
DEFAULT_TOL = 5e-3


def main() -> int:
    passed = failed = 0
    for name in MODULES:
        if importlib.util.find_spec(name) is None:    # a module not written yet has no checks
            continue
        mod = importlib.import_module(name)
        for c in mod.CHECKS:
            stated = c["stated"]
            tol = c.get("tol", getattr(mod, "DEFAULT_TOL", DEFAULT_TOL))
            try:
                got = float(c["derive"]())
            except Exception as exc:                  # a check that cannot run has failed
                print(f"FAIL  {c['name']}: re-derivation raised {type(exc).__name__}: {exc}")
                failed += 1
                continue
            scale = max(abs(stated), 1e-300)
            rel = abs(got - stated) / scale
            ok = rel <= tol
            print(f"{'PASS' if ok else 'FAIL'}  {c['name']}: scene states {stated:.6g}, "
                  f"re-derived {got:.6g}, relative difference {rel:.2e}")
            if ok:
                passed += 1
            else:
                failed += 1
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
