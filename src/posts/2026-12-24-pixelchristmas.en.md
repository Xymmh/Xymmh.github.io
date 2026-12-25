---
title: Pixel Christmas: a desktop town run by Markov chains
date: 2026-12-24
tags: [Project, Windows, Probability]
summary: A pixel world living behind your desktop icons. Its transition matrix is solved from long-run shares, its weather obeys detailed balance, and its dice get chi-square tested.
---

**Pixel Christmas** draws a small living town above your wallpaper and below your desktop icons. The camera drifts forward forever, from empty peaks to downtown and back out again.

The rule I set for it: **as much randomness as possible, but all of it measurable.** It ended up with 287 discrete tables (2,443 options) and 44 continuous or count distributions, in about 4,600 lines of C# with no third-party libraries.

Source and download: [github.com/Xymmh/PixelChristmas](https://github.com/Xymmh/PixelChristmas) (MIT, no installer)

> Updated to 2.1 on 2026-12-25: city blocks now come in 40 kinds of area, and the world no longer jumps around. Numbers and screenshots are from the new version.

![The financial district, with every building cut open](/posts/pixelchristmas/city.png)

## Scene transitions, solved backwards

There are 21 kinds of scene. Filling in a 21×21 matrix by hand tells you nothing about how much city or wilderness you will see in the long run. So the problem is turned around: **fix the long-run shares π\*, then solve for a matrix P that produces them.**

A state is a scene plus a direction, 35 in all. Each scene has a busyness ρ, from 0 (empty peak) to 1 (downtown):

```text
P(s→s') ∝ w(s') · A(s,s') · exp( −(d·(ρ' − ρ) − δ)² / 2σ² )

δ = 0.25   busyness gained per screen
σ = 0.19   allowed spread
d = ±1     into town or out of it
A          neighbour preference; two giant terrains never touch
w          unknown, found by iteration
```

The Gaussian kernel rules out jumping from a peak straight into downtown. Reaching either extreme flips the direction, so the world seems to breathe.

The weights come from a fixed-point iteration: compute the stationary distribution π, then boost whatever is under-represented.

```text
w(s) ← w(s) · ( π*(s) / π(s) )^0.8      160 rounds
```

![Scene transition matrix](/posts/pixelchristmas/matrix.en.svg)

Over 200,000 screens, the targets for nature, giant terrain, countryside and city were 28 / 20 / 16 / 36. Measured: 28.0 / 20.0 / 16.0 / 36.0.

![The river: people and cars queue for the ferry](/posts/pixelchristmas/river.png)

## Areas first, then buildings

Scattering buildings at random looks messy, so 2.1 splits the seven city scenes into 40 real-world areas: fishing village, villas, university, container port, financial district and so on. A second Markov chain picks the area a from the previous place c:

```text
P(a|c) = u(a) · W(a) · A(c,a) / Σ_b u(b) · W(b) · A(c,b)

W   target share
A   affinity: fishing village by the sea ×4, heavy industry by villas ×0.12
u   solved by iterative proportional fitting, so long-run shares still equal W
```

Over 200,000 screens, every area lands within 1 percentage point of its target.

Buildings come after that. Each area has a core building with a Christmas tree beside it, homes stand in rows with a different colour for each house, and two shops of the same kind never sit side by side. About a third of a screen between areas is a transition belt, where buildings get lower and sparser and give way to a shore, a park or foothills.

![An old neighbourhood, with the metro running underneath](/posts/pixelchristmas/town.png)

## Weather, lights and children: one formula, three characters

Take a symmetric kernel K and solve for scaling factors u:

```text
P(i→j) = u(i) · K(i,j) · u(j) / π(i)      each row sums to 1
```

Since K is symmetric, `π(i)·P(i→j) = π(j)·P(j→i)`. That is **detailed balance**, so π is the stationary distribution. It is a symmetric form of Sinkhorn scaling, and changing K changes the character:

- **Weather**: distant levels rarely connect, so snow builds and fades step by step
- **Lights**: similar energy levels connect first, and a pattern never repeats itself
- **Children**: the opposite; after running around, they stop and daydream

![Weather chain](/posts/pixelchristmas/weather.en.svg)

## Random time

- How long weather or a chore lasts is **exponential**
- Walkers, cars, meteors and incidents arrive as **Poisson processes**
- Children form an **M/M/∞ queue**. Its stationary law is Poisson, so the opening crowd is drawn from Poisson(7) and the world starts in equilibrium
- Wind is an **Ornstein–Uhlenbeck process** around the mean for the current weather

## Seeds

The same seed always gives the same world. Each seed also carries its own scene, decoded by inverse-transform sampling from the stationary distribution. To reach the scene the matrix asks for, the program derives candidate seeds and uses **rejection sampling** to keep the first that decodes to it.

## A continuous world

Version 2.1 also fixes a design mistake. Covering the desktop with a full-screen window used to swap in a new map, so you kept coming back to a strange place.

Now, if you return soon, you see the same street. Only after you have been away long enough to walk a whole screen does the town move on, along the same road and with the same weather.

## A program that tests itself

Every table shows observed frequency against theory. Discrete tables get a **Pearson chi-square test**, continuous ones a test on the standardised mean.

It paid off. Before release, "snowman nose" came back with χ² = 30.95, which looked like a biased die. Twelve follow-up runs all leaned the same way, but their seeds were adjacent, so they mostly simulated the same worlds and were not independent. Across 20 truly independent runs the bias did not come back: 7,069 snowman noses gave χ² = 2.0, and 0.77% of all 2,210 tests had p < 0.01, close to the 1% fair dice should give.

Before testing your probabilities, test whether your samples are independent.

## What else lives there

Eight giant terrains cannot be crossed on foot: ferries for the river, a zipline over the canyon, roped climbing on the mountain, camels in the desert. They come with 48 occupations of their own.

![The mountain: guides lead roped teams, cars take the tunnel](/posts/pixelchristmas/alps.png)

![The desert, camels only](/posts/pixelchristmas/desert.png)

The ideas and requirements were mine; the code and pixel art were written by Claude. It has only been tested on Windows 11 with a single monitor.
