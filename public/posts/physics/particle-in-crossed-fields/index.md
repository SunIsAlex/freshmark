---
title: "[高中电磁学]粒子在正交复合场中的运动"
date: "2026-12-06"
summary: "从复数与线性微分方程的“线性叠加”视角严格推导带电粒子在正交复合场中的运动方程，揭示高中物理“配速法”与摆线模型的数学本质。"
lang: "zh"
tags:
  - "微积分"
  - "物理"
categories:
  - "物理"
featured: false
draft: false
---

# Intro

复合场，可以认为是“恒力场 + 变力场”：
- 恒力场：匀强电场、重力场（它们可以叠加为同一等效恒力场 $\vec{F}$）
- 变力场：匀强磁场，洛伦兹力 $\vec{F}_B = q\vec{v} \times \vec{B}$

在垂直于磁场的二维平面内，单独的恒力场导致：

- 匀加速直线运动（$\vec{v}_0 \parallel \vec{a}$）
- 匀加速曲线运动（$\vec{v}_0 \nparallel \vec{a}$）

单独的变力场（磁场）导致：

- 静止（$v_0 = 0$）
- 匀速圆周运动（$v_0 \ne 0$）

事实上，粒子在复合场中的所有可能运动形式为：

- 匀速直线运动（在垂直磁场平面内）
- 匀速直线运动（在垂直磁场平面内）+ 匀速圆周运动（在垂直磁场平面内）
- 匀速直线运动（在垂直磁场平面内）+ 匀速圆周运动（在垂直磁场平面内）+ 匀变速直线运动（在平行磁场方向上）

这个结果很不可思议：两种场叠在一起，运动却可以拆成极简单的“匀速直线 + 匀速圆周（+ 轴向匀变速）”的线性叠加！

我们将从**复数**与**线性微分方程**的“线性叠加”角度严格理解这个结果。

---

# Tools

## 复数

复数不是数学家的玩具，而是描述二维平面矢量极其趁手的工具：

- 复数 $z = a + bi$ 天然具有两个正交分量（实部对应 $x$ 轴，虚部对应 $y$ 轴）
- 复数的加减法与二维矢量合成完全一致，且乘除法满足交换律、结合律与分配律

最重要的是复数的乘法法则——**模长相乘，辐角相加**。欧拉公式指出：

$$\boxed{e^{i\theta} = \cos\theta + i\sin\theta}$$

因此任意复数都可以写成极坐标形式 $z = r e^{i\theta}$。特别地，因为 $i = e^{i\frac{\pi}{2}}$、$-i = e^{-i\frac{\pi}{2}}$，所以：

- **乘以 $i$** 几何上等价于将矢量**逆时针旋转 $90^\circ$**
- **乘以 $-i$** 几何上等价于将矢量**顺时针旋转 $90^\circ$**

这一性质让我们可以把二维平面内始终垂直于速度的洛伦兹力 $\vec{F}_B = q\vec{v}\times\vec{B}$ 直接写成乘法，而不必反复拆写 $x, y$ 两个分量方程。

## 线性微分方程

微分方程就是通过未知函数及其导数满足的关系，反推出函数本身。

对于二阶**齐次**线性微分方程：

$$y'' + P(t)y' + Q(t)y = 0$$

若 $y_1(t)$ 和 $y_2(t)$ 是它的两个线性无关的解（即二者之比不为常数），那么它们的线性组合：

$$y_h(t) = C_1 y_1(t) + C_2 y_2(t)$$

便是该齐次方程的**通解**（$C_1, C_2$ 为由初值条件确定的常数）。

进一步，对于二阶**非齐次**线性微分方程：

$$y'' + P(t)y' + Q(t)y = f(t)$$

线性叠加原理保证：**非齐次方程的通解 = 该方程的任意一个特解 $y^*(t)$ + 对应齐次方程的通解 $y_h(t)$**，即：

$$\boxed{y(t) = y^*(t) + y_h(t)}$$

验证非常直接：若 $y^*$ 满足非齐次方程，记 $y'_{\text{差}} = y - y^*$，代回原方程时右侧的 $f(t)$ 恰好相消，剩下的 $y - y^*$ 必然满足齐次方程。这正是“配速法”背后真正的数学骨架。

---

# 典型问题

下文统一约定：在垂直于磁场的二维平面内建立复平面（实轴向右，虚轴向上），用复数 $x(t)$ 表示粒子的位置矢量，$\dot{x}(t) = v(t)$ 表示速度矢量，$\ddot{x}(t)$ 表示加速度矢量。构建微分方程并代入初值条件 $x(0) = x_0,\ \dot{x}(0) = v_0$，即可唯一解出运动方程。

