# 多行公式、对齐环境与公式编号

<!-- CASE M098 | expected=ok | tags=aligned -->

$$
\begin{aligned} f(x) &= (x+1)^{2} \\ &= x^{2} + 2x + 1 \end{aligned}
$$

<!-- CASE M099 | expected=ok | tags=align -->

\[
\begin{align} a &= b + c \\ d &= e + f \end{align}
\]

<!-- CASE M100 | expected=ok | tags=align -->

$$
\begin{align*} \int_0^1 x\,\mathrm{d}x &= \left[\frac{x^{2}}{2}\right]_0^1 = \frac{1}{2} \end{align*}
$$

<!-- CASE M101 | expected=ok | tags=equation -->

$$
\begin{equation} E = mc^{2} \end{equation}
$$

<!-- CASE M102 | expected=ok | tags=equation -->

$$
\begin{equation*} \nabla \cdot \mathbf{B} = 0 \end{equation*}
$$

<!-- CASE M103 | expected=ok | tags=gathered -->

$$
\begin{gathered} x + y = 1 \\ x - y = 0 \end{gathered}
$$

<!-- CASE M104 | expected=ok | tags=gather -->

$$
\begin{gather} H = -1 \\ G = 2 \end{gather}
$$

<!-- CASE M105 | expected=ok | tags=split -->

$$
\begin{split} (a+b)^{3} &= a^{3} + 3a^{2}b \\ &\quad + 3ab^{2} + b^{3} \end{split}
$$

<!-- CASE M106 | expected=ok | tags=delim,multiline -->

\[
\frac{-b \pm \sqrt{b^{2} - 4ac}}{2a}
\]

<!-- CASE M107 | expected=ok | tags=delim,multiline -->

$$
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0} \\
\nabla \cdot \mathbf{B} &= 0
\end{aligned}
$$

<!-- CASE M108 | expected=ok | tags=tag -->

$$
\int_{-\infty}^{\infty} e^{-x^{2}}\,\mathrm{d}x = \sqrt{\pi} \tag{1}
$$

<!-- CASE M109 | expected=ok | tags=ref-text -->

如公式 (1) 所示，高斯积分结果为 $\sqrt{\pi}$。

<!-- CASE M110 | expected=ok | tags=brace,chinese -->

$$
\underbrace{x + x + \cdots + x}_{n\text{ 个}} = nx
$$

<!-- CASE M111 | expected=ok | tags=brace -->

\[
\overbrace{1 + 2 + \cdots + n}^{\text{sum}} = \frac{n(n+1)}{2}
\]

<!-- CASE M112 | expected=ok | tags=substack,chinese -->

$$
\sum_{\substack{1 \le i \le n \\ i \text{ 为奇数}}} i = k^{2}
$$

<!-- CASE M113 | expected=ok | tags=aligned,inline -->

推导过程：$\begin{aligned} a^{2}-b^{2} &= (a-b)(a+b) \end{aligned}$ 证毕。

<!-- CASE M114 | expected=ok | tags=cases -->

$$
f(x) = \begin{cases} x^{2}, & x \ge 0 \\ -x, & x < 0 \end{cases}
$$

<!-- CASE M115 | expected=ok | tags=cases -->

$$
\begin{cases} u_t = u_{xx} \\ u(0,t) = 0 \end{cases}
$$
