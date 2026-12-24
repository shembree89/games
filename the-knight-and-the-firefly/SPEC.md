# Game Design & Technical Specification: The Knight & The Firefly

## 1. High-Level Vision
**Genre:** 2D Side-Scrolling Asymmetrical Co-Op Puzzle-Platformer  
**Target Audience:** Family couch co-op for ages **3, 5, and 8** (plus optional Mom/Dad play) sharing **2 Bluetooth Gamepads** on a laptop connected to a living room TV.  
**Core Vibe:** Cozy, vibrant storybook fantasy (inspired by *It Takes Two*, *Trine*, and *Unravel*, simplified for young kids). Bright sunlit meadows, magical glowing caves, zero reading required, zero stress, maximum giggles.  
**Hosting / Runtime:** 100% self-contained static **HTML5 Canvas + Vanilla ES Modules JavaScript** (no external images, no external audio files, no bundler, no `npm build`, no CDN dependencies). Must run cleanly over `localhost` and **GitHub Pages (HTTPS)**.

---

## 2. Golden Design Rules (Non-Negotiable)
1. **Zero Fail State:** No Game Over screens, no lives, no health bars, no countdown timers, no permanent traps. If the Knight falls into water, pits, or thorns, they pop into a magical golden bubble and float safely back to their last solid ledge within `0.8s` with a playful *bloop* chime.
2. **No Reading Required:** Communicate every goal, switch, and control using oversized visual icons, color matching (blue crystal -> blue bridge), glowing dotted hint trails, and animated icon bubbles.
3. **True Asymmetry (Roles, Not "Easy/Hard"):**
   - **Player 1 — The Knight** (8yo, 5yo, or Parent): Platforming, crate-pushing, climbing, physical interaction.
   - **Player 2 — The Firefly** (3yo, 5yo, or 8yo): Invincible free-flying lantern spirit who lights dark areas, phases through grates, triggers distant crystals, gathers collectibles, and buffs the Knight.
4. **3-Year-Old Proofing ("Sparkle Mode"):** The Firefly has a toggleable assist mode enabled by default (**Sparkle Mode** vs **Trickster Mode**). In Sparkle Mode, **every face button, shoulder button, and trigger** performs the exact same joyful **Starlight Pulse** action so a 3-year-old can never press the "wrong" button.
5. **Generous Game Feel:** Include coyote time (`140ms`), jump buffering (`140ms`), forgiving collision hitboxes (player hitbox 20% smaller than visual character), squash-and-stretch motion, waddle tilt, and joyful particle effects.

---

## 3. Characters, Roles & Co-Op Synergies

### Player 1: The Knight (Grounded Platformer)
- **Movement:** Smooth left/right run with light acceleration/deceleration.
- **Jump:** Variable-height jump (short tap = hop, hold = full jump) with coyote time and jump buffer. Accept any primary face button (`buttons[0..3]`) for Jump so swapped Xbox/Nintendo/Bluetooth face layouts never trip kids up.
- **Push/Pull:** Automatically pushes heavy wooden crates and rolling boulders when walking into them.
- **Climb:** Automatically grabs ladders and vines when pressing Up/Down.
- **Limitations (Why Knight needs Firefly):**
  - Small personal sight radius in dark caves.
  - Cannot jump over tall cliffs or cross wide chasms alone.
  - Cannot pass through locked iron grates or reach ceiling switches.

### Player 2: The Firefly (Invincible Flying Spirit)
- **Movement:** Smooth 360-degree zero-gravity flight via Left Stick or D-Pad. Softly clamped inside the visible camera viewport so the Firefly can never get lost off-screen.
- **Pass-Through:** Flies freely through iron grates, locked gates, and over hazards (blocked only by solid outer level borders).
- **Primary Action — Starlight Pulse (Any Action Button in Sparkle Mode; primary face button in Trickster Mode):**
  - Emits a bright expanding golden ring (`radius: 90px`) with a warm musical chime.
  - Activates **Crystal Switches** (color-coded to matching drawbridges, lifts, and doors).
  - Reveals **Invisible Starlight Platforms** in dark zones for `8 seconds` (and keeps them visible continuously while hovering nearby).
  - Scares away silly **Grumpy Bats / Sleepy Spiders** (they blush, squeak, and flutter out of the way—never harm players).
  - Automatically **magnet-collects** nearby Starberries and Festival Lanterns.