## 单恒力场

设质量为 $m$ 的粒子受到恒力 $F$，初位置为 $x_0$，初速度为 $v_0$（此处 $x, x_0, v_0, F$ 均为复数，$t, m$ 为实数）：

$$m\ddot{x} = F$$

对时间 $t$ 连续积分两次：

$$\dot{x} = \frac{F}{m}t + C_1$$

$$x = \frac{1}{2}\left(\frac{F}{m}\right)t^2 + C_1 t + C_2$$

令 $t = 0$，由初值条件得 $C_1 = v_0,\ C_2 = x_0$，因此：

$$x(t) = \frac{F}{2m}t^2 + v_0 t + x_0$$

这正是二维平面内的匀变速（直线或抛体）运动。

## 单变力场（匀强磁场）

设质量为 $m$、电荷量为 $q$（可正可负）的粒子，初位置为 $x_0$，初速度为 $v_0$，磁感应强度为 $B$（$B > 0$）的匀强磁场**垂直纸面向里**。

按左手定则，当 $q > 0$ 且速度 $\dot{x}$ 沿实轴正方向（向右）时，洛伦兹力沿虚轴正方向（向上），即速度方向逆时针旋转 $90^\circ$；当 $q < 0$ 时方向相反，自动由 $q$ 的正负号体现。因此洛伦兹力在复平面中可统一写为 $iqB\dot{x}$，牛顿第二定律为：

$$m\ddot{x} = iqB\dot{x}$$

这是一个二阶常系数齐次线性微分方程。显然常函数 $x_1(t) = C$（对应静止）是一个解；为求另一个线性无关解，尝试指数函数 $x_2(t) = A e^{i\omega t}$（其中复常数 $A \ne 0$，实常数 $\omega \ne 0$）：

$$\dot{x}_2 = i\omega A e^{i\omega t}, \qquad \ddot{x}_2 = -\omega^2 A e^{i\omega t}$$

代入方程 $m\ddot{x} = iqB\dot{x}$：

$$-m\omega^2 A e^{i\omega t} = iqB\left(i\omega A e^{i\omega t}\right) = -qB\omega A e^{i\omega t}$$

约去非零因子 $-\omega A e^{i\omega t}$，解得角速度：

$$\omega = \frac{qB}{m}$$

因此方程的通解为：

$$x(t) = A e^{i\omega t} + C, \qquad v(t) = \dot{x}(t) = i\omega A e^{i\omega t}$$

代入初值条件 $t = 0$ 时 $v(0) = v_0$、$x(0) = x_0$：

1. 由 $v(0) = i\omega A = v_0$，解得复振幅：
   $$A = \frac{v_0}{i\omega} = -i\frac{v_0}{\omega} = -i\frac{m v_0}{qB}$$
2. 由 $x(0) = A + C = x_0$，解得圆心坐标：
   $$C = x_0 - A = x_0 + i\frac{m v_0}{qB}$$

代回通解，得到最终的运动方程：

$$\boxed{x(t) = x_0 + \frac{m v_0}{iqB}\left(e^{i\frac{qB}{m}t} - 1\right) = \underbrace{\left(x_0 + i\frac{m v_0}{qB}\right)}_{\text{圆心 } C} - i\frac{m v_0}{qB}e^{i\frac{qB}{m}t}}$$

几何意义一目了然：粒子以 $C = x_0 + i\frac{mv_0}{qB}$ 为圆心、半径 $R = |A| = \frac{m|v_0|}{|q|B}$、角速度 $\omega = \frac{qB}{m}$ 做匀速圆周运动（$q > 0$ 时 $\omega > 0$，逆时针旋转；$q < 0$ 时 $\omega < 0$，顺时针旋转）。

