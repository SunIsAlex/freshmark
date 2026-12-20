---
title: "2025 CNU Affiliated High School Grade 12 December Physics Exam: Complete Solutions & PDF Errata"
date: "2026-12-20"
summary: "Independent derivations and numerical/dimensional verification of all 19 problems from the 2025 Capital Normal University Affiliated High School December Grade 12 physics exam, correcting errors in the original PDF key for Questions 8, 16(1), and 19, with KaTeX-rendered diagrams."
lang: "en"
tags: ["Physics", "Grade 12", "Monthly Exam", "Electromagnetism", "Solutions"]
categories: ["Physics"]
featured: false
draft: false
---

> **Errata Note**: This article presents independent step-by-step derivations and numerical/dimensional checks for all 19 problems in the *2025 Beijing Capital Normal University Affiliated High School Grade 12 December Physics Exam* PDF (16 pages total: questions on pp. 1–9, original reference key on pp. 10–16). **The original PDF contains 3 substantive answer-key errors, 1 ungiven-variable error, 1 plot-labeling error, and several minor formatting/typographical flaws.**

---

## 1. Summary of Errata in the Original PDF

| Question | Issue Type | Original PDF | Correct Result / Notes |
| :--- | :--- | :--- | :--- |
| **Q8** | **Substantive answer-key error** | Key lists `BCD` | Should be **`BC`**. As the test charge $-q$ moves from $C \to A$ toward $+Q$, both the electrostatic force and acceleration increase, making the $v$–$t$ curve convex (curving upward). Its average velocity is $\bar{v} \approx 0.330\,v_A < \dfrac{v_A}{2}$, so option D is false. |
| **Q16 (1)** | **Retains ungiven variable** | $\dfrac{\pi m}{3qB}$ | The stem only gives $m, v, B, d$, and deflection angle $60^\circ$ — **charge $q$ is not given** (part (2) asks for $q/m$). Expressed strictly in terms of given quantities, **$t = \dfrac{2\sqrt{3}\pi d}{9v}$**. |
| **Q19 (1)** | **Substantive error (self-contradictory)** | Answer key gives $\dfrac{\sqrt{2}}{2}d_0$ | Should be **$d_m = 0.5\,d_0$** (i.e., $\dfrac{d_0}{2}$). The PDF's own worked solution on p. 16 derives $0.5\,d_0$; the answer key appears copied from a variant where $\eta = 50\%$ at $d = d_0$. |
| **Q19 (2)** | **Substantive error (self-contradictory)** | Answer key gives $0.5\left(\dfrac{d_0}{d}\right)^2$ | Should be **$\eta = 0.25\left(\dfrac{d_0}{d}\right)^2 = \dfrac{d_0^2}{4d^2}$**. Consistent with the PDF's worked solution on p. 16. |
| **Q19 (3)** | **Plot-labeling error** | Peak labeled $nmbdv_0$, plus extra tick $0.25\,nmbv_0\frac{d_0}{d}$ | The piecewise formula is correct, but the vertical peak is a constant and should be labeled **$0.5\,nmbd_0v_0$** (not in terms of variable $d$). The extra tick $0.25\,nmbv_0\dfrac{d_0}{d}$ is erroneous (the known point at $d=d_0$ has constant value $0.25\,nmbd_0v_0$). See the corrected diagram below. |
| Q1 | Font glyph issue | Multiplication dot `·` in B, C, D rendered as `?` | Should be $\mathrm{T\cdot m}$, $\dfrac{\mathrm{kg\cdot m}}{\mathrm{A\cdot s^2}}$, and $\dfrac{\mathrm{kg\cdot m^2}}{\mathrm{A\cdot s^2}}$. Answer `AD` is correct. |
| Q13 (2) | Dimensional/rounding/typo issues | Writes $Q=42.3\times 10^{-3}\,\mathrm{A}\times 1\,\mathrm{s}$; uses rounded $0.042/9$; Chinese typo “于” instead of “与” | Should write $Q = 42.3\times 10^{-3}\,\mathrm{A\cdot s} = 4.23\times 10^{-2}\,\mathrm{C} \approx 0.042\,\mathrm{C}$, and compute $C$ from the unrounded value $\dfrac{0.0423}{9.0} = 4.7\times 10^{-3}\,\mathrm{F}$. All final blank answers are correct. |
| Q18 (3) | Vestigial stem condition | States “($\theta$ is in radians)” | Only $\cos^2\theta$ appears in the final result, so units of $\theta$ do not affect the answer (likely left over from an earlier version asking for travel time or arc length). |

