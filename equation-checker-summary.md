# Equation Equivalence Checker — Conversation Summary

## Goal

Build a tool to help a 7-year-old practice algebraic manipulation. The user enters an equation, then rewrites it step by step, and the system verifies that each rewrite is mathematically equivalent to the previous one.

## Core Mechanic

Use SymPy's `solve()` to compare solution sets. Two equations are considered equivalent if they have the same solution set.

```python
from sympy import *
x = symbols('x')

original = Eq(2*x + 4, 10)
rewrite  = Eq(2*x, 6)

solve(original) == solve(rewrite)  # True
```

**Important caveat**: this checks same solution set, not logical equivalence in the strictest sense. For elementary algebra this is fine. It would not catch cases like `x=2` vs `x²=4` (the latter has an extra solution), but that won't come up at this level.

## Multi-Step Version (Jupyter)

```python
from sympy import *
x = symbols('x')

steps = [
    Eq(2*x + 4, 10),
    Eq(2*x, 6),
    Eq(x, 3),
]

solutions = [solve(eq) for eq in steps]
for i, (a, b) in enumerate(zip(solutions, solutions[1:])):
    if a == b:
        print(f"Step {i+1} → {i+2}: ✓")
    else:
        print(f"Step {i+1} → {i+2}: ✗  {steps[i]} and {steps[i+1]} are not equivalent")
```

## Jupyter REPL-style Version

Using a `step()` function that appends to a shared list, each Jupyter cell calls `step(...)` once. State persists across cells in the same kernel session.

```python
# Run once to set up
from sympy import *
x = symbols('x')
steps = []

def step(eq):
    steps.append(eq)
    if len(steps) == 1:
        print(f"Step 1: {eq}")
        return
    a, b = solve(steps[-2]), solve(steps[-1])
    if a == b:
        print(f"Step {len(steps)}: ✓  {eq}")
    else:
        print(f"Step {len(steps)}: ✗  {eq}  (expected solution {a}, got {b})")
```

Then each subsequent cell is just:
```python
step(Eq(2*x + 4, 10))
```
```python
step(Eq(2*x, 6))
```

## Final Direction: Webapp

The user decided a webapp was the right interface — enter successive equations, each checked against the previous one. 

Planned implementation:
- **Backend**: Flask + SymPy (Python) for equivalence checking
- **Frontend**: Web UI for entering equation steps with pass/fail indicators
- Input format: full equations (e.g. `2*x + 4 = 10`)
- Check each step against the previous step
- Single variable `x` to start

This work was moved to **Claude Code** since it requires building and running a local server.