<svg viewBox="0 0 460 280" width="460" height="280" xmlns="http://www.w3.org/2000/svg" style="max-width: 100%; height: auto; display: block; margin: 1.5rem auto; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;">
  <defs>
    <marker id="mag-arr-axis" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="currentColor" />
    </marker>
    <marker id="mag-arr-v" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3b82f6" />
    </marker>
    <marker id="mag-arr-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#10b981" />
    </marker>
  </defs>
  <!-- 磁场背景 (B 垂直纸面向里) -->
  <g stroke="currentColor" stroke-width="1.2" opacity="0.22">
    <path d="M 85 45 l 8 8 m 0 -8 l -8 8 M 155 45 l 8 8 m 0 -8 l -8 8 M 225 45 l 8 8 m 0 -8 l -8 8 M 295 45 l 8 8 m 0 -8 l -8 8 M 365 45 l 8 8 m 0 -8 l -8 8" />
    <path d="M 85 115 l 8 8 m 0 -8 l -8 8 M 155 115 l 8 8 m 0 -8 l -8 8 M 295 115 l 8 8 m 0 -8 l -8 8 M 365 115 l 8 8 m 0 -8 l -8 8" />
    <path d="M 85 185 l 8 8 m 0 -8 l -8 8 M 155 185 l 8 8 m 0 -8 l -8 8 M 295 185 l 8 8 m 0 -8 l -8 8 M 365 185 l 8 8 m 0 -8 l -8 8" />
  </g>
  <text x="385" y="42" fill="currentColor" font-size="13" opacity="0.7">⊗ B（向里）</text>
  <!-- 复平面坐标轴 -->
  <line x1="40" y1="220" x2="425" y2="220" stroke="currentColor" stroke-width="1.3" opacity="0.6" marker-end="url(#mag-arr-axis)" />
  <line x1="80" y1="255" x2="80" y2="25" stroke="currentColor" stroke-width="1.3" opacity="0.6" marker-end="url(#mag-arr-axis)" />
  <text x="430" y="224" fill="currentColor" font-size="13" font-style="italic">Re</text>
  <text x="86" y="30" fill="currentColor" font-size="13" font-style="italic">Im</text>
  <!-- 圆周轨道与圆心 -->
  <circle cx="220" cy="145" r="75" fill="none" stroke="#3b82f6" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.7" />
  <circle cx="220" cy="145" r="3.5" fill="currentColor" />
  <text x="230" y="140" fill="currentColor" font-size="13">圆心 C = x₀ + i(mv₀/qB)</text>
  <circle cx="220" cy="220" r="3" fill="currentColor" opacity="0.7" />
  <text x="220" y="240" fill="currentColor" font-size="13" text-anchor="middle">初位置 x₀</text>
  <!-- 动态旋转组：半径矢量 + 粒子 + 切向速度 v + 向心洛伦兹力 F_B = iqBv -->
  <g>
    <animateTransform attributeName="transform" type="rotate" from="0 220 145" to="-360 220 145" dur="5s" repeatCount="indefinite" />
    <line x1="220" y1="145" x2="220" y2="220" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.75" />
    <line x1="220" y1="220" x2="278" y2="220" stroke="#3b82f6" stroke-width="2.2" marker-end="url(#mag-arr-v)" />
    <line x1="220" y1="220" x2="220" y2="170" stroke="#10b981" stroke-width="2.2" marker-end="url(#mag-arr-f)" />
    <circle cx="220" cy="220" r="5.5" fill="#ef4444" />
  </g>
  <!-- 图例 -->
  <g font-size="12">
    <circle cx="52" cy="268" r="4.5" fill="#ef4444" />
    <text x="62" y="272" fill="currentColor">粒子 x(t)</text>
    <line x1="130" y1="268" x2="152" y2="268" stroke="#3b82f6" stroke-width="2.2" marker-end="url(#mag-arr-v)" />
    <text x="160" y="272" fill="#3b82f6">速度 v(t)</text>
    <line x1="230" y1="268" x2="252" y2="268" stroke="#10b981" stroke-width="2.2" marker-end="url(#mag-arr-f)" />
    <text x="260" y="272" fill="#10b981">洛伦兹力 iqBv（逆时针转 90°）</text>
  </g>
</svg>

如果磁场**垂直纸面向外**，洛伦兹力方向反向，同理可得：

$$m\ddot{x} = -iqB\dot{x}$$

$$x(t) = x_0 - \frac{m v_0}{iqB}\left(e^{-i\frac{qB}{m}t} - 1\right) = \left(x_0 - i\frac{m v_0}{qB}\right) + i\frac{m v_0}{qB}e^{-i\frac{qB}{m}t}$$

当 $q > 0$ 时，这代表**顺时针匀速圆周运动**。

## 正交复合场

设质量为 $m$、电荷量为 $q$（可正可负）的粒子所受恒力为 $F$（重力与电场力的合力），初位置为 $x_0$，初速度为 $v_0$，磁感应强度为 $B$ 的匀强磁场**垂直纸面向里**：

$$m\ddot{x} = F + iqB\dot{x}$$

