# 微积分：极限、导数、积分与级数

<!-- CASE M021 | expected=ok | tags=limit,frac -->

$$
\lim_{x \to 0} \frac{\sin x}{x} = 1
$$

<!-- CASE M022 | expected=ok | tags=limit -->

$$
\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^{n} = e
$$

<!-- CASE M023 | expected=ok | tags=deriv,frac -->

\[
\frac{\mathrm{d}y}{\mathrm{d}x} = f'(x)
\]

<!-- CASE M024 | expected=ok | tags=partial -->

$$
\frac{\partial f}{\partial x} + \frac{\partial f}{\partial y} = 0
$$

<!-- CASE M025 | expected=ok | tags=partial -->

$\frac{\partial^{2} u}{\partial x \partial y}$

<!-- CASE M026 | expected=ok | tags=integral -->

$$
\int_{a}^{b} f(x)\,\mathrm{d}x = F(b) - F(a)
$$

<!-- CASE M027 | expected=ok | tags=integral -->

\(\int x e^{x}\,\mathrm{d}x = (x-1)e^{x} + C\)

<!-- CASE M028 | expected=ok | tags=integral -->

$$
\iint_{D} (x^{2}+y^{2})\,\mathrm{d}x\,\mathrm{d}y
$$

<!-- CASE M029 | expected=ok | tags=integral -->

$$
\iiint_{V} \rho(x,y,z)\,\mathrm{d}V
$$

<!-- CASE M030 | expected=ok | tags=integral -->

$$
\oint_{C} \mathbf{F} \cdot \mathrm{d}\mathbf{r} = \iint_{S} (\nabla \times \mathbf{F})\cdot \mathrm{d}\mathbf{S}
$$

<!-- CASE M031 | expected=ok | tags=integral -->

\[
\int_{L} P(x,y)\,\mathrm{d}x + Q(x,y)\,\mathrm{d}y
\]

<!-- CASE M032 | expected=ok | tags=sum -->

$$
\sum_{n=1}^{\infty} \frac{1}{n^{2}} = \frac{\pi^{2}}{6}
$$

<!-- CASE M033 | expected=ok | tags=sum -->

$\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$

<!-- CASE M034 | expected=ok | tags=prod -->

$$
\prod_{k=1}^{n} \left(1 - \frac{1}{k^{2}}\right)
$$

<!-- CASE M035 | expected=ok | tags=series -->

$$
f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}(x-a)^{n}
$$

<!-- CASE M036 | expected=ok | tags=series -->

$$
f(x) \sim \frac{a_{0}}{2} + \sum_{n=1}^{\infty}\left(a_{n}\cos nx + b_{n}\sin nx\right)
$$

<!-- CASE M037 | expected=ok | tags=transform -->

$$
\mathcal{L}\{f(t)\} = \int_{0}^{\infty} e^{-st} f(t)\,\mathrm{d}t
$$

<!-- CASE M038 | expected=ok | tags=vector -->

$\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}, \frac{\partial f}{\partial z}\right)$