---

## 2. Quick Answer Key

### Part I (Multiple-Choice, One or More Correct; 3 pts each, 36 pts total)

| Question | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Correct Answer | AD | C | D | AD | AB | BC | D | **BC** | AD | CD | B | D |
| Original PDF | AD | C | D | AD | AB | BC | D | ~~BCD~~ | AD | CD | B | D |

### Part II (Experiment & Free-Response; 7 problems, 64 pts total)

- **13.** (1) `B`; (2) a. $0.042$ (or $4.2\times 10^{-2}$), $9.0$, $4.7\times 10^{-3}$; b. `c`
- **14.** (1) $50\,\mathrm{V/m}$; (2) $250\,\mathrm{V}$; (3) $2\times 10^{-6}\,\mathrm{J}$
- **15.** (1) $\dfrac{qB_2 R}{m}$; (2) $\dfrac{qB_2^2 R^2}{2m}$; (3) $\dfrac{mU_2}{dqB_2 R}$
- **16.** (1) **$\dfrac{2\sqrt{3}\pi d}{9v}$** (original PDF erroneously keeps ungiven $q$); (2) $\dfrac{\sqrt{3}v}{2Bd}$; (3) $mv$
- **17.** (1) $\dfrac{0.8\,mgL}{q}$ (or $\dfrac{4mgL}{5q}$); (2) $\dfrac{mg}{2q}$; (3) $0.5\,mg$
- **18.** (1) $\dfrac{mv_0}{qB}(1-\sin\alpha)$; (2) $\dfrac{qB\sqrt{v_0^2+\frac{2qEd}{m}}-qE}{m}$; (3) $\dfrac{1}{2}mv_0^2 - \dfrac{mE^2\cos^2\theta}{2B^2}$
- **19.** (1) **$0.5\,d_0$** (original PDF key: $\dfrac{\sqrt{2}}{2}d_0$); (2) **$0.25\left(\dfrac{d_0}{d}\right)^2$** (original PDF key: $0.5\left(\dfrac{d_0}{d}\right)^2$); (3) $\dfrac{\Delta M}{\Delta t} = nmbv_0 d$ for $0 < d \le 0.5\,d_0$, and $\dfrac{\Delta M}{\Delta t} = 0.25\,nmbv_0 \dfrac{d_0^2}{d}$ for $d > 0.5\,d_0$ (see corrected graph)

---

## 3. Part I — Detailed Solutions

### Question 1 (Answer: AD)

> Typography note: In the original PDF, the multiplication dot `·` in options B, C, and D renders as `?`.

- From magnetic flux $\Phi = BS$, the SI unit is the weber: $\mathrm{Wb} = \mathrm{T\cdot m^2}$. Thus **A is correct** and B ($\mathrm{T\cdot m}$) is **incorrect**.
- From the Ampère force law $F = BIL$, the unit of magnetic field $B$ is:
  $$[B] = \frac{\mathrm{N}}{\mathrm{A\cdot m}} = \frac{\mathrm{kg\cdot m/s^2}}{\mathrm{A\cdot m}} = \frac{\mathrm{kg}}{\mathrm{A\cdot s^2}}$$
- Therefore, the base SI unit of magnetic flux is:
  $$[\Phi] = [B]\cdot \mathrm{m^2} = \frac{\mathrm{kg\cdot m^2}}{\mathrm{A\cdot s^2}}$$
  (Cross-check: $\mathrm{Wb} = \mathrm{V\cdot s} = \dfrac{\mathrm{J}}{\mathrm{C}}\cdot \mathrm{s} = \dfrac{\mathrm{kg\cdot m^2/s^2}}{\mathrm{A\cdot s}}\cdot\mathrm{s} = \dfrac{\mathrm{kg\cdot m^2}}{\mathrm{A\cdot s^2}}$.)
- Thus C is **incorrect** and **D is correct**.

---

### Question 2 (Answer: C)

- **A is false**: When positively charged C approaches A, electrostatic induction pulls free electrons to A, so **A is negatively charged and B is positively charged**.
- **B is false**: At electrostatic equilibrium, the net electric field everywhere inside the conductor is zero: $E_A = E_B = 0$.
- **C is true**: Because A and B remain in contact, removing C lets the equal and opposite induced charges neutralize completely; both metal foils collapse.
- **D is false**: Grounding the right end of B puts A, B, and Earth at the same potential ($\varphi_A = \varphi_B = 0$).

