# 错误公式与异常输入反馈

<!-- CASE M156 | expected=error | tags=invalid -->

$$
\frac{a}{
$$

<!-- CASE M157 | expected=error | tags=invalid -->

$x^{2 + y$

<!-- CASE M158 | expected=error | tags=invalid -->

$$
\begin{nonexistentenv} x = 1 \end{nonexistentenv}
$$

<!-- CASE M159 | expected=error | tags=invalid -->

$$
\begin{pmatrix} 1 & 2 \end{bmatrix}
$$

<!-- CASE M160 | expected=error | tags=invalid -->

$x + \thiscommanddoesnotexist{y} = 0$

<!-- CASE M161 | expected=ok | tags=env-columns -->

$$
\begin{aligned} a &= b & c &= d & e &= f & g &= h \end{aligned}
$$

<!-- CASE M162 | expected=skip | tags=empty -->

$$ $$

<!-- CASE M163 | expected=skip | tags=unclosed -->

\[ x + y = 1

<!-- CASE M164 | expected=error | tags=invalid -->

$$
\frac{\frac{\frac{1}{x}}}{
$$

<!-- CASE M165 | expected=ok | tags=security-xss -->

$x <script>alert(1)</script> + 1$

<!-- CASE M166 | expected=ok | tags=security-js-href -->

$\href{javascript:alert(1)}{x}$

<!-- CASE M167 | expected=error | tags=invalid -->

$\frac{a}{b{$
