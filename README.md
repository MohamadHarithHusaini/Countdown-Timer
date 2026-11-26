# Countdown Timer

A full-screen countdown timer you design yourself: background image, logo, title, sub-message, progress bar or ring, and an end screen. Plain HTML, CSS and JavaScript, with no build step. It runs on GitHub Pages or straight from your computer (double-click `index.html`).

Based on the idea of [JCode-gh/stream-countdown-timer](https://github.com/JCode-gh/stream-countdown-timer) (MIT), rewritten as plain HTML.

## Files

| File | What it is |
|---|---|
| `index.html` | Page structure (setup page + full-screen display) |
| `style.css` | Look of the setup page and the display |
| `app.js` | Everything else: settings, preview, countdown, saving |

## Put it on GitHub Pages

1. On GitHub, create a new repository (e.g. `countdown-timer`). It needs to be **Public** for free GitHub Pages.
2. Click **Add file → Upload files** and upload `index.html`, `style.css`, `app.js` and `README.md`. Commit.
3. Go to **Settings → Pages**. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch to **main** and folder to **/ (root)**. Save.
4. After a minute or so your timer is live at `https://<your-username>.github.io/countdown-timer/`.

## Using it

**Setup page**
- Set the duration (h / m / s) at the top.
- Each section on the left controls one item on screen: Background, Timer digits, Title, Sub-message, Logo, Progress, End screen.
- Use the **Show** tick box on a section to turn that item on or off.
- Drag items around in the preview to position them, or use the Left↔Right / Top↕Bottom sliders.
- Switch the preview between **Countdown view** and **End screen view**.

**Saving**
- Your design saves automatically, but only in *that* browser on *that* computer.
- **Export design** downloads a `.json` file containing all settings and images. Use **Import design** on another computer or browser to load it.
- Keep a copy of the exported file as a backup. Clearing browser data deletes the saved design.

**Running**
- Click **Start countdown**. It opens full screen.
- Keys: **Space** pause/resume · **R** restart · **F** full screen on/off · **Esc** exit full screen, then press Esc again to go back to setup.
- The control bar and mouse pointer hide after 2.5 seconds; move the mouse to bring them back.
- While the countdown runs, the screen is kept from going to sleep (in browsers that support this).

## Notes

- Sizes are a percentage of the screen width, so the preview matches what shows on any 16:9 screen.
- Large images make the exported file bigger. Images around 1920×1080 are plenty for a background.
- Your images stay in your browser. They are never uploaded to GitHub unless you put them in the repo yourself.