---

### Question 3 (Answer: D)

- **A is false**: The electric field is an objectively existing form of matter. It is *electric field lines* that are artificial conceptual aids.
- **B is false**: Objects in complete weightlessness still experience Earth's gravity — gravity supplies the centripetal force for uniform circular orbit.
- **C is false**: During electrostatic shielding, the *external* field inside the cavity is **not** zero; instead, induced surface charges generate an internal field $\vec{E}'$ that cancels the external field $\vec{E}_0$ everywhere inside: $\vec{E}_0 + \vec{E}' = \vec{0}$.
- **D is true**: For a hollow conductor in electrostatic equilibrium under an external field (with no charge inside the cavity), the net electric field everywhere inside is zero.

---

### Question 4 (Answer: AD)

Checking the battery symbol in the diagram: **the long line (positive terminal) is on the left, and the short line (negative terminal) is on the right**. Hence:

- The movable diaphragm (left plate) is **positively charged**, and the fixed electrode (right plate) is **negatively charged**.
- The capacitor stays connected to the constant DC supply, so its steady-state voltage $U$ remains constant (during the instant $d$ increases and $C$ drops, $U_C = \dfrac{Q}{C}$ momentarily tends to rise *above* the battery emf, driving charge back into the battery — it does not drop below $U$).

When the diaphragm moves **left**:

- **A is true**: Plate separation $d$ increases, so $C = \dfrac{\varepsilon S}{4\pi k d}$ decreases.
- **B is false**: Capacitor voltage does not decrease.
- **C is false**: From $Q = CU$ with constant $U$ and decreasing $C$, the stored charge $Q$ decreases (discharging).
- **D is true**: Positive charge leaves the left plate (diaphragm) and flows through resistor $R$ **from left to right** back into the positive terminal of the battery.

---

### Question 5 (Answer: AB)

Checking the battery symbol in the top circuit: **the long line (`+`) is on the right, and the short line (`-`) is on the left**. Current flows from $b$ to $a$ along rod $ab$. Viewed from the right side (looking from $b$ toward $a$), current points **into the page** ($\otimes$), matching all four side-view diagrams.

Define $+x$ right, $+y$ up, $+z$ out of the page, so the current direction is $\hat{L} = -\hat{z}$. By $\vec{F} = I\vec{L}\times\vec{B}$ (or the left-hand rule):

- **A is true**: $\vec{B} = +B\hat{y}$ (up) $\implies \vec{F}_A$ points **horizontally right**. Along the incline, $F_A\cos\theta$ pulls up-slope against $mg\sin\theta$ down-slope; when $F_A = mg\tan\theta$, $f = 0$ (with normal force $N = mg\cos\theta + F_A\sin\theta > 0$).
- **B is true**: $\vec{B} = -B\hat{x}$ (left) $\implies \vec{F}_A$ points **vertically up**. When $F_A = mg$, the rod balances directly with $N = 0$ and $f = 0$.
- **C is false**: $\vec{B} = +B\hat{x}$ (right) $\implies \vec{F}_A$ points **vertically down**, adding to gravity's down-slope component; upward friction is required.
- **D is false**: $\vec{B} = -B\hat{y}$ (down) $\implies \vec{F}_A$ points **horizontally left**, whose down-slope component also adds to gravity; friction cannot be zero.

---

### Question 6 (Answer: BC)

Two **identical** charged particles (same $m$, $q$, and sign) enter the same uniform magnetic field ($\otimes$) perpendicularly:

- **A is false**: The sense of circular rotation depends only on charge sign and field direction, not velocity direction. If positive, both curve **counter-clockwise**; if negative, both curve **clockwise**.
- **B is true**: Angular velocity $\omega = \dfrac{v}{r} = \dfrac{qB}{m}$ is identical for both.
- **C is true**: Period $T = \dfrac{2\pi m}{qB}$ is identical, so equivalent current $I = \dfrac{q}{T} = \dfrac{q^2 B}{2\pi m}$ is equal.
- **D is false**: After **one full period**, each particle returns to its initial velocity vector ($\Delta\vec{p} = \vec{0}$). By the impulse-momentum theorem, the net Lorentz impulse $\vec{I}_L = \Delta\vec{p} = \vec{0}$ for both.

---

### Question 7 (Answer: D)

