---
title: "2025 CNU Affiliated High School Grade 12 December Physics Exam: Problems, Solutions & PDF Errata"
date: "2026-12-20"
summary: "Complete English translation of all 19 problem statements with original figures from the 2025 Capital Normal University Affiliated High School December Grade 12 physics exam, paired with independent derivations, PDF errata (Questions 8, 16(1), 19), and KaTeX-rendered diagrams."
lang: "en"
tags: ["Physics", "Grade 12", "Monthly Exam", "Electromagnetism", "Solutions"]
categories: ["Physics"]
featured: false
draft: false
---

> **Errata Note**: This article includes all 19 translated problem statements, options, and original exam figures from the *2025 Beijing Capital Normal University Affiliated High School Grade 12 December Physics Exam* PDF (16 pages total: questions on pp. 1–9, original reference key on pp. 10–16), together with independent step-by-step derivations and numerical/dimensional checks. **The original PDF contains 3 substantive answer-key errors, 1 ungiven-variable error, 1 plot-labeling error, and several minor formatting/typographical flaws.**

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

## 3. Part I — Problems & Detailed Solutions

> This part contains 12 questions (3 points each, 36 points total). Each question has either one or multiple correct options. Full credit (3 pts) for selecting all correct options, partial credit (2 pts) for selecting a strict subset of correct options with no wrong ones, and 0 pts for any incorrect or blank response.

### Question 1

> **Problem**: Which of the following are units of magnetic flux? (　　)
>
> A. $\mathrm{Wb}$
> B. $\mathrm{T\cdot m}$
> C. $\dfrac{\mathrm{kg\cdot m}}{\mathrm{A\cdot s^2}}$
> D. $\dfrac{\mathrm{kg\cdot m^2}}{\mathrm{A\cdot s^2}}$
>
> *(Typography note: In the original PDF, the multiplication dot `·` in options B, C, and D renders as `?`.)*

**Answer: AD**

**Solution**:

- From magnetic flux $\Phi = BS$, the SI unit is the weber: $\mathrm{Wb} = \mathrm{T\cdot m^2}$. Thus **A is correct** and B ($\mathrm{T\cdot m}$) is **incorrect**.
- From the Ampère force law $F = BIL$, the unit of magnetic field $B$ is:
  $$[B] = \frac{\mathrm{N}}{\mathrm{A\cdot m}} = \frac{\mathrm{kg\cdot m/s^2}}{\mathrm{A\cdot m}} = \frac{\mathrm{kg}}{\mathrm{A\cdot s^2}}$$
- Therefore, the base SI unit of magnetic flux is:
  $$[\Phi] = [B]\cdot \mathrm{m^2} = \frac{\mathrm{kg\cdot m^2}}{\mathrm{A\cdot s^2}}$$
  (Cross-check: $\mathrm{Wb} = \mathrm{V\cdot s} = \dfrac{\mathrm{J}}{\mathrm{C}}\cdot \mathrm{s} = \dfrac{\mathrm{kg\cdot m^2/s^2}}{\mathrm{A\cdot s}}\cdot\mathrm{s} = \dfrac{\mathrm{kg\cdot m^2}}{\mathrm{A\cdot s^2}}$.)
- Thus C is **incorrect** and **D is correct**.

---

### Question 2

> **Problem**: As shown in the figure, two uncharged conductors $A$ and $B$ are supported on a pair of insulating stands so that they are in contact with each other. When a positively charged object $C$ is placed near $A$, the metal foils attached to the bottoms of $A$ and $B$ both spread apart. Then: (　　)
>
> ![Question 2 original figure](q02-fig.png)
>
> A. At this moment $A$ is positively charged and $B$ is negatively charged
> B. The electric field inside $A$ is stronger than the electric field inside $B$
> C. If $C$ is removed, the metal foils attached to the bottoms of both $A$ and $B$ close
> D. If the right end of $B$ is grounded, the electric potential of $A$ is higher than that of $B$

**Answer: C**

**Solution**:

- **A is false**: When positively charged $C$ approaches $A$, electrostatic induction pulls free electrons to $A$, so **$A$ is negatively charged and $B$ is positively charged**.
- **B is false**: At electrostatic equilibrium, the net electric field everywhere inside the conductor is zero: $E_A = E_B = 0$.
- **C is true**: Because $A$ and $B$ remain in contact, removing $C$ lets the equal and opposite induced charges neutralize completely; both metal foils collapse.
- **D is false**: Grounding the right end of $B$ puts $A$, $B$, and Earth at the same potential ($\varphi_A = \varphi_B = 0$).

