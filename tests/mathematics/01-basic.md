# 基础算术、分数、根号与上下标

<!-- CASE M001 | expected=ok | tags=basic -->

$a + b = c$

<!-- CASE M002 | expected=ok | tags=basic -->

\(x - y = z\)

<!-- CASE M003 | expected=ok | tags=basic -->

$a \times b = ab$

<!-- CASE M004 | expected=ok | tags=basic -->

$a \div b$

<!-- CASE M005 | expected=ok | tags=frac -->

$\frac{a}{b}$

<!-- CASE M006 | expected=ok | tags=frac,nested -->

$$
\frac{\frac{a}{b} + \frac{c}{d}}{\frac{e}{f}}
$$

<!-- CASE M007 | expected=ok | tags=frac -->

$\frac{1}{2} + \frac{3}{4} = \frac{5}{4}$

<!-- CASE M008 | expected=ok | tags=rad -->

\[
\sqrt{2}
\]

<!-- CASE M009 | expected=ok | tags=rad -->

$\sqrt[n]{x^{2}+1}$

<!-- CASE M010 | expected=ok | tags=rad,nested -->

$$
\sqrt{1 + \sqrt{1 + \sqrt{x}}}
$$

<!-- CASE M011 | expected=ok | tags=sup -->

$x^{2} + y^{2} = z^{2}$

<!-- CASE M012 | expected=ok | tags=sub -->

$a_{1} + a_{2} + \cdots + a_{n}$

<!-- CASE M013 | expected=ok | tags=sub,sup -->

\(x_{i}^{2}\)

<!-- CASE M014 | expected=ok | tags=sub,sup -->

${{A^{2}}_{1}}^{(3)}_{j}$

<!-- CASE M015 | expected=ok | tags=exp -->

$$
e^{i\pi} + 1 = 0
$$

<!-- CASE M016 | expected=ok | tags=exp,frac -->

$2^{\frac{1}{n}}$

<!-- CASE M017 | expected=ok | tags=log -->

\[
\log_{a}(xy) = \log_{a} x + \log_{a} y
\]

<!-- CASE M018 | expected=ok | tags=log,frac -->

$\ln\left(\frac{x+1}{x-1}\right)$

<!-- CASE M019 | expected=ok | tags=trig -->

$\sin^{2}\theta + \cos^{2}\theta = 1$

<!-- CASE M020 | expected=ok | tags=trig -->

$\arctan x = \tan^{-1} x$
