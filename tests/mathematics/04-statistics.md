# 概率论与数理统计

<!-- CASE M056 | expected=ok | tags=stats -->

$\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i$

<!-- CASE M057 | expected=ok | tags=stats -->

$$
\sigma^{2} = \frac{1}{N}\sum_{i=1}^{N}(x_i - \mu)^{2}
$$

<!-- CASE M058 | expected=ok | tags=stats,rad -->

\[
s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^{2}}
\]

<!-- CASE M059 | expected=ok | tags=stats -->

$P(X = k) = \binom{n}{k} p^{k}(1-p)^{n-k}$

<!-- CASE M060 | expected=ok | tags=stats -->

$P(X=k) = C_{n}^{k} p^{k} (1-p)^{n-k}$

<!-- CASE M061 | expected=ok | tags=stats -->

$$
f(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\left(-\frac{(x-\mu)^{2}}{2\sigma^{2}}\right)
$$

<!-- CASE M062 | expected=ok | tags=stats,bayes -->

\(P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}\)

<!-- CASE M063 | expected=ok | tags=expect -->

$$
\mathbb{E}[X] = \int_{-\infty}^{\infty} x f(x)\,\mathrm{d}x
$$

<!-- CASE M064 | expected=ok | tags=expect -->

\[
\mathbb{E}[X \mid Y=y] = \int x\, f_{X \mid Y}(x \mid y)\,\mathrm{d}x
\]

<!-- CASE M065 | expected=ok | tags=stats -->

$\operatorname{Cov}(X,Y) = \mathbb{E}[XY] - \mathbb{E}[X]\mathbb{E}[Y]$

<!-- CASE M066 | expected=ok | tags=stats -->

$\rho_{XY} = \frac{\operatorname{Cov}(X,Y)}{\sigma_X \sigma_Y}$

<!-- CASE M067 | expected=ok | tags=stats -->

\(P(X=k) = \frac{\lambda^{k} e^{-\lambda}}{k!}\)

<!-- CASE M068 | expected=ok | tags=info -->

$H(X) = -\sum_{i} p(x_i)\log_2 p(x_i)$

<!-- CASE M069 | expected=ok | tags=info -->

$$
D_{\mathrm{KL}}(P\|Q) = \sum_{x} P(x)\log\frac{P(x)}{Q(x)}
$$