---

### Question 3

> **Problem**: Inside a spacecraft orbiting Earth in uniform circular motion, objects are in complete weightlessness, forming a kind of “gravitational shielding state.” An analogous phenomenon is electrostatic shielding inside a hollow conductor, which effectively eliminates interference from external electric fields. Which of the following statements is correct? (　　)
>
> A. An electric field is an artificially assumed substance that does not actually exist
> B. The “gravitational shielding state” in a spacecraft means objects inside experience no gravitational attraction from Earth
> C. During electrostatic shielding, the electric field produced inside the cavity by the external field is zero everywhere, so the external field is shielded out
> D. For a hollow conductor in electrostatic equilibrium under an external electric field, the electric field strength inside it is zero

**Answer: D**

**Solution**:

- **A is false**: The electric field is an objectively existing form of matter. It is *electric field lines* that are artificial conceptual aids.
- **B is false**: Objects in complete weightlessness still experience Earth's gravity — gravity supplies the centripetal force for uniform circular orbit.
- **C is false**: During electrostatic shielding, the *external* field inside the cavity is **not** zero; instead, induced surface charges generate an internal field $\vec{E}'$ that cancels the external field $\vec{E}_0$ everywhere inside: $\vec{E}_0 + \vec{E}' = \vec{0}$.
- **D is true**: For a hollow conductor in electrostatic equilibrium under an external field (with no charge inside the cavity), the net electric field everywhere inside is zero.

---

### Question 4

> **Problem**: A condenser microphone contains a capacitive sensor, as shown in the figure. The conductive vibrating diaphragm and the fixed electrode form a capacitor. When the diaphragm vibrates under sound pressure, the capacitance between the two electrodes changes, causing the current in the circuit to change and converting the acoustic signal into an electrical signal. When the vibrating diaphragm moves to the left, which of the following statements are correct? (　　)
>
> ![Question 4 original figure](q04-fig.png)
>
> A. The capacitance of the capacitor decreases
> B. The voltage across the capacitor decreases
> C. The charge stored on the capacitor increases
> D. The current through resistor $R$ flows from left to right

**Answer: AD**

**Solution**:

Checking the battery symbol in the diagram: **the long line (positive terminal) is on the left, and the short line (negative terminal) is on the right**. Hence:

- The movable diaphragm (left plate) is **positively charged**, and the fixed electrode (right plate) is **negatively charged**.
- The capacitor stays connected to the constant DC supply, so its steady-state voltage $U$ remains constant (during the instant $d$ increases and $C$ drops, $U_C = \dfrac{Q}{C}$ momentarily tends to rise *above* the battery emf, driving charge back into the battery — it does not drop below $U$).

When the diaphragm moves **left**:

- **A is true**: Plate separation $d$ increases, so $C = \dfrac{\varepsilon S}{4\pi k d}$ decreases.
- **B is false**: Capacitor voltage does not decrease.
- **C is false**: From $Q = CU$ with constant $U$ and decreasing $C$, the stored charge $Q$ decreases (discharging).
- **D is true**: Positive charge leaves the left plate (diaphragm) and flows through resistor $R$ **from left to right** back into the positive terminal of the battery.

---

### Question 5

> **Problem**: A current-carrying thin rod $ab$ of mass $m$ rests on parallel rails inclined at angle $\theta$, with rail spacing $d$ and coefficient of friction $\mu$ between the rod and rails. When current flows, $ab$ remains just stationary on the rails, as shown in the top figure. The four diagrams below are planar side views seen from the right under four different uniform magnetic field directions. In which case(s) can the friction force between rod $ab$ and the rails be zero? (　　)
>
> ![Question 5 original figure](q05-fig.png)

**Answer: AB**

**Solution**:

Checking the battery symbol in the top circuit: **the long line (`+`) is on the right, and the short line (`-`) is on the left**. Current flows from $b$ to $a$ along rod $ab$. Viewed from the right side (looking from $b$ toward $a$), current points **into the page** ($\otimes$), matching all four side-view diagrams.

