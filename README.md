# 🐍 Snake

> Classic Snake with a neon arcade look — canvas rendering, progressive speed, particle effects, sound, touch controls, and offline support. Built with vanilla HTML, CSS, and JavaScript.

![PWA Ready](https://img.shields.io/badge/PWA-Installable-39ff14?style=flat-square&labelColor=0d0d0d)
![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## ✨ Features

### 🎮 Gameplay
- Classic snake movement on a 20×20 grid with wall wrapping
- Food spawns randomly, never on the snake
- Snake grows on eating — score increases by `10 × level`
- **Progressive speed** — the game gets faster every 100 points (Level 1 → 7 ticks/sec, scaling up to 22 ticks/sec at high levels)
- Self-collision ends the game
- High score persisted in `localStorage`

### 🎨 Visuals (Canvas)
- Neon green snake with **glowing head** and expressive eyes that follow the movement direction
- Body opacity fades toward the tail for depth
- Pulsing food with animated glow ring
- **Particle burst** (18 particles with gravity) on eating food
- Subtle scanline texture on background and game-over overlay
- **Neon glow** border around the canvas (multi-layer `box-shadow`)
- Flicker animation on the game title overlay
- Smooth 60fps render loop via `requestAnimationFrame`, decoupled from the game tick loop

### 🔊 Sound (Web Audio API — no external files)
| Event | Sound |
|---|---|
| Eat food | Short square-wave blip |
| Level up | Two-note ascending chime |
| Game over | Low sawtooth decay |
| Pause/resume | Soft sine click |

### ⌨️ Controls
| Input | Action |
|---|---|
| `Arrow Keys` / `WASD` | Move |
| `Space` or `Escape` | Start / Pause / Resume |
| Swipe | Move (touch devices) |
| Tap canvas | Start / Pause (touch) |
| On-screen D-pad | Move + pause (mobile) |

### 📱 PWA
- Installable to home screen / desktop
- Full offline support via Service Worker

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 Canvas | All game rendering (grid, snake, food, particles) |
| CSS3 | Neon arcade theme, overlay, touch D-pad, responsive layout |
| Vanilla JavaScript (ES6+) | Game loop, collision detection, particles, input, audio |
| Web Audio API | All sound effects — no audio files needed |
| Google Fonts — Press Start 2P + Inter | Pixel arcade + clean UI |
| localStorage | High score persistence |
| Service Worker | PWA offline caching |

---

## 📂 Project Structure

```
snake/
├── index.html          # Game markup — HUD, canvas, overlay, touch D-pad
├── style.css             # Neon arcade design system, animations
├── script.js               # Game logic: loop, rendering, particles, input, audio
├── service-worker.js         # PWA offline cache
├── manifest.json               # PWA manifest
└── README.md                     # This file
```

> Open `index.html` directly — no build step or install needed.

---

## 🔮 Possible Extensions

- Difficulty selector (Easy / Normal / Hard) that sets starting speed
- Obstacles / walls mode
- Multiple food items
- Global leaderboard via a small backend
- Two-player mode (shared keyboard)

---

## 👨‍💻 Author

**Sonu H N** — Passionate about web development and building things that are actually fun to use.

---

## 📜 License

MIT License