- **Co-Op Synergy 1 — Starlight Feather-Boost:** When the Firefly hovers within `95px` above or around the Knight (or pulses next to them), the Knight glows gold for `2.5 seconds`: jump height increases by `+35%` and falling speed slows to a floaty feather-glide.
- **Co-Op Synergy 2 — Bubble Rescue:** If the Knight falls into a pit/water, the Firefly can pulse to pop them back instantly—or the bubble auto-returns in `0.8s` either way.
- **Co-Op Synergy 3 — High-Five Celebration:** When both players touch the end-of-level Gate/Hearth together (or Firefly pulses the Gate while Knight stands there), trigger a `2.5s` confetti explosion, upbeat chime fanfare, and jump/spin dance before advancing.
- **Trickster Mode Bonus (Optional toggle for 5yo/8yo as Firefly):**
  - Secondary face/shoulder button performs a quick **Dash-Boop** that nudges lightweight floating platforms or rings distant bells faster.

---

## 4. Bluetooth Gamepad & Input System (`src/input.js`)

### Core Bluetooth Gamepad Requirements
- Use standard HTML5 **Gamepad API** (`navigator.getGamepads()`), polled freshly every `requestAnimationFrame` (never cache stale `Gamepad` snapshots across frames).
- Support **2 simultaneous Bluetooth controllers** (Xbox Wireless, DualSense/DS4, Switch Pro, 8BitDo, or generic mini Bluetooth pads).
- **Wake-on-Press Lobby ("Press Any Button to Join"):**
  - Because browsers hide paired Bluetooth controllers until the first button press, the Title Screen displays two big animated character cards (**Knight** and **Firefly**) with a gentle bouncing *"Press any button on Controller 1 / Controller 2 to wake!"* prompt.
  - As soon as a player presses any button on a Bluetooth pad, claim the first open slot, play a happy chime, and animate the card live whenever they move the stick or press buttons.
- **Bluetooth Auto-Sleep & Reconnect Resilience:**
  - Listen to `window` events `gamepadconnected` and `gamepaddisconnected`.
  - If either Bluetooth controller falls asleep or drops mid-level, do **not** crash or reset the level. Gently display a small non-intrusive corner badge (*"Knight / Firefly controller sleeping — press any button to wake!"*) while keeping the level active (or auto-pausing only if both drop).
  - When a controller reconnects—even if the OS assigns a **different `gamepad.index`**—automatically bind it back into the vacant player slot on the first connect event or button press.
- **Drift-Safe & Non-Standard Mapping Tolerance:**
  - **Radial Stick Deadzone:** Apply a radial deadzone of `0.24` on Left Stick (`axes[0]`, `axes[1]`) to eliminate wireless idle jitter/drift.
  - **Simultaneous Stick + D-Pad:** Read Left Stick (`axes[0..1]`), standard D-Pad buttons (`buttons[12..15]`), AND common non-standard Bluetooth POV/hat axis fallbacks (`axes[9]` or secondary hat axes when `mapping !== "standard"`) simultaneously so kids can use stick or D-pad freely.
  - **Button Thresholding:** Treat a button as pressed if `btn.pressed || btn.value > 0.35`. Ignore phantom/stuck resting inputs on initial connect.
  - **Broad Action Binding:** On Knight, allow `buttons[0..3]` (any face button) to Jump so A/B swaps between Nintendo and Xbox Bluetooth pads never confuse players. On Firefly in Sparkle Mode, allow **any non-D-pad, non-Start button** (`buttons[0..7]`) to trigger Starlight Pulse.
- **One-Tap Role Swap:**
  - Include a prominent **Swap Roles** button on the Title Screen, Pause Menu, and Level Clear screen (triggered via `Select`/`Share`/`Minus` or `Tab` or UI click) so kids can trade Knight & Firefly roles without physically trading controllers—or pass controllers and swap instantly.
- **Full Keyboard + Mouse Fallback (for solo testing or if a battery dies):**
  - **Knight (P1):** `A / D` (move), `W / Space` (jump), `S` (climb down).
  - **Firefly (P2):** `Arrow Keys` (fly) + `Enter / Right Shift` (Starlight Pulse), **OR** optional Mouse cursor follow + Left Click to Pulse.
  - `R` = gentle level reset, `P / Esc` = pause/role-swap menu, `M` = mute audio.