Define $+x$ right, $+y$ up, $+z$ out of the page, so the current direction is $\hat{L} = -\hat{z}$. By $\vec{F} = I\vec{L}\times\vec{B}$ (or the left-hand rule):

- **A is true**: $\vec{B} = +B\hat{y}$ (up) $\implies \vec{F}_A$ points **horizontally right**. Along the incline, $F_A\cos\theta$ pulls up-slope against $mg\sin\theta$ down-slope; when $F_A = mg\tan\theta$, $f = 0$ (with normal force $N = mg\cos\theta + F_A\sin\theta > 0$).
- **B is true**: $\vec{B} = -B\hat{x}$ (left) $\implies \vec{F}_A$ points **vertically up**. When $F_A = mg$, the rod balances directly with $N = 0$ and $f = 0$.
- **C is false**: $\vec{B} = +B\hat{x}$ (right) $\implies \vec{F}_A$ points **vertically down**, adding to gravity's down-slope component; upward friction is required.
- **D is false**: $\vec{B} = -B\hat{y}$ (down) $\implies \vec{F}_A$ points **horizontally left**, whose down-slope component also adds to gravity; friction cannot be zero.

---

### Question 6

> **Problem**: As shown in the figure, two identical charged particles $a$ and $b$ enter a uniform magnetic field perpendicular to the field direction. Their initial velocities are opposite in direction, and the speed of particle $b$ is 4 times that of particle $a$. Which of the following statements are correct? (　　)
>
> ![Question 6 original figure](q06-fig.png)
>
> A. One particle moves clockwise and the other moves counter-clockwise
> B. Both have the same angular velocity
> C. Both produce the same equivalent electric current due to their motion
> D. Over one full period of motion, the impulse of the Lorentz force on $b$ is 4 times that on $a$

**Answer: BC**

**Solution**:

Two **identical** charged particles (same $m$, $q$, and sign) enter the same uniform magnetic field ($\otimes$) perpendicularly:

- **A is false**: The sense of circular rotation depends only on charge sign and field direction, not velocity direction. If positive, both curve **counter-clockwise**; if negative, both curve **clockwise**.
- **B is true**: Angular velocity $\omega = \dfrac{v}{r} = \dfrac{qB}{m}$ is identical for both.
- **C is true**: Period $T = \dfrac{2\pi m}{qB}$ is identical, so equivalent current $I = \dfrac{q}{T} = \dfrac{q^2 B}{2\pi m}$ is equal.
- **D is false**: After **one full period**, each particle returns to its initial velocity vector ($\Delta\vec{p} = \vec{0}$). By the impulse-momentum theorem, the net Lorentz impulse $\vec{I}_L = \Delta\vec{p} = \vec{0}$ for both.

---

### Question 7

> **Problem**: As shown in the figure, in a sufficiently large uniform electric field directed horizontally to the right, a charged small ball is launched vertically upward from point $M$ with initial speed $v$. During the motion from $M$ to a point $N$ at the same height as the launch point (not shown in the figure), neglecting air resistance, which of the following statements is correct? (　　)
>
> ![Question 7 original figure](q07-fig.png)
>
> A. The ball's speed is minimum when it reaches the highest point
> B. The ball has the same kinetic energy at points $M$ and $N$
> C. The work done by the electric force during ascent equals that during descent
> D. The change in momentum of the ball during ascent is the same as during descent

**Answer: D**

**Solution**:

Regardless of the sign of charge, the ball undergoes uniform horizontal acceleration $a_x = \dfrac{qE}{m} \ne 0$ and vertical acceleration $-g$ from initial velocity $(0, v)$.

