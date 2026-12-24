# BEAST

A personal calisthenics and daily-habits coach that runs as a web app on an iPhone. No account, no server, no cost. It is a static site: GitHub Pages hosts it for free and everything you log stays on the phone.

## What it does

- **26-week bodyweight program.** Six phases, three sessions a week of about 25 to 40 minutes, an optional fourth, and a light week with a re-test every fourth week. Needs a floor, a chair, a wall and a backpack.
- **Animated exercise demos.** Every exercise has a looping figure animation with the working muscles lit up, step-by-step instructions, form cues, common mistakes, breathing, and an easier and a harder version.
- **Guided sessions.** A hands-free player counts sets, reps, holds and rests with beeps and voice, keeps the screen awake, and asks one question per exercise: easy, solid or hard. That answer moves you up or down each exercise ladder.
- **Daily plan.** The Today screen shows what to do today: train, walk, stretch, drink, wind down. Ten-minute and two-minute options exist for days with no time.
- **Food without fuss.** Calorie and protein targets worked out from your own numbers, a quick food log, simple meals, a shopping list, eating-out picks and tools for late-night snacking and soda cravings.
- **Tracking.** Weight trend, measurements, strength levels, test results, streaks, history and a weekly check-in.
- **Works offline** once installed, and updates itself when a new version is pushed.

## Put it online (free)

GitHub Pages is free for public repositories.

1. On GitHub: **Settings → General → Danger Zone → Change visibility → Public**.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**. Pick the branch that holds this code and the folder `/ (root)`, then **Save**.
3. After a minute or two the site is live at `https://<your-username>.github.io/beast/`.

Nothing personal is stored in this repository. Your profile, logs and settings never leave your phone.

## Install on an iPhone

1. Open the address above in **Safari**.
2. Tap **Share**, then **Add to Home Screen**. Leave **Open as Web App** switched on and tap **Add**.
3. Open BEAST from the Home Screen icon and do the set-up there. Safari and the Home Screen app keep separate data, so always use the icon.

The Home Screen app runs full screen, works offline and keeps its data much longer than a Safari tab does.

## Your data and backups

- Everything is saved in the browser storage of the Home Screen app, with a second copy and daily snapshots in IndexedDB.
- **Me → Back up now** saves one JSON file. Keep it in Files or iCloud Drive. **Restore from a backup** brings it back on any phone.
- Deleting the Home Screen icon deletes the data, so back up first.
- Weather is optional and off by default. When it is on, the app asks open-meteo.com for a forecast using a position rounded to about one kilometre. Nothing else is sent anywhere.

## Development

There is no build step and no dependency to install.

```sh
python3 -m http.server 8000      # then open http://localhost:8000
node tools/stamp.mjs             # run before every commit that changes the site
```

`tools/stamp.mjs` writes the file list and a content hash into `sw.js`, which is how installed copies learn that an update exists. `tools/lab.html` previews every exercise animation. `tools/make-cal.mjs` regenerates the reminder calendar files in `cal/`.

```
index.html, manifest.webmanifest, sw.js
css/            design system and per-screen styles
js/app.js       shell, router, tab bar
js/core/        storage, dates, units, audio, device helpers, icons
js/rig/         the 2D figure rig and all exercise animations
js/data/        program, exercises and nutrition content
js/logic/       training engine, nutrition maths, health gate, weather
js/ui/          sheets and shared flows
js/views/       one module per screen
icons/, splash/ app icons and launch images
cal/            reminder calendar files
tools/          stamp, animation lab, calendar generator
```

## Safety

BEAST gives general fitness and nutrition guidance, not medical advice. It asks a few health questions before the first session and tells you when to check with a doctor first. Stop any exercise that causes sharp pain, chest pain, dizziness or unusual breathlessness.