---

## 5. Level Progression (5 Handcrafted Levels)
Design a clean tile-based level format (`TILE_SIZE = 48px`, logical viewport `1280x720`, crisp letterboxed scaling to fill any TV or laptop screen with smooth horizontal/vertical camera follow on larger levels).

1. **Level 1 — Sunny Meadow (Onboarding)**
   - Bright daytime sky, rolling parallax hills, zero hazards.
   - Teaches Knight walking/jumping and Firefly flying/collecting 3 Starberries.
   - One tall drawbridge controlled by a high Blue Crystal Switch that only the Firefly can reach and pulse.
   - End Gate opens with confetti when both arrive.
2. **Level 2 — The Whispering Cave (Light & Reveal)**
   - Dim twilight cavern overlay (`rgba(15, 18, 40, 0.78)`) cut cleanly by warm radial light masks around the Knight (small radius `110px`) and Firefly (large radius `240px`, expanding to `360px` on Pulse).
   - Features **Starlight Stepping Stones**: glowing dotted outlines in the dark that become solid radiant platforms whenever the Firefly's light touches or pulses them.
   - Cute sleepy cave owls perched in the background that blink and hoot softly when lit up.
3. **Level 3 — Bramble Bridges (Crates, Grates & Lifts)**
   - Introduces **Iron Grates** (solid to Knight, passable by Firefly) and **Wooden Crates + Floor Pressure Plates**.
   - Knight pushes a crate onto a Red Pressure Plate to open a wind-chime passage; Firefly slips through a locked grate to pulse a Yellow Crystal that raises a wooden elevator lift for the Knight.
4. **Level 4 — Starlight Canopy (Vertical Climb & Feather-Boost)**
   - Whimsical giant treetops with **Bouncy Mushrooms** (auto-launch Knight high with a silly spring sound) and wide gaps that require **Starlight Feather-Boost** (Firefly hovers near Knight to grant golden floaty super-jumps).
   - Gentle playful **Grumpy Bats** blocking a branch until Firefly pulses to make them blush and flutter away.
5. **Level 5 — The Sleepy Dragon's Feast (Grand Finale)**
   - Wide celebratory playground combining every mechanic (1 crate puzzle, 1 dark alcove with starlight stones, 1 high grate crystal, 1 bouncy mushroom tower).
   - Goal: Gather **5 Festival Lanterns** around the level and bring them to the central **Grand Hearth**.
   - Finale: Lighting the hearth wakes a big, friendly, smiling pastel Dragon who sneezes rainbow fireworks across the screen, displays total Starberries found, and offers **"Play Again"** or **"Swap Roles & Replay!"**.

---

## 6. 100% Procedural Storybook Art & Animation (`src/art.js` & `src/renderer.js`)
Since there are no external sprite files, make the procedural Canvas art genuinely charming, rounded, and storybook-rich—**never flat placeholder boxes**:

- **Art Style:** Chunky rounded silhouettes, warm dark-brown/navy outlines (`lineWidth: 3`), soft vertical gradients, subtle highlights, and big expressive blinking eyes on every character and creature.
- **The Knight:** Round chibi-proportions with a shiny rounded helmet, bouncy red/teal plume feather that trails movement, tiny shield, expressive eyes peering from the visor, subtle side-to-side waddle tilt (`Math.sin(t * 14) * 0.08`) when running, squash (`scaleX: 1.2, scaleY: 0.8`) on landing, stretch (`scaleX: 0.85, scaleY: 1.18`) on jump launch, and puffs of dust at their feet.
- **The Firefly:** Chubby glowing golden-amber spirit with cute blinking eyes, fluttering translucent wings animated via high-frequency sine flapping, gentle figure-8 idle bob, trailing golden sparkle particles, and a soft additive radial light halo (`globalCompositeOperation = 'lighter'`).
- **Environment & Props:**
  - Grass tiles with scalloped tufts and tiny daisies; cave stone tiles with rounded pebbles and glowing moss; wooden crates with plank lines and corner nails; bouncy red-capped spotted mushrooms that visibly compress and spring back; faceted color-coded crystals that pulse and shoot glowing energy arcs toward the exact bridge/lift they activate.
  - Multi-layer parallax backgrounds (drifting clouds, rolling sunlit hills, distant castle spires, glowing cave stalactites, giant canopy leaves) plus floating ambient fireflies/dust motes.
  - Visual Hint System: If players stay near an unsolved crystal/plate for `8 seconds`, draw a soft dotted glowing trail linking the switch to its matching bridge/lift, plus a tiny bouncing Firefly or Knight icon bubble above the switch.