- Time to peak: $t_1 = \dfrac{v}{g}$; time to return to launch height $N$: $t_N = \dfrac{2v}{g} = 2t_1$.
- **A is false**: Speed squared $v^2(t) = (a_x t)^2 + (v - gt)^2$ reaches its minimum at $t_{\min} = \dfrac{gv}{a_x^2 + g^2} < \dfrac{v}{g} = t_1$ (**before** the highest point, when $\vec{v} \perp \vec{F}_{\text{net}}$).
- **B is false**: From $M$ to $N$, gravity does zero work, while the electric force does strictly positive work $W_E = qE x_N = \dfrac{1}{2}m(a_x t_N)^2 > 0$, so $E_{kN} > E_{kM}$.
- **C is false**: Starting from zero horizontal velocity, the ratio of horizontal displacements in consecutive equal intervals $t_1$ is $x_1 : x_2 = 1 : 3$, so electric work during descent is **3 times** that during ascent.
- **D is true**: The net force $\vec{F}_{\text{net}} = m\vec{g} + q\vec{E}$ is constant and the ascent and descent times are equal ($t_1 = t_2 = \dfrac{v}{g}$). Hence $\Delta\vec{p}_1 = \vec{F}_{\text{net}} t_1 = \vec{F}_{\text{net}} t_2 = \Delta\vec{p}_2$ in both magnitude and direction.

---

### Question 8

> **Problem**: As shown in the figure, three concentric circles represent three equipotential surfaces around a fixed point charge $Q$. Points $A$, $B$, and $C$ lie on these three surfaces along the same electric field line. The radii satisfy $r_A : r_B : r_C = 1 : 2 : 3$. A test charge of charge $-q$ is released from rest at $C$ and moves solely under the electrostatic force of $Q$, reaching point $A$ with speed $v_A$. Then: (　　)
>
> ![Question 8 original figure](q08-fig.png)
>
> A. The electric field magnitudes satisfy $E_A : E_B : E_C = 9 : 4 : 1$
> B. The electric potentials satisfy $\varphi_A - \varphi_C > 2(\varphi_B - \varphi_C)$
> C. The electric potential energies of the test charge satisfy $E_{pA} < E_{pB} < E_{pC}$
> D. The average speed of the charge moving from $C$ to $A$ is greater than $\dfrac{v_A}{2}$

**Answer: BC** (Original PDF erroneously lists BCD)

**Solution**:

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

### Question 9

> **Problem**: An electrostatic separator is shown in the figure. The left and right plates carry equal and opposite charges, creating a uniform electric field strictly between them. The funnel outlet is level with the top edges of the plates and equidistant from both plates. Plastic granules of types $a$ and $b$ carry positive and negative charges, respectively, upon leaving the funnel. After entering the separating field, type-$a$ granules deflect to the right and exit the field region with the maximum deflection without touching the plate. Given plate spacing $d$, plate length $L$, vertical distance $H$ from the bottom edge of the plates to the collection plate, charge-to-mass ratio $k$ for both types of granules, gravitational acceleration $g$, and zero initial velocity (treating granules as point masses and neglecting inter-particle interactions and air resistance), then: (　　)
>
> ![Question 9 original figure](q09-fig.png)
>
> A. The left plate is positively charged
> B. After leaving the funnel, the granules undergo projectile-like parabolic motion in the electric field
> C. The voltage between the two plates is $\dfrac{gkd^2}{2L}$
> D. The speed of the granules when hitting the collection plate is $\sqrt{2g(L+H)+\dfrac{gd^2}{2L}}$

**Answer: AD**

**Solution**:

Both particle types share charge-to-mass ratio $k = \dfrac{q}{m}$, enter with zero initial velocity, and start midway between the plates (distance $\dfrac{d}{2}$ from each).

- **A is true**: Positively charged type-$a$ particles deflect right, so the electric field points right; hence the **left plate is positive** and the right plate is negative.
- **B is false**: With **zero initial velocity** under constant gravity plus constant electric force, the particles undergo **uniformly accelerated straight-line motion**, not projectile-like parabolic motion.
- **C is false**: Vertical fall time satisfies $L = \dfrac{1}{2}gt^2 \implies t^2 = \dfrac{2L}{g}$. Maximum horizontal deflection without hitting a plate is $\dfrac{d}{2}$:
  $$\frac{d}{2} = \frac{1}{2}a_x t^2 = \frac{1}{2}\left(\frac{kU}{d}\right)\left(\frac{2L}{g}\right) = \frac{kUL}{gd} \implies U = \frac{gd^2}{2kL}$$
  Option C places $k$ in the numerator (dimensionally incorrect as well).
- **D is true**: By the work-energy theorem across the entire drop, gravity does work $mg(L+H)$ and the electric force does work $W_E = qE\cdot\dfrac{d}{2} = \dfrac{qU}{2} = \dfrac{mgd^2}{4L}$:
  $$\frac{1}{2}mv^2 = mg(L+H) + \frac{mgd^2}{4L} \implies v = \sqrt{2g(L+H) + \frac{gd^2}{2L}}$$

