# 数学公式与 Markdown 元素混排

<!-- CASE M190 | expected=ok | tags=mixed-table -->

| 序号 | 表达式 | 数值 |
|---|---|---|
| 1 | $\frac{\pi}{4}$ | $0.785$ |
| 2 | $\sum_{n=1}^{\infty} \frac{1}{n^{2}}$ | $\frac{\pi^{2}}{6}$ |

<!-- CASE M191 | expected=ok | tags=mixed-list -->

1. 已知 $x > 0$
2. 构造函数 $f(x) = \ln x - x + 1$
3. 求导得 $f'(x) = \frac{1}{x} - 1$
   1. 当 $0 < x < 1$ 时递增
   2. 当 $x > 1$ 时递减

<!-- CASE M192 | expected=ok | tags=mixed-bq -->

> 柯西不等式：
> $$\left(\sum_{i=1}^{n} a_i b_i\right)^{2} \le \left(\sum_{i=1}^{n} a_i^{2}\right)\left(\sum_{i=1}^{n} b_i^{2}\right)$$

<!-- CASE M193 | expected=ok | tags=mixed-footnote -->

正态分布的密度函数与标准差有关[^normal]，方差为 $\sigma^{2}$。

[^normal]: 标准差公式为 $\sigma = \sqrt{\mathrm{Var}(X)}$。

<!-- CASE M194 | expected=ok | tags=mixed-heading -->

## 第 3 章 极限 $\lim_{x \to \infty} \frac{1}{x}$ 的性质

<!-- CASE M195 | expected=ok | tags=mixed-link -->

参考欧拉公式 $e^{i\pi}+1=0$，详见 [Wikipedia](https://en.wikipedia.org/wiki/Euler%27s_identity)。

<!-- CASE M196 | expected=ok | tags=mixed-task -->

- [x] 证明勾股定理 $a^{2}+b^{2}=c^{2}$
- [ ] 复习泰勒展开 $f(x)=\sum\frac{f^{(n)}(a)}{n!}(x-a)^n$

<!-- CASE M197 | expected=ok | tags=mixed-callout -->

:::warning 注意
分母不能为零：$\frac{1}{x - 1}$ 要求 $x \neq 1$。
:::

<!-- CASE M198 | expected=ok | tags=mixed-code -->

设 `$y = x^2$` 是字符串，而真正的导数为 $y' = 2x$。

<!-- CASE M199 | expected=ok | tags=mixed-pagebreak -->

第一段包含公式 $\Gamma(n) = (n-1)!$。

<!-- pagebreak -->

分页后第二段 $\zeta(s) = \sum_{n=1}^{\infty} \frac{1}{n^{s}}$。

<!-- CASE M200 | expected=ok | tags=mixed-nested -->

> 1. 条件一：$x \ge 0$
> 2. 条件二：$\forall y > 0,\; x+y > 0$
>    - 推论：$x^{2} + y^{2} \ge 2xy$

<!-- CASE M201 | expected=ok | tags=mixed-ineq -->

公式 $0 < a < b < c$ 以及不等式 $x \neq y \implies x - y \neq 0$。

<!-- CASE M202 | expected=ok | tags=greek-full -->

\[
\alpha\beta\gamma\delta\epsilon\varepsilon\zeta\eta\theta\vartheta\iota\kappa\lambda\mu\nu\xi\pi\varpi\rho\varrho\sigma\varsigma\tau\upsilon\phi\varphi\chi\psi\omega\Gamma\Delta\Theta\Lambda\Xi\Pi\Sigma\Upsilon\Phi\Psi\Omega
\]

<!-- CASE M203 | expected=ok | tags=logic-full -->

$$
\forall \exists \nexists \in \notin \ni \subset \subseteq \supset \supseteq \cup \cap \setminus \wedge \vee \neg \Rightarrow \Leftrightarrow \iff \therefore \because
$$