这是一个二阶非齐次线性微分方程。我们先找一个最简单的特解：令 $\ddot{x}^* = 0$（即寻找匀速直线运动特解）：

$$0 = F + iqB\dot{x}^* \implies \dot{x}^* = -\frac{F}{iqB} = \frac{iF}{qB}$$

积分得到满足 $x^*(0) = x_0$ 的特解：

$$x^*(t) = \frac{iF}{qB}t + x_0$$

记 $v_{\text{配}} = \frac{iF}{qB}$。根据线性微分方程的叠加原理，设通解为：

$$x(t) = \frac{iF}{qB}t + x_0 + x'(t)$$

将其求导 $\dot{x} = \frac{iF}{qB} + \dot{x}'$、$\ddot{x} = \ddot{x}'$，代回原微分方程：

$$m\ddot{x}' = F + iqB\left(\frac{iF}{qB} + \dot{x}'\right) = F - F + iqB\dot{x}' = iqB\dot{x}'$$

奇迹发生了！恒力 $F$ 被特解完全抵消，$x'(t)$ 满足的正是我们在“单变力场”中已经解过的齐次方程。

再确定 $x'(t)$ 在 $t = 0$ 时的初值条件：

- 初位置：$x'(0) = x(0) - x_0 = 0$
- 初速度：$v' = \dot{x}'(0) = v_0 - \frac{iF}{qB} = v_0 - v_{\text{配}}$

直接套用单变力场的解（令其中 $x_0 \to 0,\ v_0 \to v_0 - v_{\text{配}}$）：

$$x'(t) = \frac{m}{iqB}\left(v_0 - \frac{iF}{qB}\right)\left(e^{i\frac{qB}{m}t} - 1\right)$$

于是我们得到粒子在正交复合场中的精确位置方程与速度方程：

$$\boxed{x(t) = x_0 + \underbrace{\frac{iF}{qB}t}_{\text{匀速直线（漂移）}} + \underbrace{\frac{m}{iqB}\left(v_0 - \frac{iF}{qB}\right)\left(e^{i\frac{qB}{m}t} - 1\right)}_{\text{匀速圆周运动}}}$$

$$\boxed{v(t) = \dot{x}(t) = \underbrace{\frac{iF}{qB}}_{v_{\text{配}}} + \underbrace{\left(v_0 - \frac{iF}{qB}\right)e^{i\frac{qB}{m}t}}_{v_{\text{圆}}(t)}}$$

其中：

- **$v_{\text{配}} = \frac{iF}{qB}$** 是匀速直线分运动的速度，也就是高中物理中的**配速**（物理上称为漂移速度 $\vec{v}_d = \frac{\vec{F}\times\vec{B}}{qB^2}$）。它的大小为 $\frac{|F|}{|q|B}$，方向为恒力 $F$ 逆时针旋转 $90^\circ$（$q>0$、$B$ 向里时）；其物理含义是**恰好能产生与恒力 $F$ 等大反向的洛伦兹力**。
- **$v_{\text{圆}}(t) = \left(v_0 - v_{\text{配}}\right)e^{i\frac{qB}{m}t}$** 是匀速圆周分运动的速度。该圆周运动的轨道半径为：
  $$r = \frac{m\left|v_0 - v_{\text{配}}\right|}{|q|B}$$
  运动周期为：
  $$T = \frac{2\pi m}{|q|B}$$
  与恒力 $F$ 无关！

下面用动画直观演示**静止释放（$v_0 = 0$，恒力 $F$ 竖直向下，磁场 $B$ 垂直纸面向里）**时的配速分解：橙色圆心以恒定配速 $v_{\text{配}} = \frac{|F|}{qB}$ 匀速右移，蓝色半径同时以 $\omega = \frac{qB}{m}$ 逆时针匀速旋转，两者线性叠加正好让红色粒子严格沿摆线运动：

