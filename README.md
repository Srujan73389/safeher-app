# SafeHer Advanced

A lightweight, mobile-first **Personal Safety & Emergency Support Progressive Web App (PWA)** built with vanilla HTML, CSS, and JavaScript. Designed to work directly in modern mobile and desktop browsers with zero backend dependencies—all contacts, last known coordinates, and audio recordings stay locally on the user's device.

> [!WARNING]
> **Disclaimer:** SafeHer Advanced is a browser-based personal safety aid and student project—not a certified emergency-response service. In immediate danger, contact local emergency services directly (e.g., **112** in India).

---

## Key Features

### Emergency SOS & Alerting
- **Hold-to-Trigger SOS (2 seconds):** Prevents accidental activations via pointer hold detection (`pointerdown` / `pointerup`).
- **5-Second Cancellable Countdown:** Displays a live countdown with a **Cancel alert** button before triggering.
- **Emergency SMS Preparation:** Opens the device's native messaging app (`sms:`) pre-filled with an emergency alert, live coordinates, Google Maps link, and GPS accuracy for all saved trusted contacts *(requires user confirmation to tap Send)*.
- **Built-in Web Audio Siren:** Synthesizes a loud oscillating alarm (`AudioContext` sawtooth wave + LFO) that activates on SOS or via the manual **Start / Stop siren** toggle.
- **Vibration Pattern:** Triggers tactile SOS vibration (`navigator.vibrate`) on supported mobile devices.
- **Quick Call 112:** Confirmation-gated button to launch the phone dialer for India's national emergency number (`112`).

### Live GPS & Location Sharing
- **Continuous Geolocation Tracking:** Uses `navigator.geolocation.watchPosition` (`enableHighAccuracy: true`) to display real-time latitude/longitude, estimated accuracy in meters, and last update timestamp.
- **Offline Last-Known Fallback:** Caches the most recent GPS fix in `localStorage` (`safeher.lastPosition`) so coordinates remain accessible if GPS temporarily drops.
- **One-Tap Share & Copy:** Uses the native **Web Share API** (`navigator.share`) with SMS fallback, plus one-click clipboard copy (`Copy map link`) for a Google Maps URL.

### Trusted Emergency Contacts
- **Local Contact Management:** Add and remove trusted contacts with input validation (minimum 7 digits).
- **On-Device Storage:** Persisted in browser `localStorage` (`safeher.contacts.v2`)—no external server or account required.
- **Direct Dial:** Each saved contact has a one-tap **Call** (`tel:`) button.

### Quick Safety Tools
- **Shake SOS:** Uses `DeviceMotionEvent` accelerometer readings (including iOS `requestPermission()` support) to trigger the 5-second SOS countdown when the phone is shaken sharply.
- **Voice SOS:** Uses the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, configured for `en-IN`) to listen for `"help"`, `"sos"`, or `"emergency"`.
- **Fake Call Simulation:** Full-screen incoming call simulation (using your first saved contact's name or `"Trusted caller"`) with **Answer** and **Decline** buttons to help exit uncomfortable situations.

### Personal Evidence (Local Audio Recorder)
- **Browser Audio Capture:** Records microphone audio locally using `navigator.mediaDevices.getUserMedia` and `MediaRecorder`.
- **Instant Local Download:** Generates a downloadable `.webm` file (`safeher-emergency-recording.webm`) stored purely on the device unless manually shared.

### Device Status & India Helplines
- **Connectivity & Battery Badges:** Real-time `Online` / `Offline` status and battery percentage/charging indicator (`navigator.getBattery()`).
- **One-Tap India Helplines:** Direct `tel:` cards for **112** (All emergencies), **1091** (Women helpline), **181** (Women in distress), and **100** (Police).

### Progressive Web App (PWA)
- **Installable:** Configured via `manifest.json` and `beforeinstallprompt` for Android/desktop installation and `apple-touch-icon` metadata for iOS **Add to Home Screen**.
- **Offline App-Shell Caching:** Service Worker (`sw.js`) caches `index.html`, `style.css`, `app.js`, `manifest.json`, and app icons so the app opens even without internet after its first load.
- **Adaptive Light / Dark Theme:** Automatically follows system `prefers-color-scheme` preferences.

---

## Project Structure

```text
safeher-app/
├── index.html      # Semantic app layout, PWA metadata, and UI sections
├── style.css       # Responsive mobile-first styling and light/dark theme variables
├── app.js          # Core logic (SOS, GPS, contacts, siren, shake, voice, recorder, SW)
├── manifest.json   # PWA manifest for standalone mobile installation
├── sw.js           # Service worker for offline app-shell caching
├── icon.svg        # Vector app icon
├── icon-192.png    # PWA home-screen icon (192x192)
├── icon-512.png    # PWA splash/store icon (512x512)
├── README.md       # Project documentation
└── README.txt      # Original setup & testing quick-reference
```

---

## Running Locally

Because Service Workers, GPS, Microphone, and Motion Sensors require a secure context (`localhost` or `https://`), **serve the folder through a local web server** rather than opening `index.html` via `file://`.

### Option 1: VS Code Live Server
1. Open the project folder in **Visual Studio Code**.
2. Install the **Live Server** extension.
3. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python HTTP Server
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

---

## Deploying to Vercel (Recommended for Mobile Use)

Hosting on **Vercel** provides automatic `https://`, enabling full mobile support for GPS, Microphone, Shake SOS, and PWA installation:

1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) and click **Add New → Project**.
3. Import your `safeher-app` GitHub repository.
4. Keep the default settings (**Framework Preset:** `Other`, **Root Directory:** `./`, no build command needed) and click **Deploy**.
5. Open the generated `https://...vercel.app` link on your phone and tap **Install app** / **Add to Home Screen**.

---

## Browser Limitations & Safe Testing

* **No Auto-Send / Auto-Dial:** Browsers cannot silently send SMS messages or place phone calls without user interaction—the app opens your native Messages/Dialer app pre-filled, and you must tap Send or Call.
* **Static Location Links:** SOS/Share sends a Google Maps link of your coordinates at that moment; continuous background tracking is not supported in browser-only apps.
* **API & Hardware Support:**
  * `Shake SOS` requires a device with accelerometer sensors over `https://`.
  * `Voice SOS` depends on browser `SpeechRecognition` support (e.g., Chrome/Edge) and may require internet connectivity.
  * `Battery` indicator relies on `navigator.getBattery()` (supported primarily in Chromium browsers).
* **Safe Testing:** Always test using dummy numbers or a secondary phone you control. **Never** test SOS or helpline calls against real emergency numbers (`112`, `100`, `1091`, `181`).
