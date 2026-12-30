# 中文公式与中文 LaTeX 混排

<!-- CASE M116 | expected=ok | tags=chinese,text -->

$S_{\text{面积}} = \pi r^{2}$

<!-- CASE M117 | expected=ok | tags=chinese,frac -->

\[
\text{速度} = \frac{\text{路程}}{\text{时间}}
\]

<!-- CASE M118 | expected=ok | tags=chinese -->

其中 $v_{\text{平均}}$ 表示平均速度，$t_{\text{总}}$ 表示总时间。

<!-- CASE M119 | expected=ok | tags=chinese,no-space -->

我们知道$E=mc^{2}$是质能方程，而$\Delta E$表示能量变化。

<!-- CASE M120 | expected=ok | tags=chinese -->

反应 $\mathrm{H}_{2}\mathrm{O}$ 在常温下为液态。

<!-- CASE M121 | expected=ok | tags=chinese -->

$$
\mathbf{A}_{\text{系数矩阵}} \mathbf{x}_{\text{未知量}} = \mathbf{b}_{\text{常数项}}
$$

<!-- CASE M122 | expected=ok | tags=chinese,epsilon -->

$$
\lim_{n \to \infty} a_n = A \iff \text{对任意 } \varepsilon > 0,\text{ 存在 } N,\text{ 使得 } n>N \text{ 时 } |a_n - A| < \varepsilon
$$

<!-- CASE M123 | expected=ok | tags=chinese,econ -->

$\text{边际成本 } MC = \frac{\mathrm{d}C}{\mathrm{d}Q}$

<!-- CASE M124 | expected=ok | tags=chinese -->

\(P(\text{命中目标}) = 1 - (1-p)^{n}\)

<!-- CASE M125 | expected=ok | tags=chinese,set -->

$$
A \cap B = \{ x \mid x \in A \text{ 且 } x \in B \}
$$

<!-- CASE M126 | expected=ok | tags=chinese -->

\[
\text{总和} = \sum_{k=1}^{\text{项数}} a_k
\]

<!-- CASE M127 | expected=ok | tags=chinese,greek -->

$\alpha_{\text{显著性水平}} = 0.05$