<svg viewBox="0 0 640 220" width="640" height="220" xmlns="http://www.w3.org/2000/svg" style="max-width: 100%; height: auto; display: block; margin: 1.5rem auto; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;">
  <defs>
    <marker id="cyc-arr-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#8b5cf6" />
    </marker>
    <marker id="cyc-arr-vd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
    </marker>
  </defs>
  <!-- 磁场与恒力背景 -->
  <g stroke="currentColor" stroke-width="1.1" opacity="0.18">
    <path d="M 90 35 l 7 7 m 0 -7 l -7 7 M 180 35 l 7 7 m 0 -7 l -7 7 M 270 35 l 7 7 m 0 -7 l -7 7 M 360 35 l 7 7 m 0 -7 l -7 7 M 450 35 l 7 7 m 0 -7 l -7 7 M 540 35 l 7 7 m 0 -7 l -7 7" />
    <path d="M 90 105 l 7 7 m 0 -7 l -7 7 M 180 105 l 7 7 m 0 -7 l -7 7 M 270 105 l 7 7 m 0 -7 l -7 7 M 360 105 l 7 7 m 0 -7 l -7 7 M 450 105 l 7 7 m 0 -7 l -7 7 M 540 105 l 7 7 m 0 -7 l -7 7" />
    <path d="M 90 165 l 7 7 m 0 -7 l -7 7 M 180 165 l 7 7 m 0 -7 l -7 7 M 270 165 l 7 7 m 0 -7 l -7 7 M 360 165 l 7 7 m 0 -7 l -7 7 M 450 165 l 7 7 m 0 -7 l -7 7 M 540 165 l 7 7 m 0 -7 l -7 7" />
  </g>
  <line x1="26" y1="42" x2="26" y2="95" stroke="#8b5cf6" stroke-width="2" marker-end="url(#cyc-arr-f)" />
  <text x="14" y="114" fill="#8b5cf6" font-size="12">恒力 F</text>
  <text x="560" y="28" fill="currentColor" font-size="12" opacity="0.7">⊗ B</text>
  <!-- 边界线 y=0 与 y_max=2r -->
  <line x1="50" y1="65" x2="610" y2="65" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" opacity="0.45" />
  <line x1="50" y1="149" x2="610" y2="149" stroke="#ef4444" stroke-width="1" stroke-dasharray="4 4" opacity="0.5" />
  <text x="592" y="61" fill="currentColor" font-size="11" opacity="0.7">y = 0</text>
  <text x="572" y="164" fill="#ef4444" font-size="11">y_max = 2r</text>
  <!-- 中心漂移轨迹 -->
  <line x1="60" y1="107" x2="588" y2="107" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="3 4" opacity="0.6" />
  <!-- 精确摆线路径 (R=42, 2个周期) -->
  <path d="M 60.0 65.0 L 60.0 65.5 L 60.2 67.1 L 60.7 69.6 L 61.7 73.0 L 63.3 77.3 L 65.6 82.3 L 68.8 87.9 L 72.8 94.0 L 77.9 100.4 L 84.0 107.0 L 91.1 113.6 L 99.2 120.0 L 108.3 126.1 L 118.4 131.7 L 129.3 136.7 L 140.9 141.0 L 153.1 144.4 L 165.8 146.9 L 178.8 148.5 L 191.9 149.0 L 205.1 148.5 L 218.1 146.9 L 230.8 144.4 L 243.0 141.0 L 254.6 136.7 L 265.5 131.7 L 275.6 126.1 L 284.7 120.0 L 292.8 113.6 L 299.9 107.0 L 306.0 100.4 L 311.1 94.0 L 315.1 87.9 L 318.3 82.3 L 320.6 77.3 L 322.2 73.0 L 323.2 69.6 L 323.7 67.1 L 323.9 65.5 L 323.9 65.0 L 323.9 65.5 L 324.1 67.1 L 324.6 69.6 L 325.6 73.0 L 327.2 77.3 L 329.5 82.3 L 332.7 87.9 L 336.7 94.0 L 341.8 100.4 L 347.9 107.0 L 355.0 113.6 L 363.1 120.0 L 372.2 126.1 L 382.3 131.7 L 393.2 136.7 L 404.8 141.0 L 417.0 144.4 L 429.7 146.9 L 442.7 148.5 L 455.8 149.0 L 469.0 148.5 L 482.0 146.9 L 494.7 144.4 L 506.9 141.0 L 518.5 136.7 L 529.4 131.7 L 539.4 126.1 L 548.6 120.0 L 556.7 113.6 L 563.8 107.0 L 569.9 100.4 L 575.0 94.0 L 579.0 87.9 L 582.2 82.3 L 584.5 77.3 L 586.1 73.0 L 587.1 69.6 L 587.6 67.1 L 587.8 65.5 L 587.8 65.0" fill="none" stroke="#ef4444" stroke-width="2.2" />
  <!-- 关键点标注 -->
  <text x="60" y="54" fill="currentColor" font-size="11" text-anchor="middle">O (v=0)</text>
  <text x="192" y="166" fill="#ef4444" font-size="11" text-anchor="middle">波谷 v_max = 2v_配</text>
  <text x="324" y="54" fill="currentColor" font-size="11" text-anchor="middle">t = T (v=0)</text>
  <!-- 外层匀速平移组 (v_配 t) + 内层匀速圆周旋转组 -->
  <g>
    <animateTransform attributeName="transform" type="translate" from="0 0" to="527.79 0" dur="8s" repeatCount="indefinite" />
    <circle cx="60" cy="107" r="42" fill="none" stroke="#3b82f6" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.85" />
    <line x1="60" y1="107" x2="96" y2="107" stroke="#f59e0b" stroke-width="2" marker-end="url(#cyc-arr-vd)" />
    <circle cx="60" cy="107" r="3.8" fill="#f59e0b" />
    <g>
      <animateTransform attributeName="transform" type="rotate" from="0 60 107" to="-720 60 107" dur="8s" repeatCount="indefinite" />
      <line x1="60" y1="107" x2="60" y2="65" stroke="#3b82f6" stroke-width="1.8" />
      <circle cx="60" cy="65" r="5.5" fill="#ef4444" />
    </g>
  </g>
  <!-- 图例 -->
  <g font-size="12">
    <circle cx="62" cy="202" r="4" fill="#f59e0b" />
    <text x="72" y="206" fill="#f59e0b">圆心匀速平移 v_配 = iF/(qB)</text>
    <circle cx="268" cy="202" r="4" fill="#3b82f6" />
    <text x="278" y="206" fill="#3b82f6">相对圆心的匀速圆周（半径 r）</text>
    <circle cx="485" cy="202" r="4.5" fill="#ef4444" />
    <text x="495" y="206" fill="#ef4444">合轨迹（摆线）</text>
  </g>