---

### Question 10

> **Problem**: As shown in the figure, a cylindrical tube made of non-magnetic material is placed in a uniform magnetic field. When a conductive liquid containing abundant positive and negative ions flows through the magnetic field region from left to right, a potential difference $U$ is measured between points $M$ and $N$ on opposite sides of the tube. The flow rate of the liquid is $Q$. Neglecting gravity on the ions, then: (　　)
>
> ![Question 10 original figure](q10-fig.png)
>
> A. The electric potential at $M$ is lower than at $N$
> B. The higher the ion concentration in the conductive liquid, the larger the potential difference $U$ between $M$ and $N$
> C. The greater the flow rate of the conductive liquid, the larger the potential difference $U$ between $M$ and $N$
> D. If both the flow rate and the tube diameter are doubled, the potential difference $U$ between $M$ and $N$ remains unchanged

**Answer: CD**

**Solution**:

Conducting fluid flows right ($\vec{v} = +v\hat{x}$) through a magnetic field into the page ($\vec{B} = -B\hat{z}$).

- **A is false**: Positive ions experience an **upward** Lorentz force $\vec{F}_+ = q\vec{v}\times\vec{B}$ toward $M$, while negative ions move toward $N$; hence **$\varphi_M > \varphi_N$**.
- **Steady state**: For tube inner diameter $D$, force balance gives $q\dfrac{U}{D} = qvB \implies U = BDv$. Substituting flow rate $Q = vS = v\cdot\dfrac{\pi D^2}{4} \implies v = \dfrac{4Q}{\pi D^2}$ yields:
  $$U = \frac{4BQ}{\pi D}$$
- **B is false**: $U$ is independent of ion concentration.
- **C is true**: $U \propto Q$, so greater flow rate produces a larger voltage.
- **D is true**: Doubling both $Q$ and $D$ gives $U' = \dfrac{4B(2Q)}{\pi(2D)} = U$, unchanged.

---

### Question 11

> **Problem**: As shown in the figure, a uniform electric field and a uniform magnetic field both point horizontally to the right. At a certain instant, a positive ion has speed $v$ directed at angle $\theta$ to the fields. When the velocity is not perpendicular to the magnetic field, it can be decomposed into component $v_1$ parallel to the field and component $v_2$ perpendicular to the field. Neglecting gravity on the ion, during a short time interval thereafter, which of the following statements is correct? (　　)
>
> ![Question 11 original figure](q11-fig.png)
>
> A. The Lorentz force on the ion increases
> B. The magnitude of the ion's acceleration remains constant
> C. The instantaneous power of the electric force remains constant
> D. The angle $\theta$ between the velocity and the electric field increases

**Answer: B**

**Solution**:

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

### Question 12

> **Problem**: As shown in Figure 1, a Cartesian coordinate system $Oxy$ is set up on a smooth insulating horizontal tabletop, with a uniform magnetic field perpendicular to the tabletop. A small ball of mass $m$ and charge $q$ undergoes circular motion on the tabletop. Parallel light shines along the $+x$ direction, and a receiver placed perpendicular to the light records the projection position of the ball at different instants. The projected coordinate $y$ as a function of time $t$ is shown in Figure 2. Which of the following statements is correct? (　　)
>
> ![Question 12 original figure](q12-fig.png)
>
> A. The projection undergoes simple harmonic motion with amplitude $4y_0$
> B. During the interval $2t_0 \sim 3t_0$, the speed of the projection gradually increases
> C. The magnitude of the magnetic field is $\dfrac{2\pi m}{3qt_0}$
> D. The maximum speed of the projection is $\dfrac{2\pi y_0}{3t_0}$

**Answer: D**

**Solution**:

From Figure 2: $y_{\max} = 5y_0$ at $t = t_0$, and $y_{\min} = y_0$ at $t = 4t_0$.