Regardless of the sign of charge, the ball undergoes uniform horizontal acceleration $a_x = \dfrac{qE}{m} \ne 0$ and vertical acceleration $-g$ from initial velocity $(0, v_0)$.

- Time to peak: $t_1 = \dfrac{v_0}{g}$; time to return to launch height $N$: $t_N = \dfrac{2v_0}{g} = 2t_1$.
- **A is false**: Speed squared $v^2(t) = (a_x t)^2 + (v_0 - gt)^2$ reaches its minimum at $t_{\min} = \dfrac{gv_0}{a_x^2 + g^2} < \dfrac{v_0}{g} = t_1$ (**before** the highest point, when $\vec{v} \perp \vec{F}_{\text{net}}$).
- **B is false**: From $M$ to $N$, gravity does zero work, while the electric force does strictly positive work $W_E = qE x_N = \dfrac{1}{2}m(a_x t_N)^2 > 0$, so $E_{kN} > E_{kM}$.
- **C is false**: Starting from zero horizontal velocity, the ratio of horizontal displacements in consecutive equal intervals $t_1$ is $x_1 : x_2 = 1 : 3$, so electric work during descent is **3 times** that during ascent.
- **D is true**: The net force $\vec{F}_{\text{net}} = m\vec{g} + q\vec{E}$ is constant and the ascent and descent times are equal ($t_1 = t_2 = \dfrac{v_0}{g}$). Hence $\Delta\vec{p}_1 = \vec{F}_{\text{net}} t_1 = \vec{F}_{\text{net}} t_2 = \Delta\vec{p}_2$ in both magnitude and direction.

---

### Question 8 (Answer: **BC** | Original PDF erroneously lists BCD)

Let $r_A = r,\; r_B = 2r,\; r_C = 3r$ around the fixed positive charge $+Q$.

- **A is false**: From $E = \dfrac{kQ}{r^2}$,
  $$E_A : E_B : E_C = \frac{1}{1^2} : \frac{1}{2^2} : \frac{1}{3^2} = 36 : 9 : 4 \neq 9 : 4 : 1$$
- **B is true**: From $\varphi = \dfrac{kQ}{r}$,
  $$\varphi_A - \varphi_C = \frac{2kQ}{3r}, \qquad 2(\varphi_B - \varphi_C) = 2\left(\frac{kQ}{2r} - \frac{kQ}{3r}\right) = \frac{kQ}{3r}$$
  Hence $\varphi_A - \varphi_C > 2(\varphi_B - \varphi_C)$.
- **C is true**: Along field lines, $\varphi_A > \varphi_B > \varphi_C$. For the negative test charge ($-q < 0$), $E_p = -q\varphi$ yields $E_{pA} < E_{pB} < E_{pC}$ (equivalently, the electrostatic force does positive work, decreasing potential energy).
- **D is false (PDF error)**: As $-q$ accelerates from rest at $C$ toward $+Q$ at $A$, distance $r$ shrinks, so Coulomb force $F = \dfrac{kQq}{r^2}$ and acceleration $a = \dfrac{kQq}{mr^2}$ **strictly increase**. Therefore, the $v$–$t$ curve is **convex (curves upward)** and lies strictly below the straight line connecting $(0,0)$ to $(T, v_A)$:
  $$s = \int_0^T v\,\mathrm{d}t < \frac{1}{2}v_A T \implies \bar{v} = \frac{s}{T} < \frac{v_A}{2}$$
  **Numerical check**: Setting dimensionless units with $r: 3 \to 1$, $v(r) = \sqrt{2(r^{-1} - 3^{-1})}$ gives $v_A = \dfrac{2}{\sqrt{3}} \approx 1.1547$, total transit time $T = \int_1^3 \dfrac{\mathrm{d}r}{v(r)} \approx 5.2421$, and:
  $$\bar{v} = \frac{2}{T} \approx 0.3815 \approx 0.330\,v_A < 0.5\,v_A \qquad \left(\frac{\bar{v}}{v_A/2} \approx 0.661\right)$$

![Q8 (D) v–t curve comparison for test charge -q moving from C to A](q8_vt_comparison.en.png)

---

### Question 9 (Answer: AD)

Both particle types share charge-to-mass ratio $k = \dfrac{q}{m}$, enter with zero initial velocity, and start midway between the plates (distance $\dfrac{d}{2}$ from each).

