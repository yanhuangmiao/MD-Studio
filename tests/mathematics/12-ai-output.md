# AI 常见输出格式兼容

<!-- CASE M168 | expected=ok | tags=ai-outer-fence -->

```markdown
# 标题

公式：$E=mc^2$
```

<!-- CASE M169 | expected=skip | tags=ai-latex-fence -->

```latex
\begin{aligned}
a^2 + b^2 &= c^2 \\
2ab &= 2ab
\end{aligned}
```

<!-- CASE M170 | expected=ok | tags=ai-bare-env -->

\begin{aligned} y &= mx + b \\ b &= y - mx \end{aligned}

<!-- CASE M171 | expected=ok | tags=ai-bare-env -->

\begin{pmatrix}
1 & 0 \\
0 & 1
\end{pmatrix}

<!-- CASE M172 | expected=ok | tags=ai-bracket -->

\[
\frac{\partial L}{\partial w} = -\frac{1}{N}\sum_{i=1}^{N} (y_i - \hat{y}_i)x_i
\]

<!-- CASE M173 | expected=ok | tags=ai-list-math -->

- 第一步：计算 $\sigma(z)$
- 第二步：求解 $\begin{cases} x+y=1 \\ x-y=0 \end{cases}$
  - 子项公式 $a_{i,j}$

<!-- CASE M174 | expected=ok | tags=ai-table-pipe -->

| 名称 | 公式 |
|---|---|
| 绝对值 | $\lvert x \rvert$ 与 $|x - a|$ |
| 行列式 | $\begin{vmatrix} a & b \\ c & d \end{vmatrix}$ |

<!-- CASE M175 | expected=ok | tags=ai-blockquote -->

> 定理：对于任意实数 $x$，都有 $e^x > 0$。
>
> $$\int_{0}^{1} x^{2}\,\mathrm{d}x = \frac{1}{3}$$

<!-- CASE M176 | expected=ok | tags=ai-bold -->

**核心结论**：当 $\alpha > 0$ 且 $\beta \in (0,1)$ 时，函数 **$f(x)$** 单调递增。

<!-- CASE M177 | expected=ok | tags=norm-double -->

\(设 $\|x\|_2 = \sqrt{x_1^2+x_2^2}$ 为范数（行内 $\|y\|$ 双竖线保持不变）。\)

<!-- CASE M178 | expected=ok | tags=ai-html-entity -->

当 $a < b$ 且 $b > 0$ 时，$\sqrt{b} > 0$。

<!-- CASE M179 | expected=ok | tags=ai-paren-bracket -->

公式 \( a + b = c \) 和 \[ d = e + f \] 混排。
