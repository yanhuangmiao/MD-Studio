# 机器学习与深度学习

<!-- CASE M084 | expected=ok | tags=ml -->

$\sigma(z) = \frac{1}{1 + e^{-z}}$

<!-- CASE M085 | expected=ok | tags=ml -->

$$
p_i = \frac{e^{z_i}}{\sum_{j=1}^{K} e^{z_j}}
$$

<!-- CASE M086 | expected=ok | tags=ml -->

\[
\mathcal{L}_{\mathrm{CE}} = -\sum_{i=1}^{N} y_i \log \hat{y}_i
\]

<!-- CASE M087 | expected=ok | tags=ml -->

$\mathrm{MSE} = \frac{1}{n}\sum_{i=1}^{n}(y_i - \hat{y}_i)^{2}$

<!-- CASE M088 | expected=ok | tags=ml -->

\(\theta_{t+1} = \theta_{t} - \eta \nabla_{\theta}\mathcal{L}(\theta_t)\)

<!-- CASE M089 | expected=ok | tags=ml -->

$m_t = \beta_1 m_{t-1} + (1-\beta_1)g_t$

<!-- CASE M090 | expected=ok | tags=ml -->

$$
\hat{m}_t = \frac{m_t}{1 - \beta_1^{t}}, \quad \hat{v}_t = \frac{v_t}{1 - \beta_2^{t}}
$$

<!-- CASE M091 | expected=ok | tags=ml,chinese-cond -->

$$
\min_{\mathbf{w},b} \frac{1}{2}\|\mathbf{w}\|^{2} \quad \text{s.t. } y_i(\mathbf{w}^{\mathrm{T}}\mathbf{x}_i + b) \ge 1
$$

<!-- CASE M092 | expected=ok | tags=ml -->

$$
\hat{\beta} = (\mathbf{X}^{\mathrm{T}}\mathbf{X} + \lambda I)^{-1}\mathbf{X}^{\mathrm{T}}\mathbf{y}
$$

<!-- CASE M093 | expected=ok | tags=ml -->

\[
\mathbf{w}^{*} = \arg\max_{\|\mathbf{w}\|=1} \mathbf{w}^{\mathrm{T}}\Sigma\mathbf{w}
\]

<!-- CASE M094 | expected=ok | tags=ml,attention -->

$$
\operatorname{Attention}(Q,K,V) = \operatorname{softmax}\left(\frac{QK^{\mathrm{T}}}{\sqrt{d_k}}\right)V
$$

<!-- CASE M095 | expected=ok | tags=ml -->

$\mathcal{L} = \mathrm{KL}(q_{\phi}(z\mid x)\,\|\,p(z))$

<!-- CASE M096 | expected=ok | tags=ml -->

$$
\mathcal{L}_{\mathrm{ELBO}} = \mathbb{E}_{q_{\phi}}\left[\log p_{\theta}(x\mid z)\right] - D_{\mathrm{KL}}(q_{\phi}(z\mid x)\,\|\,p(z))
$$

<!-- CASE M097 | expected=ok | tags=ml -->

$$
P(y\mid x) = \frac{P(x\mid y)P(y)}{\sum_{y'} P(x\mid y')P(y')}
$$