</svg>

---

# 物理推论与典型退化情形

有了上面两个带框的精确公式，高中阶段所有正交复合场问题几乎都能一眼看穿。下面动画把**相同复合场中三种典型初速度**放在一起同步演示（注意三个粒子的平均水平漂移速度完全相同，均为 $v_{\text{配}}$）：

<svg viewBox="0 0 560 300" width="560" height="300" xmlns="http://www.w3.org/2000/svg" style="max-width: 100%; height: auto; display: block; margin: 1.5rem auto; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;">
  <!-- 1. 速度选择器 v0 = v_配 -->
  <text x="16" y="42" fill="#10b981" font-size="12" font-weight="600">① v₀ = v_配（速度选择器：匀速直线）</text>
  <line x1="65" y1="62" x2="473.4" y2="62" stroke="#10b981" stroke-width="2" />
  <g>
    <animateTransform attributeName="transform" type="translate" from="0 0" to="408.4 0" dur="6s" repeatCount="indefinite" />
    <circle cx="65" cy="62" r="5" fill="#10b981" />
  </g>
  <!-- 2. 静止释放 v0 = 0（标准摆线） -->
  <text x="16" y="108" fill="#ef4444" font-size="12" font-weight="600">② v₀ = 0（标准摆线：波峰静止、波谷 v_max = 2v_配）</text>
  <line x1="65" y1="125" x2="473.4" y2="125" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0.3" />
  <path d="M 65.0 125.0 L 65.0 125.5 L 65.3 127.0 L 65.9 129.4 L 67.0 132.6 L 68.9 136.6 L 71.6 141.1 L 75.2 145.9 L 79.8 151.0 L 85.4 156.1 L 92.0 160.9 L 99.5 165.4 L 107.9 169.4 L 116.9 172.6 L 126.5 175.0 L 136.5 176.5 L 146.7 177.0 L 156.9 176.5 L 166.8 175.0 L 176.4 172.6 L 185.5 169.4 L 193.8 165.4 L 201.3 160.9 L 207.9 156.1 L 213.5 151.0 L 218.1 145.9 L 221.8 141.1 L 224.5 136.6 L 226.3 132.6 L 227.5 129.4 L 228.1 127.0 L 228.3 125.5 L 228.4 125.0 L 228.4 125.5 L 228.6 127.0 L 229.2 129.4 L 230.4 132.6 L 232.3 136.6 L 235.0 141.1 L 238.6 145.9 L 243.2 151.0 L 248.8 156.1 L 255.4 160.9 L 262.9 165.4 L 271.2 169.4 L 280.3 172.6 L 289.9 175.0 L 299.9 176.5 L 310.0 177.0 L 320.2 176.5 L 330.2 175.0 L 339.8 172.6 L 348.8 169.4 L 357.2 165.4 L 364.7 160.9 L 371.3 156.1 L 376.9 151.0 L 381.5 145.9 L 385.1 141.1 L 387.8 136.6 L 389.7 132.6 L 390.9 129.4 L 391.5 127.0 L 391.7 125.5 L 391.7 125.0 L 391.8 125.5 L 392.0 127.0 L 392.6 129.4 L 393.8 132.6 L 395.6 136.6 L 398.3 141.1 L 402.0 145.9 L 406.6 151.0 L 412.2 156.1 L 418.8 160.9 L 426.3 165.4 L 434.6 169.4 L 443.6 172.6 L 453.2 175.0 L 463.2 176.5 L 473.4 177.0" fill="none" stroke="#ef4444" stroke-width="2" />
  <g>
    <animateTransform attributeName="transform" type="translate" from="0 0" to="408.4 0" dur="6s" repeatCount="indefinite" />
    <g>
      <animateTransform attributeName="transform" type="rotate" from="0 65 151" to="-900 65 151" dur="6s" repeatCount="indefinite" />
      <circle cx="65" cy="125" r="5" fill="#ef4444" />
    </g>
  </g>
  <!-- 3. 一般初速度 v0 = 1.5 v_配（波浪线 / 短幅摆线） -->
  <text x="16" y="212" fill="#3b82f6" font-size="12" font-weight="600">③ v₀ = 1.5v_配（向上偏转波浪线：v_max = 1.5v_配，v_min = 0.5v_配）</text>
  <line x1="65" y1="255" x2="473.4" y2="255" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0.3" />
  <path d="M 65.0 255.0 L 72.6 254.8 L 80.2 254.0 L 87.5 252.8 L 94.6 251.2 L 101.3 249.2 L 107.6 247.0 L 113.5 244.5 L 118.8 242.0 L 123.7 239.5 L 128.1 237.0 L 132.0 234.8 L 135.5 232.8 L 138.6 231.2 L 141.4 230.0 L 144.1 229.2 L 146.7 229.0 L 149.3 229.2 L 151.9 230.0 L 154.8 231.2 L 157.9 232.8 L 161.4 234.8 L 165.3 237.0 L 169.7 239.5 L 174.5 242.0 L 179.9 244.5 L 185.7 247.0 L 192.0 249.2 L 198.8 251.2 L 205.8 252.8 L 213.2 254.0 L 220.7 254.8 L 228.4 255.0 L 236.0 254.8 L 243.5 254.0 L 250.9 252.8 L 258.0 251.2 L 264.7 249.2 L 271.0 247.0 L 276.8 244.5 L 282.2 242.0 L 287.1 239.5 L 291.4 237.0 L 295.3 234.8 L 298.8 232.8 L 302.0 231.2 L 304.8 230.0 L 307.5 229.2 L 310.0 229.0 L 312.6 229.2 L 315.3 230.0 L 318.1 231.2 L 321.3 232.8 L 324.8 234.8 L 328.7 237.0 L 333.0 239.5 L 337.9 242.0 L 343.2 244.5 L 349.1 247.0 L 355.4 249.2 L 362.1 251.2 L 369.2 252.8 L 376.5 254.0 L 384.1 254.8 L 391.7 255.0 L 399.4 254.8 L 406.9 254.0 L 414.3 252.8 L 421.3 251.2 L 428.1 249.2 L 434.4 247.0 L 440.2 244.5 L 445.6 242.0 L 450.4 239.5 L 454.8 237.0 L 458.7 234.8 L 462.2 232.8 L 465.3 231.2 L 468.2 230.0 L 470.8 229.2 L 473.4 229.0" fill="none" stroke="#3b82f6" stroke-width="2" />
  <g>
    <animateTransform attributeName="transform" type="translate" from="0 0" to="408.4 0" dur="6s" repeatCount="indefinite" />
    <g>
      <animateTransform attributeName="transform" type="rotate" from="0 65 242" to="-900 65 242" dur="6s" repeatCount="indefinite" />
      <circle cx="65" cy="255" r="5" fill="#3b82f6" />
    </g>
  </g>
  <!-- 同步参考竖线（随平均漂移速度 v_配 移动） -->
  <g>
    <animateTransform attributeName="transform" type="translate" from="0 0" to="408.4 0" dur="6s" repeatCount="indefinite" />
    <line x1="65" y1="50" x2="65" y2="275" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.65" />
    <text x="65" y="291" fill="#f59e0b" font-size="11" text-anchor="middle">v_配 t</text>
  </g>