- **A is true**: Positively charged type-$a$ particles deflect right, so the electric field points right; hence the **left plate is positive** and the right plate is negative.
- **B is false**: With **zero initial velocity** under constant gravity plus constant electric force, the particles undergo **uniformly accelerated straight-line motion**, not projectile-like parabolic motion.
- **C is false**: Vertical fall time satisfies $L = \dfrac{1}{2}gt^2 \implies t^2 = \dfrac{2L}{g}$. Maximum horizontal deflection without hitting a plate is $\dfrac{d}{2}$:
  $$\frac{d}{2} = \frac{1}{2}a_x t^2 = \frac{1}{2}\left(\frac{kU}{d}\right)\left(\frac{2L}{g}\right) = \frac{kUL}{gd} \implies U = \frac{gd^2}{2kL}$$
  Option C places $k$ in the numerator (dimensionally incorrect as well).
- **D is true**: By the work-energy theorem across the entire drop, gravity does work $mg(L+H)$ and the electric force does work $W_E = qE\cdot\dfrac{d}{2} = \dfrac{qU}{2} = \dfrac{mgd^2}{4L}$:
  $$\frac{1}{2}mv^2 = mg(L+H) + \frac{mgd^2}{4L} \implies v = \sqrt{2g(L+H) + \frac{gd^2}{2L}}$$

---

### Question 10 (Answer: CD)

Conducting fluid flows right ($\vec{v} = +v\hat{x}$) through a magnetic field into the page ($\vec{B} = -B\hat{z}$).

- **A is false**: Positive ions experience an **upward** Lorentz force $\vec{F}_+ = q\vec{v}\times\vec{B}$ toward $M$, while negative ions move toward $N$; hence **$\varphi_M > \varphi_N$**.
- **Steady state**: For tube inner diameter $D$, force balance gives $q\dfrac{U}{D} = qvB \implies U = BDv$. Substituting flow rate $Q = vS = v\cdot\dfrac{\pi D^2}{4} \implies v = \dfrac{4Q}{\pi D^2}$ yields:
  $$U = \frac{4BQ}{\pi D}$$
- **B is false**: $U$ is independent of ion concentration.
- **C is true**: $U \propto Q$, so greater flow rate produces a larger voltage.
- **D is true**: Doubling both $Q$ and $D$ gives $U' = \dfrac{4B(2Q)}{\pi(2D)} = U$, unchanged.

---

### Question 11 (Answer: B)

Both $\vec{E}$ and $\vec{B}$ point horizontally right. Decompose the positive ion's velocity into parallel ($v_1$) and perpendicular ($v_2$) components:

- **Parallel axis**: No Lorentz force; constant electric force $qE$ produces constant acceleration $a_1 = \dfrac{qE}{m}$, so $v_1$ grows linearly with time.
- **Perpendicular plane**: No electric force; the Lorentz force drives uniform circular motion with constant speed $v_2$ and constant centripetal acceleration magnitude $a_2 = \dfrac{qv_2 B}{m}$.
- **A is false**: $F_B = qv_2 B$ stays constant in magnitude (only its direction rotates).
- **B is true**: Since $\vec{a}_1 \perp \vec{a}_2$, the total acceleration magnitude
  $$a = \sqrt{a_1^2 + a_2^2} = \sqrt{\left(\frac{qE}{m}\right)^2 + \left(\frac{qv_2 B}{m}\right)^2}$$
  remains constant.
- **C is false**: Instantaneous electric power $P = qEv_1$ increases as $v_1$ increases.
- **D is false**: $\tan\theta = \dfrac{v_2}{v_1}$ decreases because $v_2$ is constant while $v_1$ increases, so $\theta$ **decreases**.

---

### Question 12 (Answer: D)

From Figure 2: $y_{\max} = 5y_0$ at $t = t_0$, and $y_{\min} = y_0$ at $t = 4t_0$.

