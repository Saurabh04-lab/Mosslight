# Mosslight — A Glowing Grove Adventure 🌿

A small, self-contained vine-swinging arcade adventure. Hold to catch a vine, release to fly, gather fireflies, avoid thorn pods, and reach the moon gate.

<p align="center">
  <strong>🌿 Play in your browser · ✨ Explore 1,200 groves · 📱 Download the Android APK</strong>
</p>

---

## 🎮 Play and Download

### Play in Browser

Play Mosslight directly in your browser without installing anything.

**[🌐 Play Mosslight on Vercel](https://YOUR-VERCEL-PROJECT.vercel.app)**

> Replace `YOUR-VERCEL-PROJECT` with your actual Vercel project name after deployment.

### Download Android App

**[📱 Download Mosslight for Android (APK)](./Mosslight.apk)**

The Android APK is included in the repository root. You can also download it directly from the game title screen using the **Download Android App** option.

---

## ✨ Features

- **1,200 Procedurally Generated Groves** — Explore 1,200 unique levels across 40 chapters.
- **Three Visual Themes** — Discover different glowing grove environments.
- **Vine-Swinging Gameplay** — Hold to catch vines and release to launch forward.
- **Firefly Collection** — Gather glowing fireflies and build score multipliers.
- **Dynamic Hazards** — Avoid thorn pods and protect your hearts.
- **Star Rating System** — Earn up to three stars by completing challenges.
- **Grove Map** — Explore chapters and track your progress.
- **Sound Effects and Music** — Enjoy generated background music and interactive sound effects.
- **Responsive Gameplay** — Play on desktop, tablets, and mobile devices.
- **Local Progress Saving** — Your game progress is saved using browser `localStorage`.
- **Android APK Download** — Access the Android application from the game menu.

### Built With

| Technology | Purpose |
|---|---|
| HTML5 | Game structure and interface |
| CSS3 | Visual design and responsive layout |
| JavaScript | Game mechanics, rendering, physics, and audio |
| Canvas API | Game graphics and animations |
| Web Audio API | Sound effects and background music |
| LocalStorage | Local game progress |

---

## 🕹️ Controls

| Action | Desktop | Mobile / Touch |
|---|---|---|
| Catch a vine | Hold `Space` or press and hold the play area | Press and hold the screen |
| Release and fly | Release `Space` or pointer | Release your finger |
| Pause / Resume | `Esc` or `P` | Pause button |
| Restart current grove | `R` | In-game restart option |
| Toggle sound | `M` or sound button | Sound button |

---

## 💻 Run Locally

Mosslight is a standalone HTML5 game. No framework, package installation, backend, or build process is required.

### Requirements

- A modern web browser.
- Git (optional).
- Python (optional, for local HTTP server).

### Method 1: Open Directly

1. Download or clone this repository.
2. Extract the project files.
3. Open `index.html` in your browser.
4. Start playing!

### Method 2: Run Using Python

Open a terminal inside the project folder and execute:

```bash
python -m http.server 8000
```

Now open:

```text
http://localhost:8000
```

---

## 🚀 Deploy to Vercel

Mosslight is a static website and can be deployed directly to Vercel without a build process.

### Deployment Steps

1. Upload the project to GitHub.
2. Open [Vercel](https://vercel.com/).
3. Sign in using your GitHub account.
4. Select **Add New → Project**.
5. Import your `Mosslight` repository.
6. Configure the project:

| Setting | Value |
|---|---|
| Framework Preset | Other |
| Root Directory | `./` |
| Build Command | Leave empty |
| Output Directory | `.` |
| Install Command | Leave empty |

7. Click **Deploy**.
8. Once deployment is complete, open your generated Vercel URL.

Your game will now be playable directly in a browser.

The Android download will be available at:

```text
https://YOUR-VERCEL-PROJECT.vercel.app/Mosslight.apk
```

### Automatic Deployment

After connecting GitHub to Vercel, every new commit pushed to the connected production branch can automatically trigger a new deployment.

---

## 📤 Upload to GitHub

Follow these steps to upload Mosslight using Git Bash on Windows.

### Step 1: Create a GitHub Repository

1. Open [GitHub](https://github.com/).
2. Click **New Repository**.
3. Enter the repository name:

```text
Mosslight
```

4. Choose Public or Private.
5. For the simplest initial upload, do not initialize the repository with a README, `.gitignore`, or license.
6. Click **Create Repository**.

### Step 2: Open the Project Folder

Extract the `Mosslight-GitHub-Ready` folder.

Open Git Bash inside that folder.

Example:

```bash
cd "/c/Users/saura/Desktop/Mosslight-GitHub-Ready"
```

Change the path according to where you extracted your project.

### Step 3: Upload to GitHub

Execute these commands one by one:

```bash
git init
git branch -M main
git add .
git status
git commit -m "Initial Mosslight release"
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/Mosslight.git
git push -u origin main
```

Replace `YOUR-GITHUB-USERNAME` with your actual GitHub username.

If Git reports that `origin` already exists, use:

```bash
git remote set-url origin https://github.com/YOUR-GITHUB-USERNAME/Mosslight.git
git push -u origin main
```

Your project will now be uploaded to GitHub.

---

## 📁 Project Structure

```text
Mosslight/
│
├── index.html
│   └── Game layout and interface
│
├── styles.css
│   └── Styling and responsive design
│
├── game.js
│   └── Game mechanics, physics, rendering,
│       controls, audio, and save system
│
├── Mosslight.apk
│   └── Android application package
│
├── .gitignore
│   └── Files excluded from Git
│
└── README.md
    └── Project documentation
```

---

## 📱 Android App

Mosslight also provides an Android APK build.

**[⬇️ Download Mosslight APK](./Mosslight.apk)**

Installation:

1. Download the APK to your Android device.
2. Open the downloaded APK.
3. Allow installation from the relevant source if Android requests permission.
4. Complete the installation.
5. Open Mosslight and start playing.

> The APK is distributed directly through this repository. It is not currently published on the Google Play Store.

---

## 💾 Game Progress

- Game progress is saved locally using browser `localStorage`.
- Progress remains available in the same browser profile.
- Progress does not automatically synchronize between devices or browsers.
- Clearing browser storage may remove saved progress.

---

## 🔧 Technical Information

- **Project Type:** HTML5 Arcade Game
- **Architecture:** Client-side, standalone
- **Frontend:** HTML5, CSS3, JavaScript
- **Rendering:** HTML Canvas API
- **Audio:** Web Audio API
- **Storage:** Browser LocalStorage
- **Backend:** Not required
- **Build System:** Not required
- **Deployment:** GitHub Pages or Vercel
- **Android Distribution:** APK

---

## 📌 Important Notes

- Keep `index.html`, `styles.css`, and `game.js` in the same directory.
- Keep the APK filename as `Mosslight.apk` unless you update the download links.
- Vercel serves the game as a static website.
- The browser version does not require a backend or external runtime dependencies.
- Android installation may require permission to install applications from your browser or file manager.

---

## 📄 License

No license has currently been specified for this project.

A license can be added later to define how others may use, modify, and distribute the source code.

---

<p align="center">
  <strong>🌿 Mosslight</strong>
  <br>
  A Glowing Grove Adventure
  <br><br>
  ✨ Swing · Collect · Explore · Discover ✨
</p>