</svg>

## 1. 速度选择器：$v_0 = v_{\text{配}}$

当入射速度恰好满足 $v_0 = \frac{iF}{qB}$ 时，圆周分速度 $v_0 - v_{\text{配}} = 0$，圆周运动项完全消失：

$$x(t) = x_0 + v_0 t$$

粒子做**匀速直线运动**。例如在正交电磁场中（$F = qE$），即得熟知的条件 $v_0 = \frac{E}{B}$。

## 2. 静止释放（标准摆线 / 旋轮线）：$v_0 = 0$

当粒子从 $x_0 = 0$ 处由静止释放（$v_0 = 0$）时，有 $v_{\text{圆}}(0) = -v_{\text{配}}$，运动分解为“以 $v_{\text{配}}$ 做匀速直线运动”与“以速率 $|v_{\text{配}}|$、半径 $r = \frac{m|v_{\text{配}}|}{|q|B} = \frac{m|F|}{q^2 B^2}$ 做匀速圆周运动”的叠加，轨迹是一条**摆线（旋轮线）**：

- **最大速率**（波谷 / 离出发线最远处，$v_{\text{配}}$ 与 $v_{\text{圆}}$ 同向）：
  $$v_{\max} = |v_{\text{配}}| + |v_{\text{配}}| = \frac{2|F|}{|q|B}$$