- Equilibrium coordinate: $y_c = \dfrac{5y_0 + y_0}{2} = 3y_0$; **amplitude** (orbit radius): $A = R = \dfrac{5y_0 - y_0}{2} = 2y_0$.
- Half-period: $\dfrac{T}{2} = 4t_0 - t_0 = 3t_0 \implies$ **period** $T = 6t_0$, angular frequency $\omega = \dfrac{2\pi}{T} = \dfrac{\pi}{3t_0}$.
- **A is false**: Amplitude is $2y_0$ ($4y_0$ is the full diameter / peak-to-peak swing).
- **B is false**: The midpoint between peak ($t_0$) and trough ($4t_0$) is $t = 2.5t_0$ (equilibrium, max speed), so during $2t_0 \sim 3t_0$ the speed **first increases, then decreases**.
- **C is false**: From $T = \dfrac{2\pi m}{qB}$, we get $B = \dfrac{2\pi m}{q(6t_0)} = \dfrac{\pi m}{3qt_0}$ — option C is off by a factor of $2$.
- **D is true**: Maximum projection speed is $v_{\max} = \omega A = \dfrac{\pi}{3t_0}\cdot 2y_0 = \dfrac{2\pi y_0}{3t_0}$.

---

## 4. Part II — Detailed Solutions

### Question 13 (Experiment)

**(1) Answer: `B`**

- Capacitance $C$ is an intrinsic geometric/dielectric property independent of charge state (A and D are false).
- Charging a phone battery means the supercapacitor is **discharging**: charge $Q$ drops and stored energy $E = \dfrac{Q^2}{2C}$ decreases (**B is true**, C is false).

**(2) Answers: a. $0.042$ (or $4.2\times 10^{-2}$), $9.0$, $4.7\times 10^{-3}$; b. `c`**

- **Charge released**: The area under the $I$–$t$ curve equals total discharged charge:
  $$Q = 42.3\,\mathrm{mA\cdot s} = 42.3\times 10^{-3}\,\mathrm{C} = 0.0423\,\mathrm{C} \approx 0.042\,\mathrm{C}$$
  > Errata note: The PDF solution writes $Q = 42.3\times 10^{-3}\,\mathrm{A}\times 1\,\mathrm{s}$, introducing an extraneous factor of $1\,\mathrm{s}$ (dimensionally flawed).
- **Maximum voltage**: At $t = 0$, $I_0 = 90\,\mathrm{mA} = 0.090\,\mathrm{A}$ (ideal current sensor assumed):
  $$U_{\max} = I_0 R_0 = 0.090 \times 100\,\mathrm{V} = 9.0\,\mathrm{V}$$
- **Capacitance $C$** (computed from unrounded $Q$):
  $$C = \frac{Q}{U_{\max}} = \frac{0.0423}{9.0}\,\mathrm{F} = 4.7\times 10^{-3}\,\mathrm{F}$$
  (Using rounded $0.042/9.0 \approx 4.67\times 10^{-3}\,\mathrm{F}$ also rounds to $4.7\times 10^{-3}\,\mathrm{F}$ to two significant figures.)
- **Replacing resistor with $R_1 = 180\,\Omega$**: Initial voltage stays $9.0\,\mathrm{V}$, so peak current drops to $I_0' = \dfrac{9.0}{180} = 50\,\mathrm{mA} < 90\,\mathrm{mA}$ and decay slows ($\tau = R_1 C$ increases) while enclosed area stays unchanged — matching curve **`c`**.

---

### Question 14

**(1)** Segment $ab$ lies along the field lines, so $W_1 = qEd_{ab}$:

$$E = \frac{W_1}{qd_{ab}} = \frac{1.2\times 10^{-5}}{4\times 10^{-8}\times 6}\,\mathrm{V/m} = 50\,\mathrm{V/m}$$

**(2)** Segment $bc$ makes angle $60^\circ$ with the field lines:

$$U_{bc} = Ed_{bc}\cos 60^\circ = 50\times 10\times 0.5\,\mathrm{V} = 250\,\mathrm{V}$$

**(3)** From $U_{bc} = \varphi_b - \varphi_c$, we obtain $\varphi_c = 300 - 250 = 50\,\mathrm{V}$, so:

$$E_p = q\varphi_c = 4\times 10^{-8}\times 50\,\mathrm{J} = 2\times 10^{-6}\,\mathrm{J}$$

---

### Question 15

**(1)** In deflector C, the Lorentz force supplies the centripetal force:

$$qvB_2 = m\frac{v^2}{R} \implies v = \frac{qB_2 R}{m}$$

**(2)** Assuming acceleration from rest in stage A, the work-energy theorem gives:

$$qU_1 = \frac{1}{2}mv^2 = \frac{q^2 B_2^2 R^2}{2m} \implies U_1 = \frac{qB_2^2 R^2}{2m}$$

**(3)** For straight-line motion through velocity selector B, Lorentz and electric forces balance:

