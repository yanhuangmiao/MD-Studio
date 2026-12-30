# 线性代数：矩阵、行列式、向量与方程组

<!-- CASE M039 | expected=ok | tags=matrix -->

$$
\begin{matrix} a & b \\ c & d \end{matrix}
$$

<!-- CASE M040 | expected=ok | tags=matrix -->

$$
\begin{pmatrix} 1 & 2 & 3 \\ 0 & 1 & 4 \\ 5 & 6 & 0 \end{pmatrix}
$$

<!-- CASE M041 | expected=ok | tags=matrix -->

\[
\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}
\]

<!-- CASE M042 | expected=ok | tags=matrix -->

$\begin{Bmatrix} x \\ y \end{Bmatrix}$

<!-- CASE M043 | expected=ok | tags=det,matrix -->

$$
\det(A) = \begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc
$$

<!-- CASE M044 | expected=ok | tags=norm -->

$\begin{Vmatrix} u \\ v \end{Vmatrix}$

<!-- CASE M045 | expected=ok | tags=matrix -->

\(M = \begin{smallmatrix} a & b \\ c & d \end{smallmatrix}\)

<!-- CASE M046 | expected=ok | tags=block-matrix -->

$$
\begin{pmatrix} A & B \\ C & D \end{pmatrix}
$$

<!-- CASE M047 | expected=ok | tags=matrix,large -->

$$
\begin{bmatrix} a_{11} & a_{12} & \cdots & a_{1n} \\ a_{21} & a_{22} & \cdots & a_{2n} \\ \vdots & \vdots & \ddots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn} \end{bmatrix}
$$

<!-- CASE M048 | expected=ok | tags=matrix -->

$I_{n} = \mathrm{diag}(1, 1, \ldots, 1)$

<!-- CASE M049 | expected=ok | tags=transpose -->

$A^{\mathrm{T}}_{ij} = A_{ji}$

<!-- CASE M050 | expected=ok | tags=inverse -->

\[
A^{-1} = \frac{1}{\det A} \operatorname{adj}(A)
\]

<!-- CASE M051 | expected=ok | tags=eigen -->

$\det(A - \lambda I) = 0$

<!-- CASE M052 | expected=ok | tags=vector -->

\(\mathbf{v} = \begin{pmatrix} v_1 \\ v_2 \\ v_3 \end{pmatrix}\)

<!-- CASE M053 | expected=ok | tags=vector -->

$\langle u, v \rangle = \sum_{i=1}^{n} u_i v_i$

<!-- CASE M054 | expected=ok | tags=norm -->

$$
\left\| \mathbf{x} \right\|_2 = \sqrt{x_1^{2} + x_2^{2} + \cdots + x_n^{2}}
$$

<!-- CASE M055 | expected=ok | tags=cases -->

\[
\begin{cases} x + y = 5 \\ 2x - y = 1 \end{cases}
\]
