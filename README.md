# Patch Forge — Balance Changes Maker

A single-file web app for designing balance-change sheets for game characters, with 3D extruded headers and numbers, arrow-patterned columns, and PNG export.

## Use it

### Desktop app (recommended)

Download the installer for your computer from the [Releases page](https://github.com/YurinaMaekawaReal/balance-changes-maker/releases/latest):

- **Windows:** `Patch-Forge-Setup-<version>.exe` (installer) or `Patch-Forge-Portable-<version>.exe` (no install). Windows may show "Windows protected your PC" because the app isn't code-signed: click *More info → Run anyway*.
- **macOS:** `Patch-Forge-<version>-<arch>.dmg` (`arm64` for Apple Silicon, `x64` for Intel). The app isn't notarized, so the first time right-click the app → *Open* → *Open*.
- **Linux:** `Patch-Forge-<version>.AppImage` (make it executable, then run it).

Your project autosaves to **Documents/Patch Forge/project.json** about a second after each change and when you close the window, with a timestamped backup every 10 minutes in **Documents/Patch Forge/backups** (the newest 50 are kept). *File → Open Save Folder* opens it. Exports use a normal save dialog. Everything works offline: fonts and the screenshot reader are bundled.

To move work over from the browser version: there, use *Export → Save project (.json)*; in the desktop app, use *Export → Load project (.json)*.

### Run from source

```bash
npm install
npm start
```

`npm run dist` builds installers for your own platform into `dist/`. Pushing a tag like `v1.0.1` builds all three platforms on GitHub Actions and attaches them to a release.

### In a browser

Open `index.html` in any modern browser. Work autosaves in that browser only, so keep a project file backup.

## Features

- **Timeline, single or patch view** — render one character's ticked sessions side by side, one session on its own with big 3D "before → after" numbers, or every character's changes in one patch (sessions with the same date text are grouped).
- **Multiple characters and roles** — one project holds a whole roster; each character can be Strike, Assault, Rapid, Support or Technical, which sets their background color and role icon (icons in `assets/roles/`, also embedded in `index.html`).
- **Verdicts** — Buff, Nerf, Rework and Adjust, each with its own color and arrow pattern (up, down, circular, two-way).
- **Stats and notes** — per-level stat tables colored automatically (set "lower is better" for things like reload time), or free-text notes.
- **Skill images** — click or drop an image onto each ability; empty transparent edges are trimmed automatically, with a global and per-image size; optionally hide the name.
- **7 presets** — Neon Arena, Classic Panels, Holo Chrome, Comic Burst, Esports Minimal, Tactical Ops, Royal Gold; every option is editable afterwards.
- **3D type controls** — depth, angle, outline, glow, face finish, plus rotation / slant / turn for the big numbers.
- **Jump to a change** — click any stat on the preview (or use the jump list) to open it in the editor.
- **Read values from a screenshot** — on any stat or ability, upload or paste a screenshot, drag boxes over the parts to read, fix the recognized text if needed, then apply. Text recognition runs in your browser with [Tesseract.js](https://github.com/naptha/tesseract.js) (files in `ocr/`, Apache-2.0); nothing is uploaded. Serve the folder over http(s) (e.g. GitHub Pages) to use the bundled files; when opened as a local file it loads them from the jsDelivr CDN instead.
- **Export** — PNG at 1×–4×; save and load the whole project as `.json`. Work autosaves in the browser (IndexedDB) and, in the claude.ai version, to your claude.ai account.