- **沿恒力方向的最大位移**（恰好为圆周运动的一个直径）：
  $$y_{\max} = 2r = \frac{2m|F|}{q^2 B^2}$$
- **周期与水平步长**：每经过 $T = \frac{2\pi m}{|q|B}$，粒子回到出发直线且速度再次减为 $0$，水平前进距离 $s = |v_{\text{配}}|T = 2\pi r$。

## 3. 一般初速度：$v_0 \ne v_{\text{配}}$

对任意初速度 $v_0$，由速度公式 $v(t) = v_{\text{配}} + \left(v_0 - v_{\text{配}}\right)e^{i\omega t}$ 及三角不等式，立刻得到整个运动过程中的速率极值（前提是运动空间足够大，圆周运动能转到与 $v_{\text{配}}$ 同向或反向的位置）：

$$v_{\max} = |v_{\text{配}}| + \left|v_0 - v_{\text{配}}\right|, \qquad v_{\min} = \Big||v_{\text{配}}| - \left|v_0 - v_{\text{配}}\right|\Big|$$

同时，由于匀速直线分运动 $v_{\text{配}} t$ 始终**垂直于恒力 $F$**，粒子在**沿恒力 $F$ 方向上的位移完全由圆周分运动决定**！因此：
- 粒子不会沿恒力方向无限加速下去，而是始终被约束在宽度为 $2r$ 的带状区域内往复摆动；
- 在涉及边界相切的问题（如单离子束磁流体发电机的最大电压）中，只需令圆周分运动的直径或最大偏移恰好等于板间距 $d$，即可一步求出临界条件。

## 4. 推广到三维空间

如果 $\vec{v}_0$ 或恒力 $\vec{F}$ 在平行于磁场 $\vec{B}$ 的 $z$ 轴方向上也有分量，由于平行磁场的速度分量不产生洛伦兹力（$\vec{v}_z \times \vec{B} = \vec{0}$），$z$ 方向与 $xOy$ 平面完全解耦：

$$m\ddot{z} = F_z \implies z(t) = z_0 + v_{0z} t + \frac{F_z}{2m}t^2$$

这正是 Intro 中列出的第三种最一般运动形式：**垂直磁场平面内的“匀速直线 + 匀速圆周”** 与 **平行磁场方向的“匀变速直线”** 的独立叠加。

---

# 考场实战：配速法三步口诀

回到高中物理解题，我们不需要每次都写复数微分方程，只需把上面的数学结论翻译成几何三步法：

1. **定配速**：找一个垂直于恒力 $\vec{F}$ 与磁场 $\vec{B}$ 的分速度 $\vec{v}_{\text{配}}$，使它对应的洛伦兹力恰好平衡恒力（$q v_{\text{配}} B = F_{\text{恒}}$）；
2. **求圆周**：用矢量减法求出剩余速度 $\vec{v}_{\text{圆}} = \vec{v}_0 - \vec{v}_{\text{配}}$，确定圆周分运动的半径 $r = \frac{m v_{\text{圆}}}{|q|B}$、旋转方向与圆心位置；
3. **读极值**：速率极值看 $\vec{v}_{\text{配}} \pm \vec{v}_{\text{圆}}$，沿恒力方向的位移极值看圆周分运动的投影范围，运动时间看圆周分运动转过的圆心角。