$$qvB_1 = q\frac{U_2}{d} \implies B_1 = \frac{U_2}{vd} = \frac{mU_2}{dqB_2 R}$$

*(Note: Moving downward in an inward field $B_1$, the positive ion feels a rightward magnetic force, so the selector electric field must point left — the right plate is at higher potential than the left plate.)*

---

### Question 16 (PDF part (1) retains ungiven variable $q$)

Entering perpendicular to the left boundary and exiting deflected by $60^\circ$, the circular arc subtends central angle $\theta = 60^\circ = \dfrac{\pi}{3}$. From geometry:

$$d = r\sin 60^\circ = \frac{\sqrt{3}}{2}r \implies r = \frac{2d}{\sqrt{3}} = \frac{2\sqrt{3}}{3}d$$

**(1) Transit time in the magnetic field (strictly in given variables)**

$$t = \frac{\widehat{s}}{v} = \frac{r\theta}{v} = \frac{\frac{2\sqrt{3}}{3}d \cdot \frac{\pi}{3}}{v} = \frac{2\sqrt{3}\pi d}{9v}$$

> Errata note: The PDF writes $t = \dfrac{\pi m}{3qB}$, but **charge $q$ is never given** in the problem statement (and part (2) asks for $q/m$). Although substituting $\dfrac{q}{m} = \dfrac{\sqrt{3}v}{2Bd}$ reproduces $\dfrac{2\sqrt{3}\pi d}{9v}$, standard solution form should not leave ungiven $q$ in the final answer.

**(2) Charge-to-mass ratio**

From $qvB = m\dfrac{v^2}{r}$ and $r = \dfrac{2d}{\sqrt{3}}$:

$$\frac{q}{m} = \frac{v}{Br} = \frac{\sqrt{3}v}{2Bd}$$

**(3) Magnitude of Lorentz impulse**

Only the Lorentz force acts; initial and final momenta both have magnitude $mv$ separated by $60^\circ$, forming an equilateral triangle with $\Delta\vec{p}$:

$$I = |\Delta\vec{p}| = 2mv\sin\frac{60^\circ}{2} = 2mv\sin 30^\circ = mv$$

---

### Question 17

**(1)** Released from rest at $A$ (level with $O$) and momentarily stopping at $P$, the work-energy theorem gives:

$$mgL\cos\theta + qU_{AP} = 0 \implies U_{AP} = -\frac{mgL\cos 37^\circ}{q} = -\frac{0.8\,mgL}{q}$$

Thus:

$$U_{PA} = -U_{AP} = \frac{0.8\,mgL}{q}\left(=\frac{4mgL}{5q}\right)$$

**(2)** Horizontal distance along the field lines is $d = L + L\sin 37^\circ = 1.6\,L$:

$$E = \frac{U_{PA}}{d} = \frac{0.8\,mgL/q}{1.6\,L} = \frac{mg}{2q}$$

**(3)** At $P$, instantaneous speed is $0$, so centripetal acceleration is $0$. Balancing radial forces (positive toward $O$):

$$T + qE\sin\theta - mg\cos\theta = 0 \implies T = mg\cos 37^\circ - qE\sin 37^\circ = 0.80\,mg - 0.5\,mg\times 0.60 = 0.5\,mg$$

---

### Question 18

**(1)** Above the $x$-axis ($y > 0$), only the magnetic force acts, giving circular motion of radius $R = \dfrac{mv_0}{qB}$. Leaving $P(0, y)$ at angle $\alpha$ right of the $-y$-axis, the initial force points at angle $\alpha$ above $+x$, placing the center at $(R\cos\alpha,\; y + R\sin\alpha)$. Tangency to the $x$-axis requires:

$$y + R\sin\alpha = R \implies y = R(1 - \sin\alpha) = \frac{mv_0}{qB}(1 - \sin\alpha)$$

**(2)** No work is done in $y > 0$, so the particle enters the fourth quadrant at speed $v_0$. At the lowest point $Q$ (distance $d$ below the $x$-axis), $v_y = 0$ and velocity $v_1$ points horizontally right. By the work-energy theorem from $P$ to $Q$:

$$qEd = \frac{1}{2}mv_1^2 - \frac{1}{2}mv_0^2 \implies v_1 = \sqrt{v_0^2 + \frac{2qEd}{m}}$$

At $Q$, $qv_1 B$ points up and $qE$ points down (since $Q$ is the minimum of $y$, $a_y \ge 0$):