- Equilibrium coordinate: $y_c = \dfrac{5y_0 + y_0}{2} = 3y_0$; **amplitude** (orbit radius): $A = R = \dfrac{5y_0 - y_0}{2} = 2y_0$.
- Half-period: $\dfrac{T}{2} = 4t_0 - t_0 = 3t_0 \implies$ **period** $T = 6t_0$, angular frequency $\omega = \dfrac{2\pi}{T} = \dfrac{\pi}{3t_0}$.
- **A is false**: Amplitude is $2y_0$ ($4y_0$ is the full diameter / peak-to-peak swing).
- **B is false**: The midpoint between peak ($t_0$) and trough ($4t_0$) is $t = 2.5t_0$ (equilibrium, max speed), so during $2t_0 \sim 3t_0$ the speed **first increases, then decreases**.
- **C is false**: From $T = \dfrac{2\pi m}{qB}$, we get $B = \dfrac{2\pi m}{q(6t_0)} = \dfrac{\pi m}{3qt_0}$ — option C is off by a factor of $2$.
- **D is true**: Maximum projection speed is $v_{\max} = \omega A = \dfrac{\pi}{3t_0}\cdot 2y_0 = \dfrac{2\pi y_0}{3t_0}$.

---

## 4. Part II — Problems & Detailed Solutions

> This part contains 7 problems (64 points total).

### Question 13

> **Problem**:
>
> (1) According to news reports, scientists have invented a new type of supercapacitor capable of fully charging a smartphone within minutes. When using this supercapacitor to charge a phone battery, which of the following statements is correct? (　　)
>
> A. While charging the phone battery, the capacitance of the supercapacitor increases
> B. While charging the phone battery, the electrical energy stored in the supercapacitor decreases
> C. While charging the phone battery, the charge stored on the supercapacitor may remain unchanged
> D. After charging finishes and the supercapacitor is uncharged, its capacitance becomes zero
>
> (2) Current can be measured with a current sensor, which together with a computer conveniently plots current versus time. An interest group sets out to measure the capacitance of a capacitor using the following equipment: capacitor under test (rated voltage $16\,\mathrm{V}$); current sensor and computer; regulated DC power supply; fixed resistor $R_0 = 100\,\Omega$; single-pole double-throw (SPDT) switch; connecting wires.
>
> Experimental procedure:
>
> ![Question 13 Figures甲 and 乙](q13-fig-ab.png)
>
> ① Connect the circuit properly as in Figure 甲;
> ② Throw switch S to position 1 so the power supply charges the capacitor;
> ③ Throw switch S to position 2 and record the $I$–$t$ curve as solid line $a$ in Figure 乙;
> ④ Use computer software to compute the area enclosed between the $I$–$t$ curve and the two coordinate axes.
>
> Answer the following questions:
>
> a. Given that the area enclosed by the $I$–$t$ curve and the two axes is $42.3\,\mathrm{mA\cdot s}$, calculate from the graph the total charge released during full discharge: ________ $\mathrm{C}$, the maximum voltage: ________ $\mathrm{V}$, and the capacitance $C =$ ________ $\mathrm{F}$. *(Keep two significant figures for each.)*
>
> b. If the fixed resistor is replaced with $R_1 = 180\,\Omega$ and the experiment is repeated, the new $I$–$t$ curve should be curve ________ in Figure 丙 (choose “$b$” or “$c$”).
>
> ![Question 13 Figure 丙](q13-fig-c.png)

**Answers**: (1) `B`; (2) a. $0.042$ (or $4.2\times 10^{-2}$), $9.0$, $4.7\times 10^{-3}$; b. `c`

**Solution**:

- **(1)** Capacitance $C$ is an intrinsic geometric/dielectric property independent of charge state (A and D are false). Charging a phone battery means the supercapacitor is **discharging**: charge $Q$ drops and stored energy $E = \dfrac{Q^2}{2C}$ decreases (**B is true**, C is false).
- **(2) a.**
  - **Charge released**: The area under the $I$–$t$ curve equals total discharged charge:
    $$Q = 42.3\,\mathrm{mA\cdot s} = 42.3\times 10^{-3}\,\mathrm{C} = 0.0423\,\mathrm{C} \approx 0.042\,\mathrm{C}$$
    > Errata note: The PDF solution writes $Q = 42.3\times 10^{-3}\,\mathrm{A}\times 1\,\mathrm{s}$, introducing an extraneous factor of $1\,\mathrm{s}$ (dimensionally flawed).
  - **Maximum voltage**: At $t = 0$, $I_0 = 90\,\mathrm{mA} = 0.090\,\mathrm{A}$ (ideal current sensor assumed):
    $$U_{\max} = I_0 R_0 = 0.090 \times 100\,\mathrm{V} = 9.0\,\mathrm{V}$$
  - **Capacitance $C$** (computed from unrounded $Q$):
    $$C = \frac{Q}{U_{\max}} = \frac{0.0423}{9.0}\,\mathrm{F} = 4.7\times 10^{-3}\,\mathrm{F}$$
    (Using rounded $0.042/9.0 \approx 4.67\times 10^{-3}\,\mathrm{F}$ also rounds to $4.7\times 10^{-3}\,\mathrm{F}$ to two significant figures.)
