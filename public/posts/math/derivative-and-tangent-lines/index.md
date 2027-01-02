---
title: "【导数一轮】导数与切线-题型全梳理"
date: "2026-12-13"
summary: "一数《【导数一轮】导数与切线！题型全梳理！》课程题目整理与个人解答笔记。"
lang: "zh"
tags:
  - "数学"
  - "导数"
  - "切线"
  - "一轮复习"
categories:
  - "数学"
featured: false
draft: false
---

> 来源：一数视频《【导数一轮】导数与切线！题型全梳理！》

## 一、三道题目！导数热身！

### 1. （2026 新高考一卷 ★★★）

已知函数 $f(x)=\dfrac{x+2}{e^x+a}$ 的最大值为 $1$，则 $a=$ ______。

**解：**

$f(x)$最大值为$1$，必要条件是:

$$f(x_0)=1,f'(x_0)=0\\
x_0+2=e^{x_0}+a\\
f'(x_0)=\frac{(e^{x_0}+a)-e^{x_0}(x_0+2)}{(e^{x_0}+a)^2}=0$$

消元化简得:

$$e^{x_0}(-1-x_0)+(x_0+2-e^{x_0})=0\\
e^{x_0}(x_0+2)=x_0+2$$

即$x_0=-2$或$0$.

当$x_0=-2$时，$a=-e^{-2}$,$f(-2)$无意义（0/0）.

当$x_0=0$时，$a=1$，检验函数:

$$f(x)=\frac{x+2}{e^x+1}\le \frac{x+2}{x+2}=1$$

符合题意，故$a=1$.

---

### 2. （2025 武汉三月联考 ★★★☆）

已知函数 $f(x)=x-\dfrac{1}{x}-\log_a x$ 是增函数，则 $a$ 的取值范围是 ______。

**解：**

题目条件的等价形式:

$$f'(x)=1+\frac{1}{x^2}-\frac{1}{x\ln a}\ge0\\
x^2-\frac{x}{\ln a}+1\ge0\\
\frac{1}{\ln a}\le x+\frac{1}{x}\\
\frac{1}{\ln a}\le 2$$

- $\ln a\lt 0$,即$a\in(0,1)$
- $0\lt\ln a\le\frac{1}{2}$,即$a\in(1,\sqrt{e}]$

综上，$a$的取值范围:

$$\boxed{(0,1)\cup(1,\sqrt{e}]}$$

---

### 3. （2026 深圳实验质检 ★★★☆）

已知函数 $f(x)=\ln x+x^2-ax\ (a\in\mathbb{R})$，若函数 $f(x)$ 有两个极值点 $x_1,\ x_2$，且 $x_1\in(0,1]$，则 $f(x_1)-f(x_2)$ 的最小值是 ______。

**解：**

$x_1$范围已知，考虑根据一元二次方程根的关系，将$f(x_1)-f(x_2)$转化为以$x_1$为主元的函数.

$$f'(x)=\frac{1}{x}+2x-a=\frac{1}{x}(2x^2-ax+1)\\
\begin{cases}x_1x_2=\frac{1}{2}\\
x_1+x_2=\frac{a}{2}\\
x_1\in(0,1]\end{cases}\\
f(x_1)-f(x_2)\\
=\ln\frac{x_1}{x_2}+(x_1^2-x_2^2)-2(x_1+x_2)(x_1-x_2)\\
=\ln \frac{x_1}{x_2}-x_1^2+x_2^2\\
=\ln(2x_1^2)-x_1^2+\frac{1}{4x_1^2}\\
g(x)=\ln(2x^2)-x^2+\frac{1}{4x^2}\\
g'(x)=4x\cdot\frac{1}{2x^2}-2x-\frac{1}{2x^3}\\
=\frac{1}{2x^3}(-4x^4+4x^2-1)\\
=-\frac{1}{2x^3}(2x^2-1)^2\le0\\
f(x_1)-f(x_2)=g(x_1)\le g(1)=\ln 2-\frac{3}{4}$$

等号一定可以取得:对于$x_1=1$，可以解得$x_2=\frac{1}{2},a=3$

---

## 二、切线问题

### 4. （《必刷100讲拔高版》2026 安徽模拟 ★★★☆）

