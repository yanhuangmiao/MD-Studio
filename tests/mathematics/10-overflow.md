# 超宽、超高与复杂矩阵边界

<!-- CASE M146 | expected=ok | tags=overflow-wide -->

$$
P(x) = a_{12}x^{12} + a_{11}x^{11} + a_{10}x^{10} + a_{9}x^{9} + a_{8}x^{8} + a_{7}x^{7} + a_{6}x^{6} + a_{5}x^{5} + a_{4}x^{4} + a_{3}x^{3} + a_{2}x^{2} + a_{1}x + a_{0}
$$

<!-- CASE M147 | expected=ok | tags=overflow-wide -->

\[
E_{\text{total}} = E_{\text{kinetic, translation}} + E_{\text{kinetic, rotation}} + E_{\text{potential, elastic}} + E_{\text{potential, gravitational}} + E_{\text{thermal, internal}} + E_{\text{electromagnetic}}
\]

<!-- CASE M148 | expected=ok | tags=overflow-matrix -->

$$
\begin{pmatrix} a_{11} & a_{12} & a_{13} & a_{14} & a_{15} & a_{16} \\ a_{21} & a_{22} & a_{23} & a_{24} & a_{25} & a_{26} \\ a_{31} & a_{32} & a_{33} & a_{34} & a_{35} & a_{36} \\ a_{41} & a_{42} & a_{43} & a_{44} & a_{45} & a_{46} \\ a_{51} & a_{52} & a_{53} & a_{54} & a_{55} & a_{56} \\ a_{61} & a_{62} & a_{63} & a_{64} & a_{65} & a_{66} \end{pmatrix}
$$

<!-- CASE M149 | expected=ok | tags=overflow-tall -->

$$
\frac{1}{1 + \frac{1}{2 + \frac{1}{3 + \frac{1}{4 + \frac{1}{5 + \frac{1}{x}}}}}}
$$

<!-- CASE M150 | expected=ok | tags=overflow-tall -->

$$
\sqrt{a_1 + \sqrt{a_2 + \sqrt{a_3 + \sqrt{a_4 + \sqrt{a_5 + x}}}}}
$$

<!-- CASE M151 | expected=ok | tags=overflow-array -->

$$
\begin{array}{cccccccccc} c_{1} & c_{2} & c_{3} & c_{4} & c_{5} & c_{6} & c_{7} & c_{8} & c_{9} & c_{10} \\ \hline x_{1} & x_{2} & x_{3} & x_{4} & x_{5} & x_{6} & x_{7} & x_{8} & x_{9} & x_{10} \end{array}
$$

<!-- CASE M152 | expected=ok | tags=overflow-det -->

$$
\det \begin{pmatrix} 1 & 0 & 0 & 0 & 1 \\ 0 & 1 & 0 & 1 & 0 \\ 0 & 0 & 1 & 0 & 0 \\ 0 & 1 & 0 & 1 & 0 \\ 1 & 0 & 0 & 0 & 1 \end{pmatrix} = 0
$$

<!-- CASE M153 | expected=ok | tags=overflow-wide -->

$$
\frac{\partial^{5} F}{\partial x_{1}\,\partial x_{2}\,\partial x_{3}\,\partial x_{4}\,\partial x_{5}} = \frac{\partial^{5} F}{\partial x_{5}\,\partial x_{4}\,\partial x_{3}\,\partial x_{2}\,\partial x_{1}}
$$

<!-- CASE M154 | expected=ok | tags=overflow -->

$$
\left[ \left( \frac{\sum_{i=1}^{\infty} \frac{1}{i^{s}}}{\prod_{p \text{ prime}} \left(1 - p^{-s}\right)^{-1}} \right) \right]
$$

<!-- CASE M155 | expected=ok | tags=overflow-moderate -->

$\mathbf{W} = \begin{pmatrix} 1 & -1 \\ 0 & 1 \end{pmatrix}, \quad \det(\mathbf{W}) = \begin{vmatrix} 1 & -1 \\ 0 & 1 \end{vmatrix} = 1$
