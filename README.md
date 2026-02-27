# MathCheck

A math practice tool for kids. Practice breaking down multiplication problems
into progressively simpler expressions, verifying each step along the way.

![Screenshot](Screenshot.png)

For example, to solve `14 * 18`:

```
14 * 18
14 * (20 - 2)
14 * 20 - 14 * 2
(10 + 4) * 20 - 14 * 2
10 * 20 + 4 * 20 - 14 * 2
200 + 80 - 28
280 - 28
252
```

Each step is checked against the previous one — as long as the value is
unchanged, the step is accepted. Once the expression is reduced to a plain
number, the problem is marked done.

The app generates 12 multiplication problems of increasing difficulty
(answers ranging from ~100 to ~1200). Pick one from the sidebar, and the
expression is copied to an editable line. Edit part of it, hit Check (or
Enter), and if the result matches, you get a new line to keep going.

Uses [math.js](https://mathjs.org/) (loaded from CDN) for expression
parsing and evaluation. Unnecessary parentheses are stripped when copying
an expression to the next line.

Also running at [wiccatech.com/mathcheck](https://wiccatech.com/mathcheck/).
