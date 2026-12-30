# 化学方程式与 mhchem 兼容

<!-- CASE M180 | expected=ok | tags=chemistry,mhchem -->

$$
\ce{2H2 + O2 -> 2H2O}
$$

<!-- CASE M181 | expected=ok | tags=chemistry,mhchem -->

\[
\ce{H2SO4 + 2NaOH -> Na2SO4 + 2H2O}
\]

<!-- CASE M182 | expected=ok | tags=chemistry,mhchem -->

$$
\ce{2SO2 + O2 <=> 2SO3}
$$

<!-- CASE M183 | expected=ok | tags=chemistry,mhchem -->

\(\ce{Na+ + Cl- -> NaCl}\)

<!-- CASE M184 | expected=ok | tags=chemistry,mhchem -->

$\ce{H2O(l) -> H2O(g)}$

<!-- CASE M185 | expected=ok | tags=chemistry,mhchem -->

$$
\ce{^{14}_{6}C -> ^{14}_{7}N + e-}
$$

<!-- CASE M186 | expected=ok | tags=chemistry,mhchem -->

$\ce{Ag+ + Cl- -> AgCl v}$

<!-- CASE M187 | expected=error | tags=chemistry,error -->

$\frac{a}{b$

<!-- CASE M188 | expected=ok | tags=chem-plain-tex -->

平衡常数 $K_c = \frac{c(\mathrm{SO}_3)^{2}}{c(\mathrm{SO}_2)^{2} c(\mathrm{O}_2)}$

<!-- CASE M189 | expected=ok | tags=chemistry,mhchem -->

$$
\ce{CO2 + H2O <=> H2CO3}
$$