- **(2) b.** Initial voltage stays $9.0\,\mathrm{V}$, so peak current drops to $I_0' = \dfrac{9.0}{180} = 50\,\mathrm{mA} < 90\,\mathrm{mA}$ and decay slows ($\tau = R_1 C$ increases) while enclosed area stays unchanged — matching curve **`c`**.

---

### Question 14

> **Problem**: In the uniform electric field shown in the figure, there are three points $a$, $b$, and $c$ with $ab = 6\,\mathrm{m}$ and $bc = 10\,\mathrm{m}$, where $ab$ lies along the field lines and $bc$ makes an angle of $60^\circ$ with the field lines. Moving a positive charge $q = 4\times 10^{-8}\,\mathrm{C}$ from $a$ to $b$ requires the electrostatic force to do work $W_1 = 1.2\times 10^{-5}\,\mathrm{J}$. Find:
>
> ![Question 14 original figure](q14-fig.png)
>
> (1) the magnitude of the uniform electric field $E$;
> (2) the potential difference $U_{bc}$ between points $b$ and $c$;
> (3) if the electric potential at $b$ is $300\,\mathrm{V}$, the electric potential energy $E_p$ of the positive charge at $c$.

**Solution**:

**(1)** Segment $ab$ lies along the field lines, so $W_1 = qEd_{ab}$:

$$E = \frac{W_1}{qd_{ab}} = \frac{1.2\times 10^{-5}}{4\times 10^{-8}\times 6}\,\mathrm{V/m} = 50\,\mathrm{V/m}$$

**(2)** Segment $bc$ makes angle $60^\circ$ with the field lines:

$$U_{bc} = Ed_{bc}\cos 60^\circ = 50\times 10\times 0.5\,\mathrm{V} = 250\,\mathrm{V}$$

**(3)** From $U_{bc} = \varphi_b - \varphi_c$, we obtain $\varphi_c = 300 - 250 = 50\,\mathrm{V}$, so:

$$E_p = q\varphi_c = 4\times 10^{-8}\times 50\,\mathrm{J} = 2\times 10^{-6}\,\mathrm{J}$$

---

### Question 15

> **Problem**: The schematic of a mass spectrometer is shown in the figure. $A$ is a particle accelerator; $B$ is a velocity selector with orthogonal electric and magnetic fields, plate voltage $U_2$, and plate separation $d$; $C$ is a deflecting separator with magnetic field $B_2$. A positively charged particle of mass $m$ and charge $q$ (neglecting gravity) passes straight through the velocity selector and undergoes uniform circular motion of radius $R$ inside the deflecting separator. Find:
>
> ![Question 15 original figure](q15-fig.png)
>
> (1) the speed $v$ of the particle after leaving the accelerator;
> (2) the accelerating voltage $U_1$ of the accelerator;
> (3) the magnetic field strength $B_1$ inside the velocity selector.

**Solution**:

**(1)** In deflector $C$, the Lorentz force supplies the centripetal force:

$$qvB_2 = m\frac{v^2}{R} \implies v = \frac{qB_2 R}{m}$$

**(2)** Assuming acceleration from rest in stage $A$, the work-energy theorem gives:

$$qU_1 = \frac{1}{2}mv^2 = \frac{q^2 B_2^2 R^2}{2m} \implies U_1 = \frac{qB_2^2 R^2}{2m}$$

**(3)** For straight-line motion through velocity selector $B$, Lorentz and electric forces balance:

$$qvB_1 = q\frac{U_2}{d} \implies B_1 = \frac{U_2}{vd} = \frac{mU_2}{dqB_2 R}$$