若不等式 $e^x-2\ge ax+b\ge\ln x$ 恒成立，则实数 $a$ 的取值范围是（  ）

A. $\left[\dfrac{1}{e},\,\ln 2\right]$  
B. $\left[\dfrac{1}{e},\,1\right]$  
C. $[1,\,2]$  
D. $[1,\,e]$

**解：**

## 稳扎稳打

对于给定的$a$，利用条件$e^x-2\ge ax+b$，取最大可能的$b$，结合$ax+b\ge \ln x$，就可以获得$a$的最大可行域.

显然，如果$a\le 0$，不能满足$ax+b\ge \ln x$，故下面讨论$a\gt0$:

$$f(x)=e^x-ax-(b+2)\\
f'(x)=e^x-a\\
f(x)\ge f(\ln a)\\
=a-a\ln a-(b+2)\ge0\\
b\le a-a\ln a-2\\
ax+a-a\ln a-2\ge ax+b\ge \ln x\\
\forall x\in(0,+\infty), a-a\ln a-2\ge \ln x-ax\\
g(x)=\ln x-ax\\
g'(x)=\frac{1}{x}-a\\
g(x)\le g(\frac{1}{a})=-1-\ln a\\
a-a\ln a-2\ge -\ln a-1\\
a+(1-a)\ln a-1\ge0\\
h(a)=a+(1-a)\ln a-1\\
h'(a)=\frac{1}{a}-\ln a\\
a\in(0,a_0),h'(a)\gt0,h(a)\uparrow\\
a\in(a_0,+\infty),h'(a)\lt0,h(a)\downarrow\\
a_0\in(1,e)\\
\because h(1)=0,h(e)=0\\
\therefore a\in[1,e]$$

## 数形结合

画出图像，可知$f(x)=e^x-2$和$g(x)=\ln x$有两条公切线,可行的直线$y=ax+b$斜率介于两公切线斜率之间.

![第4题公切线示意图](q4-anhui-2026.svg)

$$(m,e^m-2):y=e^m(x-m)+(e^m-2)\\
(n,\ln n):y=\frac{1}{n}(x-n)+\ln n\\
\begin{cases}e^m=\frac{1}{n}\\
e^m(1-m)-2=\ln n-1\end{cases}\\
\implies e^m(1-m)-1=-m\\
m-1=e^m(m-1)\\
m=1\text{ 或 }0$$

对应两条公切线斜率为$e$和$1$,故$a$的取值范围:

$$\boxed{[1,e]}$$

---

### 5. （《必刷100讲拔高版》2025 安徽模拟 ★★★☆）

若曲线 $y=e^x$ 与圆 $x^2+y^2-2mx+m^2-2=0$ 无交点，则实数 $m$ 的取值范围为（  ）

A. $(e,\,+\infty)$  
B. $\left(\dfrac{e}{2},\,+\infty\right)$  
C. $(2,\,+\infty)$  
D. $(1,\,+\infty)$

**解：**

## 稳扎稳打

求出有交点时$m$的范围:

$$(x-m)^2+e^{2x}-2=0\\
x-m=t\in\R\\
t^2+e^{2(t+m)}-2=0\\
e^{2(t+m)}=2-t^2\\
2(t+m)=\ln(2-t^2)\\
2m=\ln(2-t^2)-2t\\
f(t)=\ln(2-t^2)-2t,t\in(-\sqrt{2},+\sqrt{2})\\
f'(t)=-2t\cdot\frac{1}{2-t^2}-2\\
=\frac{2t}{t^2-2}-2\\
=\frac{-2t^2+2t+4}{t^2-2}\\
=\frac{2(t-2)(t+1)}{2-t^2}\\
2m=f(t)\le f(-1)=2$$

因此$m$的取值范围为:
$$\boxed{(1,+\infty)}$$

## 数形结合

当圆$(x-m)^2+y^2=2$与$y=e^x$相切时，$m$取得下界(取不到):

![第5题相切临界示意图](q5-anhui-2025.svg)

$$(u,e^u)\\
\frac{e^u}{u-m}\cdot e^u=-1\\
(u-m)^2+(e^u)^2=2$$

消去$e^u$:

