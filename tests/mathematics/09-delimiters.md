# 四种分隔符、货币区分与代码保护

<!-- CASE M128 | expected=ok | tags=delim-dollar -->

$\frac{1}{2}$

<!-- CASE M129 | expected=ok | tags=delim-ddollar -->

$$
\frac{1}{2}
$$

<!-- CASE M130 | expected=ok | tags=delim-paren -->

\(x \in \mathbb{R}\)

<!-- CASE M131 | expected=ok | tags=delim-bracket -->

\[
\sum_{k=0}^{n} k^{2} = \frac{n(n+1)(2n+1)}{6}
\]

<!-- CASE M132 | expected=ok | tags=currency -->

商品原价为 $20 元，折后价为 $15 元。

<!-- CASE M133 | expected=ok | tags=currency -->

The price rose from $5 to $10 in one hour, and then to $25.

<!-- CASE M134 | expected=ok | tags=currency -->

预算在 $20,000 与 $30,000 之间。

<!-- CASE M135 | expected=ok | tags=currency,mixed -->

花费 $50 元购买了 3 本单价为 $x$ 元的书，则总价满足 $3x = 50$。

<!-- CASE M136 | expected=ok | tags=multi-inline -->

行内 $a=1$ 与 $b=2$ 连续出现，另有 $\alpha + \beta$。

<!-- CASE M137 | expected=ok | tags=escape -->

转义美元符号 \$100 不是公式，真正的公式是 $x^2$。

<!-- CASE M138 | expected=ok | tags=code-protect -->

代码 `$x^2$` 与 ``\\frac{1}{2}`` 不应渲染为数学公式。

<!-- CASE M139 | expected=ok | tags=fence-protect -->

```python
price = "$5 and $10"
formula = "$E=mc^2$"
```

<!-- CASE M140 | expected=ok | tags=inline-block -->

前文说明 $$E = mc^{2}$$ 后文继续写普通中文。

<!-- CASE M141 | expected=skip | tags=unclosed -->

此行有一个未闭合符号 $x+1 后面是普通文字。

<!-- CASE M142 | expected=ok | tags=logic,set,greek -->

\[
\forall \varepsilon \in \mathbb{R}^{+}, \exists \delta > 0 : 0 < |x - x_0| < \delta \implies |f(x) - L| < \varepsilon
\]

<!-- CASE M143 | expected=ok | tags=fonts -->

$\mathbb{R} \subset \mathbb{C}, \quad \mathbb{Z}, \mathbb{Q}, \mathbb{N}, \varnothing$

<!-- CASE M144 | expected=ok | tags=fonts -->

$\mathcal{A}, \mathscr{B}, \mathfrak{g}, \mathbf{v}, \mathrm{d}, \mathbb{1}$

<!-- CASE M145 | expected=ok | tags=arrows -->

\[
A \xrightarrow{f} B \xleftarrow{g} C, \quad \alpha \uparrow, \beta \Downarrow, \gamma \mapsto \delta
\]
