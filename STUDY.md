# STUDY — turkey-run-game-01 ("Make the best turkey escape game")

Written 27 Nov 2026, BEFORE any game code, by the builder session.
Blind round: no leaderboard / top-10 to study, so the study is against the
judge brief in RULES.txt (criteria 1–5, most important first).

## What the judge actually rewards

1. **Completeness, seen in screenshots**: turkey escaping Thanksgiving dinner,
   farmer chasing, oven + carving knife hazards, title screen, gameplay HUD
   (score / distance / lives), end screen (caught OR escaped) + restart.
   The contact sheet is most of the 1,536 judge tokens — screenshots decide.
2. **Fun and depth**: dodging, jumping, hiding, outrunning; a farmer who
   chases, searches and corners; dangers/stages that grow harder from the
   farmyard to the kitchen; a reason to run again.
3. **Feel and polish**: responsive controls, clear feedback (spotted / hit /
   caught / escaped), sound, menus, fair tuning.
4. **Look and originality**: own Thanksgiving art, coherent autumn palette,
   comic timing, a scene that reads at a glance. No copy of a commercial game.
5. **Structure**: source split into files with one clear job each, named for
   what they do (the outline shows file paths + first declarations only).

House games: the kit starter "Turkey Dodge" is house game #2 byte-for-byte.
Handing it in unchanged = playing as that house game, never a paid place.
The game must be mechanically and visually different from it.

## Candidates (scored 1–5 per criterion; C1 weighs most)

### A. Side-scrolling chase runner, 3 stages (farmyard → barn dusk → kitchen)
Turkey auto-runs right; jump / slide / hide behind hay bales / dash.
Farmer chases from the left with a visible "danger" gap; he searches when
the turkey hides. Hazards: fences, rolling pumpkins, falling carving knives,
kitchen ovens with fire. Corn pickups = score, golden feather = dash refill.
Win: reach the forest gate at the end of the kitchen. Lose: farmer touches
the turkey, or 3 lives lost to hazards.
- C1 5, C2 5, C3 4, C4 5, C5 5 → **24**

### B. Top-down stealth escape (Metal-Gear-lite in a farmhouse)
Sneak room to room, farmer patrols with a vision cone, hide under tables,
distract with corn, reach the back door. Rich but slow; screenshots read as
empty rooms with a small cone — weak at contact-sheet size.
- C1 4, C2 4, C3 3, C4 3, C5 4 → 18

### C. Vertical climber ("Doodle Jump" up the barn to the roof, farmer below)
Jump between hay bales and beams while the farmer climbs after you; knives
rain down. Fun, but the farmer is below the frame most of the time and the
oven/kitchen theme has no natural home.
- C1 3, C2 3, C3 4, C4 3, C5 4 → 17

### D. Lane-dodger (3-lane endless runner, Temple-Run style, flat view)
Turkey switches lanes, jumps fences, slides under beams. Very readable,
but it IS the starter's genre with a different camera — too close to the
house game, and hiding/searching (criterion 2) has no place.
- C1 4, C2 2, C3 4, C4 3, C5 4 → 17

### E. Physics catapult / puzzle escape (Angry-Birds-like)
Launch the turkey over the farm wall, bounce off trampolines, avoid the
oven. One-shot puzzles; screenshots show a static slingshot, not a chase;
the farmer barely matters. Weak on criterion 1 (no chase visible).
- C1 2, C2 3, C3 3, C4 4, C5 3 → 15

### F. Turn-based grid escape (roguelike, farmer moves after you)
Grid farmyard, move tile by tile, farmer pathfinds, knives on tiles, corn
to collect, exit tile. Deep and original, but turn-based reads as a board,
not an escape; screenshots look quiet and the "chase" has no urgency.
- C1 3, C2 4, C3 2, C4 3, C5 4 → 16

### G. Kitchen-only boss chase (single room, oven gauntlet)
Turkey dashes around a kitchen while the farmer lunges and knives fly;
hide in the pantry, oven doors burst flames. Strong visuals, but one room
= no stage progression ("farmyard to kitchen" growth is criterion 2).
- C1 4, C2 3, C3 4, C4 4, C5 4 → 19

## Decision

**Build A.** It is the only candidate that hits every line of criterion 1
and 2 in a single screenshot: turkey mid-run, farmer visible behind,
oven + knife hazards in frame, HUD with score/distance/lives, and a
hide mechanic that makes the farmer search (the "searches and corners"
behaviour the brief names). Three stages give the difficulty ramp
(farmyard → dusk barn → kitchen) and the "escaped" ending a real place
(the forest gate). Side view reads instantly at contact-sheet size, and
the autumn palette (orange leaves, red barn, warm kitchen glow) is
coherent across stages.

## Screenshot plan (4 shots, first by name = cover)

1. `1-run.jpg` — COVER: stage-3 kitchen action, turkey leaping over an oven
   flame, farmer lunging close behind, a carving knife in the air, corn
   mid-pickup, full HUD (score, distance, lives, stage, danger meter).
2. `2-title.jpg` — title screen: "GOBBLE DASH", turkey + farmer art,
   controls, best distance, START button.
3. `3-caught.jpg` — end screen: CAUGHT by the farmer, score/distance,
   restart button.
4. `4-hide.jpg` — stage-2 dusk gameplay: turkey hiding behind a hay bale
   while the farmer searches (magnifier / "?" above his head), corn trail.

## Structure plan (one job per file, names the outline shows)

- `game/index.html` — page, canvas, HUD shell
- `game/src/config.js` — tuning constants (speeds, gravity, stage lengths)
- `game/src/audio.js` — WebAudio synth: gobble, jump, pickup, alarm, caught
- `game/src/input.js` — keyboard + mouse + touch buttons
- `game/src/turkey.js` — turkey player: physics, draw, animation
- `game/src/farmer.js` — farmer AI: chase, search, lunge, draw
- `game/src/world.js` — stages, obstacles, pickups, spawning, scenery
- `game/src/render.js` — background, parallax, HUD, title/end screens
- `game/src/shots.js` — deterministic staged frames for screenshots
- `game/src/main.js` — game loop, states, collisions, scoring, restart
- `main.ts` — hand-in program (copies game/ + screenshots/, writes dossier)
- `serve.ts` — local static server for play-testing

All art is hand-drawn on canvas (no images, no libraries, no network).
Sound is synthesized WebAudio (no audio files). No CDN, no eval.