$$\frac{2-(u-m)^2}{u-m}=-1\\
(u-m)-\frac{2}{u-m}=1\\
u-m=2\text{(舍) 或 }-1\\
u-m=-1,e^u=1,u=0\\
m=1$$

因此$m$的取值范围为:
$$\boxed{(1,+\infty)}$$

---

### 6. （2026 合肥模拟 ★★★☆）

若曲线 $y=e^{x+m}$ 与 $y=\ln(x+n)+1$ 有公共的切线，则 $n-m$ 的最大值为（  ）

A. $-2$　　B. $2$　　C. $-1$　　D. $1$

**解：**

#### 稳扎稳打

设公切线与 $y=e^{x+m}$ 切于点 $(x_1,\,e^{x_1+m})$，与 $y=\ln(x+n)+1$ 切于点 $(x_2,\,\ln(x_2+n)+1)$（其中 $x_2+n>0$）。由斜率相等：

$$e^{x_1+m}=\frac{1}{x_2+n}$$

记 $t=x_1+m$，则 $x_2+n=e^{-t}$，$\ln(x_2+n)=-t$。两切线方程分别为：

$$y=e^t(x-x_1)+e^t=e^t x+e^t(1-x_1)$$
$$y=e^t(x-x_2)-t+1=e^t x-t+1-e^t x_2$$

由截距相等得 $e^t(1-x_1)=1-t-e^t x_2$，代入 $x_1=t-m$、$x_2=e^{-t}-n$：

$$e^t(1-t+m)=1-t-e^t(e^{-t}-n)\implies e^t(n-m)=e^t(1-t)+t$$

$$n-m=1-t+te^{-t}$$

令 $h(t)=1-t+te^{-t}\ (t\in\mathbb{R})$，求导得：

$$h'(t)=-1+(1-t)e^{-t}=\frac{1-t-e^t}{e^t}$$

因 $1-t-e^t$ 严格递减且在 $t=0$ 处为 $0$，故 $h(t)$ 在 $(-\infty,0)$ 递增、$(0,+\infty)$ 递减，最大值为 $h(0)=1$。选 **D**。

#### 数形结合

凸函数 $f(x)=e^{x+m}$ 和凹函数 $g(x)=\ln(x+n)+1$ 要有公切线，要求:

$$f(x)\ge g(x)\\
e^{x+m}\ge \ln(x+n)+1$$

若$n-m\gt0$，取$x=-m$:

$$1\ge \ln(n-m)+1\\
n-m\le 1$$

当$m=0,n=1$时，公切线为$y=x+1$，为可行的$n-m$

若$n-m\le0$，显然$n-m$不取最大值.

![第6题公切线示意图](q6-hefei-2026.svg)

---

### 7. （2026 江苏模拟 ★★★★）

已知函数 $f(x)=2mx+\ln x\ (m>0)$，$g(x)=x^2$，若曲线 $y=f(x)$ 与曲线 $y=g(x)$ 存在公切线，则实数 $m$ 的最大值为 ______。

**解：**

#### 稳扎稳打

设公切线与 $y=f(x)$ 切于 $(x_1,\,2mx_1+\ln x_1)\ (x_1>0)$，与 $y=g(x)$ 切于 $(x_2,\,x_2^2)$。由 $f'(x)=2m+\dfrac{1}{x}$，$g'(x)=2x$，斜率相等得：

$$2m+\frac{1}{x_1}=2x_2\implies x_2=m+\frac{1}{2x_1}>0$$

两切线在 $y$ 轴上的截距分别为 $f(x_1)-x_1 f'(x_1)=\ln x_1-1$ 与 $g(x_2)-x_2 g'(x_2)=-x_2^2$，故：

$$x_2^2=1-\ln x_1\implies 0<x_1<e,\quad x_2=\sqrt{1-\ln x_1}$$

代入消去 $x_2$，得 $m$ 关于 $x_1$ 的函数：

$$m=\varphi(x_1)=\sqrt{1-\ln x_1}-\frac{1}{2x_1},\quad x_1\in(0,e)$$

求导：

$$\varphi'(x_1)=\frac{1}{2x_1^2}\left(1-\frac{x_1}{\sqrt{1-\ln x_1}}\right)$$

