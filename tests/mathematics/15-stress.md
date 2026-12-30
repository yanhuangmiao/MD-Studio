# 长文档多公式压力与一致性格式检查

<!-- CASE M204 | expected=ok | tags=stress -->

$$
f_{1}(x) = \sum_{k=1}^{13} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{2} t^{2}\,\mathrm{d}t
$$

<!-- CASE M205 | expected=ok | tags=stress -->

$$
f_{2}(x) = \sum_{k=1}^{16} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{3} t^{3}\,\mathrm{d}t
$$

<!-- CASE M206 | expected=ok | tags=stress -->

$$
f_{3}(x) = \sum_{k=1}^{19} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{4} t^{4}\,\mathrm{d}t
$$

<!-- CASE M207 | expected=ok | tags=stress -->

$$
f_{4}(x) = \sum_{k=1}^{22} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{5} t^{5}\,\mathrm{d}t
$$

<!-- CASE M208 | expected=ok | tags=stress -->

$$
f_{5}(x) = \sum_{k=1}^{25} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{6} t^{1}\,\mathrm{d}t
$$

<!-- CASE M209 | expected=ok | tags=stress -->

$$
f_{6}(x) = \sum_{k=1}^{28} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{7} t^{2}\,\mathrm{d}t
$$

<!-- CASE M210 | expected=ok | tags=stress -->

$$
f_{7}(x) = \sum_{k=1}^{31} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{8} t^{3}\,\mathrm{d}t
$$

<!-- CASE M211 | expected=ok | tags=stress -->

$$
f_{8}(x) = \sum_{k=1}^{34} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{9} t^{4}\,\mathrm{d}t
$$

<!-- CASE M212 | expected=ok | tags=stress -->

$$
f_{9}(x) = \sum_{k=1}^{37} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{10} t^{5}\,\mathrm{d}t
$$

<!-- CASE M213 | expected=ok | tags=stress -->

$$
f_{10}(x) = \sum_{k=1}^{40} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{11} t^{1}\,\mathrm{d}t
$$

<!-- CASE M214 | expected=ok | tags=stress -->

$$
f_{11}(x) = \sum_{k=1}^{43} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{12} t^{2}\,\mathrm{d}t
$$

<!-- CASE M215 | expected=ok | tags=stress -->

$$
f_{12}(x) = \sum_{k=1}^{46} \frac{(-1)^{k}}{k!} x^{k} + \int_0^{13} t^{3}\,\mathrm{d}t
$$