*(Note: Moving downward in an inward field $B_1$, the positive ion feels a rightward magnetic force, so the selector electric field must point left — the right plate is at higher potential than the left plate.)*

---

### Question 16

> **Problem**: As shown in the figure, a charged particle of mass $m$ enters a magnetic field from point $P$ perpendicular to the field boundary at speed $v$. Upon exiting the field, its velocity makes an angle of $60^\circ$ with its incident direction. Let the magnetic field strength be $B$ and the width of the magnetic region be $d$. The particle velocity remains perpendicular to the field throughout. Neglecting gravity and air resistance, find:
>
> ![Question 16 original figure](q16-fig.png)
>
> (1) the time the particle spends inside the magnetic field;
> (2) the charge-to-mass ratio of the particle;
> (3) the magnitude of the impulse exerted on the particle by the Lorentz force while traversing the field.

**Solution**:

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

> **Problem**: As shown in the figure, in a uniform electric field directed horizontally to the right, an insulating string of length $L$ has one end fixed at $O$ and the other end attached to a small ball of mass $m$ and charge $+q$ (treated as a point charge). The ball is pulled to point $A$ at the same height as $O$ with the string taut and released from rest. Its speed becomes zero again at point $P$, where the string makes angle $\theta = 37^\circ$ with the vertical. Given $\cos 37^\circ = 0.80$, $\sin 37^\circ = 0.60$, negligible air resistance, and gravitational acceleration $g$, find:
>
> ![Question 17 original figure](q17-fig.png)
>
> (1) the potential difference $U_{PA}$ between points $P$ and $A$;
> (2) the magnitude of the electric field $E$;
> (3) the tension in the string when the ball passes through point $P$.

**Solution**:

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

> **Problem**: As shown in the figure, a uniform magnetic field of magnitude $B$ directed into the $xOy$ plane fills a sufficiently large vacuum region. Below the $x$-axis, there is also a uniform electric field of magnitude $E$ along the $-y$ direction. A particle of mass $m$ and charge $+q$ is launched in the $xOy$ plane from point $P$ on the $y$-axis with initial speed $v_0$. Neglect gravity.
>
> ![Question 18 original figure](q18-fig.png)
>
> (1) If the particle is launched from $P$ at angle $\alpha$ to the $-y$-axis and just reaches the $x$-axis, find the $y$-coordinate of $P$;
> (2) If the particle is launched from $P$ along the $-y$ direction, crosses the $x$-axis into the fourth quadrant, and reaches a point $Q$ (not marked) at maximum distance $d$ below the $x$-axis, find the magnitude of the particle's acceleration $a$ at $Q$;
> (3) If air is present and the particle is launched from $P$ along the $-y$ direction, experiencing an air drag force always opposite to its velocity, it enters the fourth quadrant at point $M$ and thereafter moves in uniform straight-line motion at angle $\theta$ (in radians) to the $+x$-axis. Find the work $W$ done against air drag as the particle travels from $P$ to $M$.

**Solution**:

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

### Question 19

> **Problem**: As shown in Figure 甲, an electrostatic precipitator has a rectangular channel of length $L$, width $b$, and height $d$, with insulating front and back walls and metallic top and bottom plates. Figure 乙 shows the front view; the top and bottom plates are connected to a constant high-voltage DC power supply. Uniformly distributed dust particles of mass $m$ and charge $-q$ enter the channel horizontally at speed $v_0$. When negatively charged dust hits the bottom plate, its charge is neutralized and it is collected. Adjusting the plate spacing $d$ changes the collection efficiency $\eta$. When $d = d_0$, $\eta$ is $25\%$ (i.e., dust within $0.25\,d_0$ of the bottom plate is collected). Neglect gravity on the dust and interactions between dust particles.
>
> ![Question 19 original figure](q19-fig.png)
>
> (1) Find the maximum plate spacing $d_m$ for which the collection efficiency is $100\%$;
> (2) For $d > d_m$, find the collection efficiency $\eta$ as a function of plate spacing $d$;
> (3) If the number density of dust particles is $n$ (particles per unit volume), find the steady-state mass collection rate $\dfrac{\Delta M}{\Delta t}$ on the bottom plate as a function of $d$, and sketch the graph.

**Solution** (multiple errors in original PDF answer key and plot):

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