在 $(0,e)$ 上 $\dfrac{x_1}{\sqrt{1-\ln x_1}}$ 严格递增，且在 $x_1=1$ 处等于 $1$。故 $\varphi(x_1)$ 在 $(0,1)$ 递增、$(1,e)$ 递减，最大值为：

$$m_{\max}=\varphi(1)=\sqrt{1-0}-\frac{1}{2}=\boxed{\frac{1}{2}}$$

#### 数形结合

$f(x)=2mx+\ln x$（$f''(x)=-\dfrac{1}{x^2}<0$）是**上凸**函数，$g(x)=x^2$（$g''(x)=2>0$）是**下凸**函数。若两者存在公切线 $l$，则 $f(x)$ 图象必在 $l$ 下方、$g(x)$ 图象必在 $l$ 上方，从而存在公切线等价于对一切 $x>0$ 恒有：

$$f(x)\le g(x)\iff 2mx+\ln x\le x^2\iff 2m\le x-\frac{\ln x}{x}$$

令 $h(x)=x-\dfrac{\ln x}{x}\ (x>0)$，则 $h'(x)=\dfrac{x^2-1+\ln x}{x^2}$。分子在 $(0,1)$ 为负、$(1,+\infty)$ 为正，故 $h(x)_{\min}=h(1)=1$。

因此 $2m\le 1\implies m_{\max}=\boxed{\dfrac{1}{2}}$（此时两曲线恰在 $(1,1)$ 处相切，公切线为 $y=2x-1$）。

![第7题公切线临界示意图](q7-jiangsu-2026.svg)

---

### 8. （《必刷100讲拔高版》2026 上海模拟 ★★★☆）

已知点 $P(x,\ y)$ 满足：$e^{2x-y-1}-\ln(2x-y)\le 1$，$Q$ 是函数 $y=2e^x$ 图象上任意一点，则 $|PQ|$ 的最小值为 ______。

**解：**

#### 稳扎稳打

令 $t=2x-y\ (t>0)$，则不等式化为 $e^{t-1}-\ln t\le 1$。构造 $\varphi(t)=e^{t-1}-\ln t\ (t>0)$，求导：

$$\varphi'(t)=e^{t-1}-\frac{1}{t}$$

$\varphi'(t)$ 在 $(0,+\infty)$ 上严格递增，且 $\varphi'(1)=0$，故 $\varphi(t)$ 在 $(0,1)$ 递减、$(1,+\infty)$ 递增，最小值为 $\varphi(1)=1$。

因此 $\varphi(t)\le 1\iff t=1$，即点 $P(x,y)$ 恒在直线 $2x-y-1=0$ 上。点 $Q(x_0,\,2e^{x_0})$ 到该直线的距离为：

$$d(x_0)=\frac{|2x_0-2e^{x_0}-1|}{\sqrt{2^2+(-1)^2}}=\frac{2e^{x_0}-2x_0+1}{\sqrt{5}}$$

（因 $e^{x_0}\ge x_0+1>x_0-\frac{1}{2}$，绝对值内恒负）。令 $u(x_0)=2e^{x_0}-2x_0+1$，由 $u'(x_0)=2e^{x_0}-2=0$ 得 $x_0=0$ 为唯一极小值点，故 $u_{\min}=u(0)=3$，即：

$$|PQ|_{\min}=\boxed{\frac{3\sqrt{5}}{5}}$$

#### 数形结合

由切线放缩 $e^{t-1}\ge t$ 与 $\ln t\le t-1$（均在 $t=1$ 处取等），两式相减得 $e^{t-1}-\ln t\ge 1$，故原不等式退化为**直线 $l:2x-y-1=0$**。

$|PQ|_{\min}$ 即曲线 $y=2e^x$ 上的点到直线 $l$ 的最短距离：作与 $l$ 平行的切线（斜率 $k=2$），令 $(2e^x)'=2e^x=2\implies x=0$，切点为 $Q_0(0,2)$。

$Q_0(0,2)$ 到直线 $2x-y-1=0$ 的距离即为所求：

$$|PQ|_{\min}=\frac{|0-2-1|}{\sqrt{2^2+1^2}}=\boxed{\frac{3\sqrt{5}}{5}}$$

![第8题最小距离示意图](q8-shanghai-2026.svg)

---

## 三、切线藏着考！

