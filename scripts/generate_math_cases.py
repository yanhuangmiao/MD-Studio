"""Generate the 15-category mathematical formula test library under tests/mathematics/."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tests" / "mathematics"
OUT.mkdir(parents=True, exist_ok=True)

SPEC: list[tuple[str, str, list[tuple]]] = [
    ("01-basic.md", "基础算术、分数、根号与上下标", [
        ("add", r"a + b = c", "$", "ok", ["basic"], {"text_contains": "abc"}),
        ("sub", r"x - y = z", r"\(", "ok", ["basic"], {}),
        ("mul", r"a \times b = ab", "$", "ok", ["basic"], {}),
        ("div", r"a \div b", "$", "ok", ["basic"], {}),
        ("frac-simple", r"\frac{a}{b}", "$", "ok", ["frac"], {"frac_num": "a", "frac_den": "b"}),
        ("frac-nested", r"\frac{\frac{a}{b} + \frac{c}{d}}{\frac{e}{f}}", "$$", "ok", ["frac", "nested"], {"frac_count_gte": 5}),
        ("frac-coeff", r"\frac{1}{2} + \frac{3}{4} = \frac{5}{4}", "$", "ok", ["frac"], {"frac_count_gte": 3}),
        ("sqrt", r"\sqrt{2}", r"\[", "ok", ["rad"], {"rad": True}),
        ("sqrt-n", r"\sqrt[n]{x^{2}+1}", "$", "ok", ["rad"], {"rad": True}),
        ("sqrt-nested", r"\sqrt{1 + \sqrt{1 + \sqrt{x}}}", "$$", "ok", ["rad", "nested"], {"rad_count_gte": 3}),
        ("sup", r"x^{2} + y^{2} = z^{2}", "$", "ok", ["sup"], {}),
        ("subscript", r"a_{1} + a_{2} + \cdots + a_{n}", "$", "ok", ["sub"], {}),
        ("subsup", r"x_{i}^{2}", r"\(", "ok", ["sub", "sup"], {}),
        ("double-subsup", r"{{A^{2}}_{1}}^{(3)}_{j}", "$", "ok", ["sub", "sup"], {}),
        ("exp-e", r"e^{i\pi} + 1 = 0", "$$", "ok", ["exp"], {}),
        ("pow-frac", r"2^{\frac{1}{n}}", "$", "ok", ["exp", "frac"], {}),
        ("log", r"\log_{a}(xy) = \log_{a} x + \log_{a} y", r"\[", "ok", ["log"], {}),
        ("ln-frac", r"\ln\left(\frac{x+1}{x-1}\right)", "$", "ok", ["log", "frac"], {}),
        ("trig", r"\sin^{2}\theta + \cos^{2}\theta = 1", "$", "ok", ["trig"], {}),
        ("trig-inverse", r"\arctan x = \tan^{-1} x", "$", "ok", ["trig"], {}),
    ]),
    ("02-calculus.md", "微积分：极限、导数、积分与级数", [
        ("lim", r"\lim_{x \to 0} \frac{\sin x}{x} = 1", "$$", "ok", ["limit", "frac"], {}),
        ("lim-infty", r"\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^{n} = e", "$$", "ok", ["limit"], {}),
        ("deriv", r"\frac{\mathrm{d}y}{\mathrm{d}x} = f'(x)", r"\[", "ok", ["deriv", "frac"], {}),
        ("partial", r"\frac{\partial f}{\partial x} + \frac{\partial f}{\partial y} = 0", "$$", "ok", ["partial"], {}),
        ("second-partial", r"\frac{\partial^{2} u}{\partial x \partial y}", "$", "ok", ["partial"], {}),
        ("integral-def", r"\int_{a}^{b} f(x)\,\mathrm{d}x = F(b) - F(a)", "$$", "ok", ["integral"], {"nary": True}),
        ("integral-indef", r"\int x e^{x}\,\mathrm{d}x = (x-1)e^{x} + C", r"\(", "ok", ["integral"], {}),
        ("double-int", r"\iint_{D} (x^{2}+y^{2})\,\mathrm{d}x\,\mathrm{d}y", "$$", "ok", ["integral"], {"nary": True}),
        ("triple-int", r"\iiint_{V} \rho(x,y,z)\,\mathrm{d}V", "$$", "ok", ["integral"], {}),
        ("contour-int", r"\oint_{C} \mathbf{F} \cdot \mathrm{d}\mathbf{r} = \iint_{S} (\nabla \times \mathbf{F})\cdot \mathrm{d}\mathbf{S}", "$$", "ok", ["integral"], {"nary": True}),
        ("line-int", r"\int_{L} P(x,y)\,\mathrm{d}x + Q(x,y)\,\mathrm{d}y", r"\[", "ok", ["integral"], {}),
        ("sum-inf", r"\sum_{n=1}^{\infty} \frac{1}{n^{2}} = \frac{\pi^{2}}{6}", "$$", "ok", ["sum"], {"nary": True}),
        ("sum-finite", r"\sum_{k=1}^{n} k = \frac{n(n+1)}{2}", "$", "ok", ["sum"], {}),
        ("prod", r"\prod_{k=1}^{n} \left(1 - \frac{1}{k^{2}}\right)", "$$", "ok", ["prod"], {}),
        ("taylor", r"f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}(x-a)^{n}", "$$", "ok", ["series"], {}),
        ("fourier", r"f(x) \sim \frac{a_{0}}{2} + \sum_{n=1}^{\infty}\left(a_{n}\cos nx + b_{n}\sin nx\right)", "$$", "ok", ["series"], {}),
        ("laplace", r"\mathcal{L}\{f(t)\} = \int_{0}^{\infty} e^{-st} f(t)\,\mathrm{d}t", "$$", "ok", ["transform"], {}),
        ("gradient", r"\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}, \frac{\partial f}{\partial z}\right)", "$", "ok", ["vector"], {}),
    ]),
    ("03-linear-algebra.md", "线性代数：矩阵、行列式、向量与方程组", [
        ("matrix-plain", r"\begin{matrix} a & b \\ c & d \end{matrix}", "$$", "ok", ["matrix"], {"matrix": [2, 2]}),
        ("pmatrix", r"\begin{pmatrix} 1 & 2 & 3 \\ 0 & 1 & 4 \\ 5 & 6 & 0 \end{pmatrix}", "$$", "ok", ["matrix"], {"matrix": [3, 3]}),
        ("bmatrix", r"\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}", r"\[", "ok", ["matrix"], {"matrix": [2, 2]}),
        ("Bmatrix", r"\begin{Bmatrix} x \\ y \end{Bmatrix}", "$", "ok", ["matrix"], {"matrix": [2, 1]}),
        ("vmatrix-det", r"\det(A) = \begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc", "$$", "ok", ["det", "matrix"], {"matrix": [2, 2]}),
        ("Vmatrix-norm", r"\begin{Vmatrix} u \\ v \end{Vmatrix}", "$", "ok", ["norm"], {"matrix": [2, 1]}),
        ("smallmatrix", r"M = \begin{smallmatrix} a & b \\ c & d \end{smallmatrix}", r"\(", "ok", ["matrix"], {"matrix": [2, 2]}),
        ("block-matrix", r"\begin{pmatrix} A & B \\ C & D \end{pmatrix}", "$$", "ok", ["block-matrix"], {"matrix": [2, 2]}),
        ("large-matrix", r"\begin{bmatrix} a_{11} & a_{12} & \cdots & a_{1n} \\ a_{21} & a_{22} & \cdots & a_{2n} \\ \vdots & \vdots & \ddots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn} \end{bmatrix}", "$$", "ok", ["matrix", "large"], {"matrix": [4, 4]}),
        ("identity", r"I_{n} = \mathrm{diag}(1, 1, \ldots, 1)", "$", "ok", ["matrix"], {}),
        ("transpose", r"A^{\mathrm{T}}_{ij} = A_{ji}", "$", "ok", ["transpose"], {}),
        ("inverse", r"A^{-1} = \frac{1}{\det A} \operatorname{adj}(A)", r"\[", "ok", ["inverse"], {}),
        ("eigen", r"\det(A - \lambda I) = 0", "$", "ok", ["eigen"], {}),
        ("vector-col", r"\mathbf{v} = \begin{pmatrix} v_1 \\ v_2 \\ v_3 \end{pmatrix}", r"\(", "ok", ["vector"], {"matrix": [3, 1]}),
        ("inner-product", r"\langle u, v \rangle = \sum_{i=1}^{n} u_i v_i", "$", "ok", ["vector"], {}),
        ("norm-vec", r"\left\| \mathbf{x} \right\|_2 = \sqrt{x_1^{2} + x_2^{2} + \cdots + x_n^{2}}", "$$", "ok", ["norm"], {"rad": True}),
        ("system-cases", r"\begin{cases} x + y = 5 \\ 2x - y = 1 \end{cases}", r"\[", "ok", ["cases"], {}),
    ]),
    ("04-statistics.md", "概率论与数理统计", [
        ("mean", r"\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i", "$", "ok", ["stats"], {}),
        ("variance", r"\sigma^{2} = \frac{1}{N}\sum_{i=1}^{N}(x_i - \mu)^{2}", "$$", "ok", ["stats"], {}),
        ("std", r"s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^{2}}", r"\[", "ok", ["stats", "rad"], {"rad": True}),
        ("binom", r"P(X = k) = \binom{n}{k} p^{k}(1-p)^{n-k}", "$", "ok", ["stats"], {}),
        ("binom-latex", r"P(X=k) = C_{n}^{k} p^{k} (1-p)^{n-k}", "$", "ok", ["stats"], {}),
        ("normal-pdf", r"f(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\left(-\frac{(x-\mu)^{2}}{2\sigma^{2}}\right)", "$$", "ok", ["stats"], {}),
        ("bayes", r"P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}", r"\(", "ok", ["stats", "bayes"], {}),
        ("expected", r"\mathbb{E}[X] = \int_{-\infty}^{\infty} x f(x)\,\mathrm{d}x", "$$", "ok", ["expect"], {}),
        ("conditional", r"\mathbb{E}[X \mid Y=y] = \int x\, f_{X \mid Y}(x \mid y)\,\mathrm{d}x", r"\[", "ok", ["expect"], {}),
        ("cov", r"\operatorname{Cov}(X,Y) = \mathbb{E}[XY] - \mathbb{E}[X]\mathbb{E}[Y]", "$", "ok", ["stats"], {}),
        ("corr", r"\rho_{XY} = \frac{\operatorname{Cov}(X,Y)}{\sigma_X \sigma_Y}", "$", "ok", ["stats"], {}),
        ("poisson", r"P(X=k) = \frac{\lambda^{k} e^{-\lambda}}{k!}", r"\(", "ok", ["stats"], {}),
        ("entropy", r"H(X) = -\sum_{i} p(x_i)\log_2 p(x_i)", "$", "ok", ["info"], {}),
        ("kl", r"D_{\mathrm{KL}}(P\|Q) = \sum_{x} P(x)\log\frac{P(x)}{Q(x)}", "$$", "ok", ["info"], {}),
    ]),
    ("05-physics.md", "物理学常用公式", [
        ("newton", r"F = m a = m \frac{\mathrm{d}^{2}\mathbf{r}}{\mathrm{d}t^{2}}", "$", "ok", ["physics"], {}),
        ("energy", r"E = mc^{2}", r"\(", "ok", ["physics"], {}),
        ("rel-energy", r"E^{2} = (pc)^{2} + (mc^{2})^{2}", "$", "ok", ["physics"], {}),
        ("schrodinger", r"i\hbar\frac{\partial}{\partial t}\Psi(\mathbf{r},t) = \hat{H}\Psi(\mathbf{r},t)", "$$", "ok", ["physics"], {}),
        ("planck", r"E = h\nu = \frac{hc}{\lambda}", "$", "ok", ["physics"], {}),
        ("maxwell-gauss", r"\nabla \cdot \mathbf{E} = \frac{\rho}{\varepsilon_{0}}", r"\[", "ok", ["physics"], {}),
        ("maxwell-faraday", r"\nabla \times \mathbf{E} = -\frac{\partial \mathbf{B}}{\partial t}", "$$", "ok", ["physics"], {}),
        ("lorentz", r"\mathbf{F} = q(\mathbf{E} + \mathbf{v} \times \mathbf{B})", "$", "ok", ["physics"], {}),
        ("wave-eq", r"\frac{\partial^{2} u}{\partial t^{2}} = c^{2}\nabla^{2} u", "$$", "ok", ["physics"], {}),
        ("lagrangian", r"\mathcal{L} = T - V, \qquad \frac{\mathrm{d}}{\mathrm{d}t}\frac{\partial \mathcal{L}}{\partial \dot{q}_{i}} - \frac{\partial \mathcal{L}}{\partial q_{i}} = 0", "$$", "ok", ["physics"], {}),
        ("boltzmann", r"S = k_{\mathrm{B}} \ln \Omega", r"\(", "ok", ["physics"], {}),
        ("uncertainty", r"\Delta x\,\Delta p \ge \frac{\hbar}{2}", "$", "ok", ["physics"], {}),
        ("blackbody", r"B(\nu,T) = \frac{2h\nu^{3}}{c^{2}}\frac{1}{e^{h\nu/(k_{\mathrm{B}}T)} - 1}", "$$", "ok", ["physics"], {}),
        ("ohm", r"V = IR, \quad P = VI = I^{2}R = \frac{V^{2}}{R}", "$", "ok", ["physics"], {}),
    ]),
    ("06-machine-learning.md", "机器学习与深度学习", [
        ("sigmoid", r"\sigma(z) = \frac{1}{1 + e^{-z}}", "$", "ok", ["ml"], {}),
        ("softmax", r"p_i = \frac{e^{z_i}}{\sum_{j=1}^{K} e^{z_j}}", "$$", "ok", ["ml"], {}),
        ("cross-entropy", r"\mathcal{L}_{\mathrm{CE}} = -\sum_{i=1}^{N} y_i \log \hat{y}_i", r"\[", "ok", ["ml"], {}),
        ("mse", r"\mathrm{MSE} = \frac{1}{n}\sum_{i=1}^{n}(y_i - \hat{y}_i)^{2}", "$", "ok", ["ml"], {}),
        ("gradient-descent", r"\theta_{t+1} = \theta_{t} - \eta \nabla_{\theta}\mathcal{L}(\theta_t)", r"\(", "ok", ["ml"], {}),
        ("adam-m", r"m_t = \beta_1 m_{t-1} + (1-\beta_1)g_t", "$", "ok", ["ml"], {}),
        ("adam-v", r"\hat{m}_t = \frac{m_t}{1 - \beta_1^{t}}, \quad \hat{v}_t = \frac{v_t}{1 - \beta_2^{t}}", "$$", "ok", ["ml"], {}),
        ("svm", r"\min_{\mathbf{w},b} \frac{1}{2}\|\mathbf{w}\|^{2} \quad \text{s.t. } y_i(\mathbf{w}^{\mathrm{T}}\mathbf{x}_i + b) \ge 1", "$$", "ok", ["ml", "chinese-cond"], {}),
        ("ridge", r"\hat{\beta} = (\mathbf{X}^{\mathrm{T}}\mathbf{X} + \lambda I)^{-1}\mathbf{X}^{\mathrm{T}}\mathbf{y}", "$$", "ok", ["ml"], {}),
        ("pca", r"\mathbf{w}^{*} = \arg\max_{\|\mathbf{w}\|=1} \mathbf{w}^{\mathrm{T}}\Sigma\mathbf{w}", r"\[", "ok", ["ml"], {}),
        ("attention", r"\operatorname{Attention}(Q,K,V) = \operatorname{softmax}\left(\frac{QK^{\mathrm{T}}}{\sqrt{d_k}}\right)V", "$$", "ok", ["ml", "attention"], {}),
        ("kl-loss", r"\mathcal{L} = \mathrm{KL}(q_{\phi}(z\mid x)\,\|\,p(z))", "$", "ok", ["ml"], {}),
        ("vae-elbo", r"\mathcal{L}_{\mathrm{ELBO}} = \mathbb{E}_{q_{\phi}}\left[\log p_{\theta}(x\mid z)\right] - D_{\mathrm{KL}}(q_{\phi}(z\mid x)\,\|\,p(z))", "$$", "ok", ["ml"], {}),
        ("bayes-lr", r"P(y\mid x) = \frac{P(x\mid y)P(y)}{\sum_{y'} P(x\mid y')P(y')}", "$$", "ok", ["ml"], {}),
    ]),
    ("07-multiline.md", "多行公式、对齐环境与公式编号", [
        ("aligned-env", r"\begin{aligned} f(x) &= (x+1)^{2} \\ &= x^{2} + 2x + 1 \end{aligned}", "$$", "ok", ["aligned"], {}),
        ("align-env", r"\begin{align} a &= b + c \\ d &= e + f \end{align}", r"\[", "ok", ["align"], {}),
        ("align-star", r"\begin{align*} \int_0^1 x\,\mathrm{d}x &= \left[\frac{x^{2}}{2}\right]_0^1 = \frac{1}{2} \end{align*}", "$$", "ok", ["align"], {}),
        ("equation-env", r"\begin{equation} E = mc^{2} \end{equation}", "$$", "ok", ["equation"], {}),
        ("equation-star", r"\begin{equation*} \nabla \cdot \mathbf{B} = 0 \end{equation*}", "$$", "ok", ["equation"], {}),
        ("gathered", r"\begin{gathered} x + y = 1 \\ x - y = 0 \end{gathered}", "$$", "ok", ["gathered"], {}),
        ("gather", r"\begin{gather} H = -1 \\ G = 2 \end{gather}", "$$", "ok", ["gather"], {}),
        ("split", r"\begin{split} (a+b)^{3} &= a^{3} + 3a^{2}b \\ &\quad + 3ab^{2} + b^{3} \end{split}", "$$", "ok", ["split"], {}),
        ("multiline-parens", "\\[\n\\frac{-b \\pm \\sqrt{b^{2} - 4ac}}{2a}\n\\]", r"\[", "ok", ["delim", "multiline"], {}),
        ("multiline-dollars", "$$\n\\begin{aligned}\n\\nabla \\cdot \\mathbf{E} &= \\frac{\\rho}{\\varepsilon_0} \\\\\n\\nabla \\cdot \\mathbf{B} &= 0\n\\end{aligned}\n$$", "$$", "ok", ["delim", "multiline"], {}),
        ("tag-number", r"\int_{-\infty}^{\infty} e^{-x^{2}}\,\mathrm{d}x = \sqrt{\pi} \tag{1}", "$$", "ok", ["tag"], {}),
        ("eqref-text", r"如公式 (1) 所示，高斯积分结果为 $\sqrt{\pi}$。", "$", "ok", ["ref-text"], {}),
        ("overbrace", r"\underbrace{x + x + \cdots + x}_{n\text{ 个}} = nx", "$$", "ok", ["brace", "chinese"], {}),
        ("overbrace-en", r"\overbrace{1 + 2 + \cdots + n}^{\text{sum}} = \frac{n(n+1)}{2}", r"\[", "ok", ["brace"], {}),
        ("substack", r"\sum_{\substack{1 \le i \le n \\ i \text{ 为奇数}}} i = k^{2}", "$$", "ok", ["substack", "chinese"], {}),
        ("inline-aligned", r"推导过程：$\begin{aligned} a^{2}-b^{2} &= (a-b)(a+b) \end{aligned}$ 证毕。", "$", "ok", ["aligned", "inline"], {}),
        ("cases-multi", r"f(x) = \begin{cases} x^{2}, & x \ge 0 \\ -x, & x < 0 \end{cases}", "$$", "ok", ["cases"], {}),
        ("dcases", r"\begin{cases} u_t = u_{xx} \\ u(0,t) = 0 \end{cases}", "$$", "ok", ["cases"], {}),
    ]),
    ("08-chinese.md", "中文公式与中文 LaTeX 混排", [
        ("ch-text", r"S_{\text{面积}} = \pi r^{2}", "$", "ok", ["chinese", "text"], {"has_chinese": "面积"}),
        ("ch-cdot", r"\text{速度} = \frac{\text{路程}}{\text{时间}}", r"\[", "ok", ["chinese", "frac"], {"has_chinese": "速度"}),
        ("ch-where", r"其中 $v_{\text{平均}}$ 表示平均速度，$t_{\text{总}}$ 表示总时间。", "$", "ok", ["chinese"], {}),
        ("ch-no-space", r"我们知道$E=mc^{2}$是质能方程，而$\Delta E$表示能量变化。", "$", "ok", ["chinese", "no-space"], {}),
        ("ch-chem-mix", r"反应 $\mathrm{H}_{2}\mathrm{O}$ 在常温下为液态。", "$", "ok", ["chinese"], {}),
        ("ch-matrix-label", r"\mathbf{A}_{\text{系数矩阵}} \mathbf{x}_{\text{未知量}} = \mathbf{b}_{\text{常数项}}", "$$", "ok", ["chinese"], {}),
        ("ch-lim", r"\lim_{n \to \infty} a_n = A \iff \text{对任意 } \varepsilon > 0,\text{ 存在 } N,\text{ 使得 } n>N \text{ 时 } |a_n - A| < \varepsilon", "$$", "ok", ["chinese", "epsilon"], {}),
        ("ch-derivative", r"\text{边际成本 } MC = \frac{\mathrm{d}C}{\mathrm{d}Q}", "$", "ok", ["chinese", "econ"], {}),
        ("ch-prob", r"P(\text{命中目标}) = 1 - (1-p)^{n}", r"\(", "ok", ["chinese"], {}),
        ("ch-set", r"A \cap B = \{ x \mid x \in A \text{ 且 } x \in B \}", "$$", "ok", ["chinese", "set"], {}),
        ("ch-sum", r"\text{总和} = \sum_{k=1}^{\text{项数}} a_k", r"\[", "ok", ["chinese"], {}),
        ("ch-greek", r"\alpha_{\text{显著性水平}} = 0.05", "$", "ok", ["chinese", "greek"], {}),
    ]),
    ("09-delimiters.md", "四种分隔符、货币区分与代码保护", [
        ("dollar-basic", r"\frac{1}{2}", "$", "ok", ["delim-dollar"], {}),
        ("dollardouble-basic", r"\frac{1}{2}", "$$", "ok", ["delim-ddollar"], {}),
        ("paren-basic", r"x \in \mathbb{R}", r"\(", "ok", ["delim-paren"], {}),
        ("bracket-basic", r"\sum_{k=0}^{n} k^{2} = \frac{n(n+1)(2n+1)}{6}", r"\[", "ok", ["delim-bracket"], {}),
        ("currency-zh", r"商品原价为 $20 元，折后价为 $15 元。", "$", "ok", ["currency"], {}),
        ("currency-en", r"The price rose from $5 to $10 in one hour, and then to $25.", "$", "ok", ["currency"], {}),
        ("currency-comma", r"预算在 $20,000 与 $30,000 之间。", "$", "ok", ["currency"], {}),
        ("currency-mixed-math", r"花费 $50 元购买了 3 本单价为 $x$ 元的书，则总价满足 $3x = 50$。", "$", "ok", ["currency", "mixed"], {}),
        ("two-inline", r"行内 $a=1$ 与 $b=2$ 连续出现，另有 $\alpha + \beta$。", "$", "ok", ["multi-inline"], {}),
        ("escaped-dollar", r"转义美元符号 \$100 不是公式，真正的公式是 $x^2$。", "$", "ok", ["escape"], {}),
        ("code-inline-protect", r"代码 `$x^2$` 与 ``\\frac{1}{2}`` 不应渲染为数学公式。", "$", "ok", ["code-protect"], {}),
        ("code-fence-protect", "```python\nprice = \"$5 and $10\"\nformula = \"$E=mc^2$\"\n```", "$", "ok", ["fence-protect"], {}),
        ("display-in-paragraph", r"前文说明 $$E = mc^{2}$$ 后文继续写普通中文。", "$$", "ok", ["inline-block"], {}),
        ("unclosed-dollar-line", r"此行有一个未闭合符号 $x+1 后面是普通文字。", "$", "skip", ["unclosed"], {}),
        ("greek-set-logic", r"\forall \varepsilon \in \mathbb{R}^{+}, \exists \delta > 0 : 0 < |x - x_0| < \delta \implies |f(x) - L| < \varepsilon", r"\[", "ok", ["logic", "set", "greek"], {}),
        ("blackboard", r"\mathbb{R} \subset \mathbb{C}, \quad \mathbb{Z}, \mathbb{Q}, \mathbb{N}, \varnothing", "$", "ok", ["fonts"], {}),
        ("calligraphy-fonts", r"\mathcal{A}, \mathscr{B}, \mathfrak{g}, \mathbf{v}, \mathrm{d}, \mathbb{1}", "$", "ok", ["fonts"], {}),
        ("arrows", r"A \xrightarrow{f} B \xleftarrow{g} C, \quad \alpha \uparrow, \beta \Downarrow, \gamma \mapsto \delta", r"\[", "ok", ["arrows"], {}),
    ]),
    ("10-overflow.md", "超宽、超高与复杂矩阵边界", [
        ("wide-poly", r"P(x) = a_{12}x^{12} + a_{11}x^{11} + a_{10}x^{10} + a_{9}x^{9} + a_{8}x^{8} + a_{7}x^{7} + a_{6}x^{6} + a_{5}x^{5} + a_{4}x^{4} + a_{3}x^{3} + a_{2}x^{2} + a_{1}x + a_{0}", "$$", "ok", ["overflow-wide"], {}),
        ("wide-equation-chain", r"E_{\text{total}} = E_{\text{kinetic, translation}} + E_{\text{kinetic, rotation}} + E_{\text{potential, elastic}} + E_{\text{potential, gravitational}} + E_{\text{thermal, internal}} + E_{\text{electromagnetic}}", r"\[", "ok", ["overflow-wide"], {}),
        ("matrix-6x6", r"\begin{pmatrix} a_{11} & a_{12} & a_{13} & a_{14} & a_{15} & a_{16} \\ a_{21} & a_{22} & a_{23} & a_{24} & a_{25} & a_{26} \\ a_{31} & a_{32} & a_{33} & a_{34} & a_{35} & a_{36} \\ a_{41} & a_{42} & a_{43} & a_{44} & a_{45} & a_{46} \\ a_{51} & a_{52} & a_{53} & a_{54} & a_{55} & a_{56} \\ a_{61} & a_{62} & a_{63} & a_{64} & a_{65} & a_{66} \end{pmatrix}", "$$", "ok", ["overflow-matrix"], {"matrix": [6, 6]}),
        ("tall-fraction", r"\frac{1}{1 + \frac{1}{2 + \frac{1}{3 + \frac{1}{4 + \frac{1}{5 + \frac{1}{x}}}}}}", "$$", "ok", ["overflow-tall"], {}),
        ("nested-sqrt-5", r"\sqrt{a_1 + \sqrt{a_2 + \sqrt{a_3 + \sqrt{a_4 + \sqrt{a_5 + x}}}}}", "$$", "ok", ["overflow-tall"], {}),
        ("huge-table-math", r"\begin{array}{cccccccccc} c_{1} & c_{2} & c_{3} & c_{4} & c_{5} & c_{6} & c_{7} & c_{8} & c_{9} & c_{10} \\ \hline x_{1} & x_{2} & x_{3} & x_{4} & x_{5} & x_{6} & x_{7} & x_{8} & x_{9} & x_{10} \end{array}", "$$", "ok", ["overflow-array"], {}),
        ("det-5x5", r"\det \begin{pmatrix} 1 & 0 & 0 & 0 & 1 \\ 0 & 1 & 0 & 1 & 0 \\ 0 & 0 & 1 & 0 & 0 \\ 0 & 1 & 0 & 1 & 0 \\ 1 & 0 & 0 & 0 & 1 \end{pmatrix} = 0", "$$", "ok", ["overflow-det"], {}),
        ("long-partial", r"\frac{\partial^{5} F}{\partial x_{1}\,\partial x_{2}\,\partial x_{3}\,\partial x_{4}\,\partial x_{5}} = \frac{\partial^{5} F}{\partial x_{5}\,\partial x_{4}\,\partial x_{3}\,\partial x_{2}\,\partial x_{1}}", "$$", "ok", ["overflow-wide"], {}),
        ("big-parens", r"\left[ \left( \frac{\sum_{i=1}^{\infty} \frac{1}{i^{s}}}{\prod_{p \text{ prime}} \left(1 - p^{-s}\right)^{-1}} \right) \right]", "$$", "ok", ["overflow"], {}),
        ("pmatrix-pipeline", r"\mathbf{W} = \begin{pmatrix} 1 & -1 \\ 0 & 1 \end{pmatrix}, \quad \det(\mathbf{W}) = \begin{vmatrix} 1 & -1 \\ 0 & 1 \end{vmatrix} = 1", "$", "ok", ["overflow-moderate"], {}),
    ]),
    ("11-invalid.md", "错误公式与异常输入反馈", [
        ("unclosed-frac", r"\frac{a}{", "$$", "error", ["invalid"], {}),
        ("missing-brace", r"x^{2 + y", "$", "error", ["invalid"], {}),
        ("bad-begin", r"\begin{nonexistentenv} x = 1 \end{nonexistentenv}", "$$", "error", ["invalid"], {}),
        ("mismatch-begin", r"\begin{pmatrix} 1 & 2 \end{bmatrix}", "$$", "error", ["invalid"], {}),
        ("unknown-cmd", r"x + \thiscommanddoesnotexist{y} = 0", "$", "error", ["invalid"], {}),
        ("bad-align-amp", r"\begin{aligned} a &= b & c &= d & e &= f & g &= h \end{aligned}", "$$", "ok", ["env-columns"], {}),
        ("empty-delim", r"$$ $$", "$$", "skip", ["empty"], {}),
        ("bare-bracket-incomplete", r"\[ x + y = 1", r"\[", "skip", ["unclosed"], {}),
        ("too-many-frac", r"\frac{\frac{\frac{1}{x}}}{", "$$", "error", ["invalid"], {}),
        ("html-in-math", r"x <script>alert(1)</script> + 1", "$", "ok", ["security-xss"], {}),
        ("js-href-math", r"\href{javascript:alert(1)}{x}", "$", "ok", ["security-js-href"], {}),
        ("wrong-frac-args", r"\frac{a}{b{", "$", "error", ["invalid"], {}),
    ]),
    ("12-ai-output.md", "AI 常见输出格式兼容", [
        ("outer-md-fence", "```markdown\n# 标题\n\n公式：$E=mc^2$\n```", "$", "ok", ["ai-outer-fence"], {}),
        ("latex-fence", "```latex\n\\begin{aligned}\na^2 + b^2 &= c^2 \\\\\n2ab &= 2ab\n\\end{aligned}\n```", "$$", "skip", ["ai-latex-fence"], {}),
        ("bare-aligned", r"\begin{aligned} y &= mx + b \\ b &= y - mx \end{aligned}", "bare", "ok", ["ai-bare-env"], {}),
        ("bare-pmatrix", "\\begin{pmatrix}\n1 & 0 \\\\\n0 & 1\n\\end{pmatrix}", "bare", "ok", ["ai-bare-env"], {"matrix": [2, 2]}),
        ("bracket-ai", "\\[\n\\frac{\\partial L}{\\partial w} = -\\frac{1}{N}\\sum_{i=1}^{N} (y_i - \\hat{y}_i)x_i\n\\]", r"\[", "ok", ["ai-bracket"], {}),
        ("mixed-ai-list", "- 第一步：计算 $\\sigma(z)$\n- 第二步：求解 $\\begin{cases} x+y=1 \\\\ x-y=0 \\end{cases}$\n  - 子项公式 $a_{i,j}$", "$", "ok", ["ai-list-math"], {}),
        ("ai-table-pipes", "| 名称 | 公式 |\n|---|---|\n| 绝对值 | $\\lvert x \\rvert$ 与 $|x - a|$ |\n| 行列式 | $\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}$ |", "$", "ok", ["ai-table-pipe"], {}),
        ("ai-blockquote", "> 定理：对于任意实数 $x$，都有 $e^x > 0$。\n>\n> $$\\int_{0}^{1} x^{2}\\,\\mathrm{d}x = \\frac{1}{3}$$", "$$", "ok", ["ai-blockquote"], {}),
        ("ai-bold-math", r"**核心结论**：当 $\alpha > 0$ 且 $\beta \in (0,1)$ 时，函数 **$f(x)$** 单调递增。", "$", "ok", ["ai-bold"], {}),
        ("ai-escaped-pipes", r"设 $\|x\|_2 = \sqrt{x_1^2+x_2^2}$ 为范数（行内 $\|y\|$ 双竖线保持不变）。", r"\(", "ok", ["norm-double"], {}),
        ("ai-html-entity", r"当 $a < b$ 且 $b > 0$ 时，$\sqrt{b} > 0$。", "$", "ok", ["ai-html-entity"], {}),
        ("ai-halfwidth-backslash", r"公式 \( a + b = c \) 和 \[ d = e + f \] 混排。", "mixed", "ok", ["ai-paren-bracket"], {}),
    ]),
    ("13-chemistry.md", "化学方程式与 mhchem 兼容", [
        ("chem-water", r"\ce{2H2 + O2 -> 2H2O}", "$$", "ok", ["chemistry", "mhchem"], {"word_fallback_expected": True}),
        ("chem-acid-base", r"\ce{H2SO4 + 2NaOH -> Na2SO4 + 2H2O}", r"\[", "ok", ["chemistry", "mhchem"], {"word_fallback_expected": True}),
        ("chem-equilibrium", r"\ce{2SO2 + O2 <=> 2SO3}", "$$", "ok", ["chemistry", "mhchem"], {"word_fallback_expected": True}),
        ("chem-charge", r"\ce{Na+ + Cl- -> NaCl}", r"\(", "ok", ["chemistry", "mhchem"], {}),
        ("chem-phase", r"\ce{H2O(l) -> H2O(g)}", "$", "ok", ["chemistry", "mhchem"], {}),
        ("chem-isotope", r"\ce{^{14}_{6}C -> ^{14}_{7}N + e-}", "$$", "ok", ["chemistry", "mhchem"], {}),
        ("chem-precipitate", r"\ce{Ag+ + Cl- -> AgCl v}", "$", "ok", ["chemistry", "mhchem"], {}),
        ("chem-bad-brace", r"\frac{a}{b", "$", "error", ["chemistry", "error"], {}),
        ("chem-clean", r"平衡常数 $K_c = \frac{c(\mathrm{SO}_3)^{2}}{c(\mathrm{SO}_2)^{2} c(\mathrm{O}_2)}$", "$", "ok", ["chem-plain-tex"], {}),
        ("chem-carbonate", r"\ce{CO2 + H2O <=> H2CO3}", "$$", "ok", ["chemistry", "mhchem"], {}),
    ]),
    ("14-markdown-mixed.md", "数学公式与 Markdown 元素混排", [
        ("table-math", "| 序号 | 表达式 | 数值 |\n|---|---|---|\n| 1 | $\\frac{\\pi}{4}$ | $0.785$ |\n| 2 | $\\sum_{n=1}^{\\infty} \\frac{1}{n^{2}}$ | $\\frac{\\pi^{2}}{6}$ |", "$", "ok", ["mixed-table"], {}),
        ("ordered-list-math", "1. 已知 $x > 0$\n2. 构造函数 $f(x) = \\ln x - x + 1$\n3. 求导得 $f'(x) = \\frac{1}{x} - 1$\n   1. 当 $0 < x < 1$ 时递增\n   2. 当 $x > 1$ 时递减", "$", "ok", ["mixed-list"], {}),
        ("blockquote-math", "> 柯西不等式：\n> $$\\left(\\sum_{i=1}^{n} a_i b_i\\right)^{2} \\le \\left(\\sum_{i=1}^{n} a_i^{2}\\right)\\left(\\sum_{i=1}^{n} b_i^{2}\\right)$$", "$$", "ok", ["mixed-bq"], {}),
        ("footnote-math", r"正态分布的密度函数与标准差有关[^normal]，方差为 $\sigma^{2}$。" + "\n\n[^normal]: 标准差公式为 $\\sigma = \\sqrt{\\mathrm{Var}(X)}$。", "$", "ok", ["mixed-footnote"], {}),
        ("heading-math", r"## 第 3 章 极限 $\lim_{x \to \infty} \frac{1}{x}$ 的性质", "$", "ok", ["mixed-heading"], {}),
        ("link-math", r"参考欧拉公式 $e^{i\pi}+1=0$，详见 [Wikipedia](https://en.wikipedia.org/wiki/Euler%27s_identity)。", "$", "ok", ["mixed-link"], {}),
        ("tasklist-math", "- [x] 证明勾股定理 $a^{2}+b^{2}=c^{2}$\n- [ ] 复习泰勒展开 $f(x)=\\sum\\frac{f^{(n)}(a)}{n!}(x-a)^n$", "$", "ok", ["mixed-task"], {}),
        ("callout-math", ":::warning 注意\n分母不能为零：$\\frac{1}{x - 1}$ 要求 $x \\neq 1$。\n:::", "$", "ok", ["mixed-callout"], {}),
        ("code-adjacent", "设 `$y = x^2$` 是字符串，而真正的导数为 $y' = 2x$。", "$", "ok", ["mixed-code"], {}),
        ("hr-pagebreak", r"第一段包含公式 $\Gamma(n) = (n-1)!$。" + "\n\n<!-- pagebreak -->\n\n分页后第二段 $\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^{s}}$。", "$", "ok", ["mixed-pagebreak"], {}),
        ("nested-blockquote-list", "> 1. 条件一：$x \\ge 0$\n> 2. 条件二：$\\forall y > 0,\\; x+y > 0$\n>    - 推论：$x^{2} + y^{2} \\ge 2xy$", "$", "ok", ["mixed-nested"], {}),
        ("html-escape", r"公式 $0 < a < b < c$ 以及不等式 $x \neq y \implies x - y \neq 0$。", "$", "ok", ["mixed-ineq"], {}),
        ("greek-full", r"\alpha\beta\gamma\delta\epsilon\varepsilon\zeta\eta\theta\vartheta\iota\kappa\lambda\mu\nu\xi\pi\varpi\rho\varrho\sigma\varsigma\tau\upsilon\phi\varphi\chi\psi\omega\Gamma\Delta\Theta\Lambda\Xi\Pi\Sigma\Upsilon\Phi\Psi\Omega", r"\[", "ok", ["greek-full"], {}),
        ("logical-full", r"\forall \exists \nexists \in \notin \ni \subset \subseteq \supset \supseteq \cup \cap \setminus \wedge \vee \neg \Rightarrow \Leftrightarrow \iff \therefore \because", "$$", "ok", ["logic-full"], {}),
    ]),
    ("15-stress.md", "长文档多公式压力与一致性格式检查", [
        (f"stress-{i:02d}", rf"f_{{{i}}}(x) = \sum_{{k=1}}^{{{i * 3 + 10}}} \frac{{(-1)^{{k}}}}{{k!}} x^{{k}} + \int_0^{{{i+1}}} t^{{{i % 5 + 1}}}\,\mathrm{{d}}t", "$$", "ok", ["stress"], {}) for i in range(1, 13)
    ]),
]



CONTEXT_COUNTS = {'currency-zh': 0, 'currency-en': 0, 'currency-comma': 0, 'currency-mixed-math': 2, 'two-inline': 3, 'escaped-dollar': 1, 'code-inline-protect': 0, 'code-fence-protect': 0, 'display-in-paragraph': 1, 'unclosed-dollar-line': 0, 'ch-where': 2, 'ch-no-space': 2, 'ch-chem-mix': 1, 'eqref-text': 1, 'inline-aligned': 1, 'outer-md-fence': 0, 'latex-fence': 0, 'mixed-ai-list': 3, 'ai-blockquote': 3, 'ai-bold-math': 3, 'ai-escaped-pipes': 2, 'ai-html-entity': 3, 'ai-halfwidth-backslash': 2, 'ai-table-pipes': 3, 'chem-clean': 1, 'html-escape': 2}


def is_context_case(tex: str, delim: str, suffix: str) -> bool:
    # Multi-formula prose or full markdown snippets that already contain their own delimiters
    markers = [
        "currency-", "multi-inline", "escaped-dollar", "code-inline-protect", "code-fence-protect",
        "display-in-paragraph", "unclosed-dollar-line", "outer-md-fence", "latex-fence", "mixed-ai-list",
        "ai-table-pipes", "ai-blockquote", "ai-bold-math", "ai-html-entity", "ai-halfwidth-backslash",
        "table-math", "ordered-list-math", "blockquote-math", "footnote-math", "heading-math",
        "link-math", "tasklist-math", "callout-math", "code-adjacent", "hr-pagebreak", "nested-blockquote-list",
        "ch-where", "ch-no-space", "ch-chem-mix", "eqref-text", "inline-aligned",
    ]
    return suffix in markers or suffix in ("two-inline", "html-escape") or suffix.startswith("currency-") or suffix == "chem-clean" or delim == "mixed"


def wrap_tex(tex: str, delim: str) -> str:
    if delim == "$":
        if tex.startswith("$"):
            return tex
        return f"${tex}$"
    if delim == "$$":
        if tex.startswith("$$"):
            return tex
        return f"$$\n{tex}\n$$"
    if delim == r"\(":
        if tex.startswith(r"\("):
            return tex
        return f"\\({tex}\\)"
    if delim == r"\[":
        if tex.startswith(r"\["):
            return tex
        return f"\\[\n{tex}\n\\]"
    return tex


def main() -> None:
    manifest: list[dict] = []
    idx = 0
    for filename, title, items in SPEC:
        lines = [f"# {title}", ""]
        for suffix, tex, delim, expected, tags, omml in items:
            idx += 1
            cid = f"M{idx:03d}"
            wrapped = wrap_tex(tex, delim) if not is_context_case(tex, delim, suffix) else tex
            # Pure formulas inside surrounding prose: strip inner $ when wrapping a pure formula with context
            inner_tex = tex
            manifest.append({
                "id": cid, "file": filename, "category": title, "name": suffix,
                "tex": tex.strip(), "delimiter": delim, "markdown": wrapped, "isContextSnippet": is_context_case(tex, delim, suffix),
                "expected": expected, "tags": tags, "omml": omml, "expectedFormulaCount": CONTEXT_COUNTS.get(suffix),
            })
            lines += [f"<!-- CASE {cid} | expected={expected} | tags={','.join(tags)} -->", "", wrapped, ""]
        (OUT / filename).write_text("\n".join(lines), encoding="utf-8")
    (OUT / "cases.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {len(manifest)} independent cases across {len(SPEC)} files.")


if __name__ == "__main__":
    main()