---

## 7. Procedural Web Audio Synthesizer (`src/audio.js`)
Zero external MP3/WAV dependencies. Synthesize warm, cozy, parent-friendly sounds using Web Audio API:
- Soft wooden marimba/xylophone notes for collectibles (rising C-major pentatonic scale as more Starberries are collected!).
- Warm harp shimmer chord for Firefly Starlight Pulse.
- Soft cartoon *boing* for jumps and bouncy mushrooms; gentle bubbly *bloop* for Bubble Rescue.
- Joyful triumphant arpeggio on Level Clear and celebratory chimes for the Dragon's fireworks.
- Unlock `AudioContext` cleanly on the first gamepad press or click; provide a Mute toggle (`M` or HUD icon).

---

## 8. Modular Project Structure
Keep every file clean, modular, and under ~350–450 lines so edits stay fast and bug-free:

```text
/
├── index.html          # Responsive centered 16:9 canvas container + minimal HUD overlay
├── style.css           # Storybook cozy styling, zero scrollbars, crisp TV display
└── src/
    ├── main.js         # Game state machine (TITLE, PLAYING, LEVEL_CLEAR, PAUSE, VICTORY) + main loop
    ├── input.js        # Dual Bluetooth Gamepad API polling, wake/reconnect, deadzones, role swap, KB/mouse fallback
    ├── audio.js        # Procedural Web Audio pentatonic chimes, boings, fanfares, mute toggle
    ├── art.js          # Reusable procedural Canvas drawing functions (Knight, Firefly, Dragon, tiles, props, icons)
    ├── entities.js     # Knight physics, Firefly flight, Starlight Pulse, Feather-Boost, Crates, Lifts, Bats
    ├── levels.js       # Data-driven definitions for all 5 handcrafted levels + tile/collision helpers
    ├── renderer.js     # Parallax backgrounds, lighting/darkness mask, particle system, hint trails, camera
    └── ui.js           # Visual-first Title Lobby, Bluetooth Pairing cards, Role-Swap overlay, Level Select
```

---

## 9. Phased Implementation Plan (Follow in Order)
Do **NOT** generate the entire codebase in one massive reply. Build, commit, and verify one milestone at a time:

- **Milestone 1 — Core Shell, Bluetooth Lobby & Playground:** Create `index.html`, `style.css`, `src/main.js`, `src/input.js`, `src/audio.js`, `src/art.js`, and a playable test room with both Knight (full jump feel, squash/stretch, crate pushing) and Firefly (free flight, Sparkle Mode Starlight Pulse, Feather-Boost, Bubble Rescue), plus the Title Screen Bluetooth Wake/Pairing Lobby, sleep/reconnect handling, and Role Swap UI.
- **Milestone 2 — Interactive Mechanics & Visual Polish:** Implement `src/entities.js` mechanics (color-coded Crystal Switches with energy arcs, Drawbridges, Elevators, Iron Grates, Pressure Plates, Starlight Stepping Stones, Bouncy Mushrooms, Grumpy Bats) and `src/renderer.js` darkness/light-cone masking, parallax backdrops, particle bursts, and visual hint trails.
- **Milestone 3 — All 5 Handcrafted Levels & Finale:** Implement `src/levels.js` with all 5 tested, guaranteed-solvable levels, level-clear High-Five confetti sequence, between-level Role Swap prompt, and the Level 5 Sleepy Dragon Fireworks Finale.
- **Milestone 4 — Kid-Testing Polish Pass:** Add visual Level Select cards on the Title Screen (so parents can jump straight to a favorite level), test non-standard Bluetooth mapping edge cases, and verify 100% compatibility on GitHub Pages with strictly relative paths (`./src/...`).