### 9. （2026 霸州市月考 ★★★★）

设 $O$ 为坐标原点，若曲线 $y=\sqrt{x-1}$ 和曲线 $y=ae^x\ (a>0)$ 上分别存在 $A,\ B$ 两点，使得 $\angle AOB=45^\circ$，则 $a$ 的取值范围为 ______。

**解：**

#### 稳扎稳打

设 $A(x_1,\sqrt{x_1-1})\ (x_1\ge 1)$，$B(x_2,ae^{x_2})\ (x_2\in\mathbb{R})$，记射线 $OA$、$OB$ 的倾斜角分别为 $\alpha$、$\beta$。

1. **求 $\alpha$ 的范围**：令 $t=\sqrt{x_1-1}\ge 0$，则 $x_1=t^2+1$，
   $$\tan\alpha=\frac{t}{t^2+1}\in\left[0,\,\frac{1}{2}\right]$$
   （当 $t=1$ 即 $x_1=2$ 时取最大值 $\dfrac{1}{2}$），故 $\alpha\in\left[0,\,\arctan\dfrac{1}{2}\right]$。
2. **求 $\beta$ 的范围**：
   - 当 $x_2\le 0$ 时，$B$ 在第二象限或 $+y$ 轴上，$\beta\in\left[\dfrac{\pi}{2},\,\pi\right)$（且 $x_2\to-\infty$ 时 $\beta\to\pi$）；
   - 当 $x_2>0$ 时，$\tan\beta=\dfrac{ae^{x_2}}{x_2}$。令 $h(x)=\dfrac{e^x}{x}\ (x>0)$，$h'(x)=\dfrac{(x-1)e^x}{x^2}$，在 $x=1$ 处取最小值 $e$，故 $\tan\beta\ge ae$。
   综上，$\beta\in[\arctan(ae),\,\pi)$。

由于 $\alpha<\dfrac{\pi}{4}$，只能 $\beta-\alpha=\dfrac{\pi}{4}$。$\alpha$ 与 $\beta$ 取值独立，故 $\beta-\alpha$ 的取值范围为 $\left[\arctan(ae)-\arctan\dfrac{1}{2},\,\pi\right)$。要使 $\dfrac{\pi}{4}$ 落在该区间内，充要条件为：

$$\arctan(ae)-\arctan\frac{1}{2}\le\frac{\pi}{4}\iff\arctan(ae)\le\frac{\pi}{4}+\arctan\frac{1}{2}$$

因 $\dfrac{\pi}{4}+\arctan\dfrac{1}{2}<\dfrac{\pi}{2}$，两边取正切得：

$$ae\le\tan\left(\frac{\pi}{4}+\arctan\frac{1}{2}\right)=\frac{1+\frac{1}{2}}{1-\frac{1}{2}}=3\implies a\in\boxed{\left(0,\,\frac{3}{e}\right]}$$

#### 数形结合

- 曲线 $y=\sqrt{x-1}$ 过 $(1,0)$，过原点作其切线，由 $\dfrac{\sqrt{x-1}}{x}\le\dfrac{1}{2}$（切点 $(2,1)$）知射线 $OA$ 扫过从 $+x$ 轴到斜率 $\dfrac{1}{2}$ 的扇形区域，最大倾斜角 $\alpha_{\max}=\arctan\dfrac{1}{2}$。
- 曲线 $y=ae^x\ (a>0)$ 位于 $x$ 轴上方，过原点作其切线，设切点 $(x_0,ae^{x_0})$，则 $ae^{x_0}=\dfrac{ae^{x_0}}{x_0}\implies x_0=1$，最小倾斜角 $\beta_{\min}=\arctan(ae)$；当 $x\to-\infty$ 时射线 $OB$ 趋近 $-x$ 轴（$\beta\to\pi$）。
- 要使两射线夹角能取到 $45^\circ$，只需最小夹角 $\beta_{\min}-\alpha_{\max}\le 45^\circ$，即 $\tan\beta_{\min}\le\tan(45^\circ+\alpha_{\max})=\dfrac{1+\frac{1}{2}}{1-\frac{1}{2}}=3$，故 $0<a\le\dfrac{3}{e}$。

![第9题临界夹角示意图](q9-bazhou-2026.svg)