$$qv_1 B - qE = ma \implies a = \frac{qB\sqrt{v_0^2 + \frac{2qEd}{m}} - qE}{m}$$

**(3)** In the fourth quadrant, the particle moves at constant velocity $\vec{v}_2$ directed at angle $\theta$ below $+x$. Three forces balance: electric force $qE$ downward, air drag $f$ opposite $\vec{v}_2$ (up-left), and Lorentz force $qv_2 B$ perpendicular to $\vec{v}_2$ (up-right). Projecting perpendicular to $\vec{v}_2$ eliminates drag:

$$qv_2 B = qE\cos\theta \implies v_2 = \frac{E\cos\theta}{B}$$

*(Along $\vec{v}_2$, $f = qE\sin\theta > 0$, fully consistent.)*

Because the path from $P$ to $M$ stays in the field-free electric region ($y \ge 0$) and the Lorentz force does zero work, the work-energy theorem gives:

$$-W = \frac{1}{2}mv_2^2 - \frac{1}{2}mv_0^2 \implies W = \frac{1}{2}mv_0^2 - \frac{mE^2\cos^2\theta}{2B^2}$$

---

### Question 19 (Multiple errors in PDF answer key and plot)

Let the constant DC voltage across the plates be $U$. For any spacing $d$, horizontal transit time is $t = \dfrac{L}{v_0}$ and downward acceleration is $a = \dfrac{qU}{md}$, yielding maximum vertical deflection:

$$y_{\max}(d) = \frac{1}{2}at^2 = \frac{qUL^2}{2mv_0^2}\cdot\frac{1}{d} = \frac{K}{d}$$

where $K \equiv \dfrac{qUL^2}{2mv_0^2}$ is independent of $d$.

Given $\eta = 25\%$ at $d = d_0$ (i.e., $y_{\max}(d_0) = 0.25\,d_0$):

$$\frac{K}{d_0} = 0.25\,d_0 \implies K = 0.25\,d_0^2 = \frac{d_0^2}{4}$$

**(1) Maximum spacing $d_m$ for $100\%$ collection efficiency**

Exact full collection requires $y_{\max}(d_m) = d_m$:

$$\frac{K}{d_m} = d_m \implies d_m^2 = K = 0.25\,d_0^2 \implies d_m = 0.5\,d_0\left(=\frac{d_0}{2}\right)$$

> Check: Halving the gap to $0.5\,d_0$ doubles $E$ and doubles the vertical deflection from $0.25\,d_0$ to $0.5\,d_0$, matching the entire spacing ($100\%$ capture). The original PDF key erroneously states $\dfrac{\sqrt{2}}{2}d_0$ (contradicting its own solution on p. 16).

**(2) Collection efficiency $\eta(d)$ for $d > d_m$**

Here $y_{\max}(d) = \dfrac{K}{d} < d$, so only dust entering within distance $y_{\max}(d)$ of the lower plate is captured:

$$\eta = \frac{y_{\max}(d)}{d} = \frac{K}{d^2} = 0.25\left(\frac{d_0}{d}\right)^2 = \frac{d_0^2}{4d^2}$$

> Check: $\eta(0.5\,d_0) = 1$ and $\eta(d_0) = 0.25$. The original PDF key erroneously states $0.5\left(\dfrac{d_0}{d}\right)^2$.

**(3) Mass collection rate $\dfrac{\Delta M}{\Delta t}$ vs. $d$ and graph**

Dust enters the channel at total mass rate $\dfrac{\Delta M_{\text{in}}}{\Delta t} = nmbdv_0$, so $\dfrac{\Delta M}{\Delta t} = \eta\,nmbdv_0$:

$$\frac{\Delta M}{\Delta t} = \begin{cases} nmbv_0 d, & 0 < d \le 0.5\,d_0 \\[6pt] 0.25\,nmbv_0 \dfrac{d_0^2}{d}, & d > 0.5\,d_0 \end{cases}$$

- For $0 < d \le 0.5\,d_0$: linear rise from an open circle at the origin, peaking at **$\left(d_m = 0.5\,d_0,\; 0.5\,nmbd_0v_0\right)$**.
- For $d > 0.5\,d_0$: inverse-proportion decay passing through the given point **$\left(d_0,\; 0.25\,nmbd_0v_0\right)$** and approaching $0$ asymptotically as $d \to \infty$.

![Q19 (3) Dust collection rate ΔM/Δt vs. plate spacing d](q19_rate_graph.en.png)
