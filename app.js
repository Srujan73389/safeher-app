"use strict";

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "safeher.contacts.v2";
let contacts = loadContacts();
let currentPosition = null;
let countdownTimer = null;
let countdownValue = 5;
let holdTimer = null;
let sirenContext = null;
let sirenOscillator = null;
let motionEnabled = false;
let recognition = null;
let mediaRecorder = null;
let recordedChunks = [];
let recordingUrl = null;
let deferredInstallPrompt = null;

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3000);
}
function loadContacts() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveContacts() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts)); }
  catch { toast("Could not save contacts on this device."); }
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
}
function renderContacts() {
  const list = $("contactList");
  if (!contacts.length) {
    list.innerHTML = '<li class="muted">No contacts saved yet. Add someone you trust.</li>';
    return;
  }
  list.innerHTML = contacts.map((contact, index) => {
    const safePhone = String(contact.phone || "").replace(/[^\d+]/g, "");
    const safeName = escapeHTML(contact.name);
    return `
    <li>
      <div class="contact-info"><b>${safeName}</b><span>${escapeHTML(contact.phone)}</span></div>
      <a class="call-link" href="tel:${safePhone}" aria-label="Call ${safeName}">Call</a>
      <a class="msg-link" href="sms:${safePhone}" aria-label="Message ${safeName}">Msg</a>
      <button class="remove-contact" data-index="${index}" aria-label="Remove contact">✕</button>
    </li>`;
  }).join("");
}
$("contactForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("contactName").value.trim();
  const phone = $("contactPhone").value.trim().replace(/[^\d+]/g, "");
  if (!name || phone.replace(/\D/g, "").length < 7) {
    toast("Enter a name and a valid phone number.");
    return;
  }
  contacts.push({ name, phone });
  saveContacts();
  renderContacts();
  event.target.reset();
  toast("Trusted contact saved.");
});
$("contactList").addEventListener("click", event => {
  const button = event.target.closest("[data-index]");
  if (!button) return;
  contacts.splice(Number(button.dataset.index), 1);
  saveContacts();
  renderContacts();
  toast("Contact removed.");
});
renderContacts();

function updateNetwork() {
  const online = navigator.onLine;
  $("networkStatus").textContent = online ? "Online" : "Offline";
  $("networkStatus").classList.toggle("online", online);
  $("networkStatus").classList.toggle("offline", !online);
}
addEventListener("online", updateNetwork);
addEventListener("offline", updateNetwork);
updateNetwork();

async function updateBattery() {
  if (!navigator.getBattery) {
    $("batteryStatus").textContent = "Battery: unsupported";
    return;
  }
  try {
    const battery = await navigator.getBattery();
    const draw = () => {
      $("batteryStatus").textContent = `Battery: ${Math.round(battery.level * 100)}%${battery.charging ? " ⚡" : ""}`;
    };
    draw();
    battery.addEventListener("levelchange", draw);
    battery.addEventListener("chargingchange", draw);
  } catch {
    $("batteryStatus").textContent = "Battery: unavailable";
  }
}
updateBattery();

function mapLink(position) {
  return `https://maps.google.com/?q=${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}`;
}
function showPosition(position) {
  currentPosition = {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    timestamp: Date.now()
  };
  try { localStorage.setItem("safeher.lastPosition", JSON.stringify(currentPosition)); } catch {}
  $("coordinates").textContent = `${currentPosition.latitude.toFixed(5)}, ${currentPosition.longitude.toFixed(5)}`;
  $("locationInfo").textContent = `Accuracy approximately ±${Math.round(currentPosition.accuracy)} metres · updated ${new Date().toLocaleTimeString()}`;
}
function loadLastPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem("safeher.lastPosition"));
    if (saved) {
      currentPosition = saved;
      $("coordinates").textContent = `${saved.latitude.toFixed(5)}, ${saved.longitude.toFixed(5)}`;
      $("locationInfo").textContent = `Last known location · accuracy approximately ±${Math.round(saved.accuracy)} metres`;
    }
  } catch {}
}
function startLocation() {
  loadLastPosition();
  if (!("geolocation" in navigator)) {
    $("locationInfo").textContent = "Location is not supported by this browser.";
    return;
  }
  navigator.geolocation.watchPosition(showPosition, error => {
    const message = error.code === 1 ? "Location permission denied. Allow it in browser settings." :
      "Could not get a fresh GPS fix. Showing last known location if available.";
    $("locationInfo").textContent = message;
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
startLocation();

$("copyLocation").addEventListener("click", async () => {
  if (!currentPosition) return toast("Location is not available yet.");
  const link = mapLink(currentPosition);
  try {
    await navigator.clipboard.writeText(link);
    toast("Map link copied.");
  } catch {
    prompt("Copy your location link:", link);
  }
});
$("shareLocation").addEventListener("click", async () => {
  if (!currentPosition) return toast("Location is not available yet.");
  const message = `My current location: ${mapLink(currentPosition)}`;
  if (navigator.share) {
    try { await navigator.share({ title: "My SafeHer location", text: message }); }
    catch (error) { if (error.name !== "AbortError") toast("Sharing was not available."); }
  } else {
    openSMS(contacts.map(c => c.phone), message);
  }
});

function openSMS(numbers, message) {
  if (!numbers.length) {
    toast("Add an emergency contact first. You can call 112 if in immediate danger.");
    return;
  }
  const separator = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "&" : "?";
  const recipients = numbers.join(",");
  window.location.href = `sms:${recipients}${separator}body=${encodeURIComponent(message)}`;
}
function emergencyMessage() {
  const locationText = currentPosition
    ? `My location: ${mapLink(currentPosition)} (accuracy about ${Math.round(currentPosition.accuracy)} m).`
    : "My current location is not available.";
  return `EMERGENCY: I need help. ${locationText} Please contact me immediately.`;
}

function startCountdown(source = "SOS button") {
  if (countdownTimer) return;
  countdownValue = 5;
  $("countdownNumber").textContent = countdownValue;
  $("countdownPanel").hidden = false;
  $("sosMessage").textContent = `Emergency alert started by ${source}. Cancel if this was accidental.`;
  countdownTimer = setInterval(() => {
    countdownValue -= 1;
    $("countdownNumber").textContent = countdownValue;
    if (countdownValue <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      $("countdownPanel").hidden = true;
      activateEmergency();
    }
  }, 1000);
}
function cancelCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = null;
  $("countdownPanel").hidden = true;
  $("sosMessage").textContent = "Alert cancelled. You can start again when needed.";
  toast("Emergency countdown cancelled.");
}
$("cancelCountdown").addEventListener("click", cancelCountdown);

function activateEmergency() {
  if (navigator.vibrate) navigator.vibrate([300, 100, 300, 100, 700]);
  startSiren();
  $("sosMessage").textContent = "Emergency message prepared. Review it and tap Send in your messaging app.";
  const message = emergencyMessage();
  if (contacts.length) openSMS(contacts.map(c => c.phone), message);
  else {
    toast("No trusted contacts saved. Use the Call 112 button if needed.");
    $("sosMessage").textContent = "No contacts saved. Use Call 112 if you need emergency assistance.";
  }
}
function holdStart(event) {
  event.preventDefault();
  $("sosButton").classList.add("holding");
  holdTimer = setTimeout(() => {
    holdTimer = null;
    $("sosButton").classList.remove("holding");
    startCountdown("SOS button");
  }, 2000);
}
function holdEnd() {
  if (holdTimer) clearTimeout(holdTimer);
  holdTimer = null;
  $("sosButton").classList.remove("holding");
}
$("sosButton").addEventListener("pointerdown", holdStart);
["pointerup", "pointerleave", "pointercancel"].forEach(name => $("sosButton").addEventListener(name, holdEnd));
$("sosButton").addEventListener("contextmenu", event => event.preventDefault());
$("call112Button").addEventListener("click", () => {
  if (confirm("Open your phone app to call India's emergency number 112?")) window.location.href = "tel:112";
});

function startSiren() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return toast("Siren audio is not supported in this browser.");
    if (sirenOscillator) return;
    sirenContext = sirenContext || new AudioContextClass();
    if (sirenContext.state === "suspended") sirenContext.resume();
    const oscillator = sirenContext.createOscillator();
    const gain = sirenContext.createGain();
    const lfo = sirenContext.createOscillator();
    const depth = sirenContext.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = 850;
    lfo.frequency.value = 1.4;
    depth.gain.value = 420;
    gain.gain.value = 0.16;
    lfo.connect(depth);
    depth.connect(oscillator.frequency);
    oscillator.connect(gain);
    gain.connect(sirenContext.destination);
    oscillator.start();
    lfo.start();
    sirenOscillator = { oscillator, lfo, gain };
    $("sirenButton").textContent = "Stop siren";
  } catch {
    toast("Could not start siren. Check device audio settings.");
  }
}
function stopSiren() {
  if (!sirenOscillator) return;
  try {
    sirenOscillator.gain.gain.setTargetAtTime(0, sirenContext.currentTime, 0.04);
    sirenOscillator.oscillator.stop(sirenContext.currentTime + 0.2);
    sirenOscillator.lfo.stop(sirenContext.currentTime + 0.2);
  } catch {}
  sirenOscillator = null;
  $("sirenButton").textContent = "Start siren";
}
$("sirenButton").addEventListener("click", () => sirenOscillator ? stopSiren() : startSiren());

/* Shake-to-SOS: user must explicitly enable it; browser/device permission may be required. */
$("shakeButton").addEventListener("click", async () => {
  if (motionEnabled) {
    motionEnabled = false;
    $("shakeStatus").textContent = "Not enabled";
    $("shakeButton").querySelector("b").textContent = "Shake SOS";
    return;
  }
  try {
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== "granted") return toast("Motion permission was not granted.");
    }
    if (!("DeviceMotionEvent" in window)) return toast("Motion detection is not supported here.");
    motionEnabled = true;
    $("shakeStatus").textContent = "Enabled · shake phone";
    $("shakeButton").querySelector("b").textContent = "Disable shake";
    toast("Shake SOS enabled. Test carefully.");
  } catch {
    toast("Could not enable motion detection. Try HTTPS on a supported phone.");
  }
});
let lastShakeAt = 0;
addEventListener("devicemotion", event => {
  if (!motionEnabled || countdownTimer) return;
  const a = event.accelerationIncludingGravity;
  if (!a) return;
  const strength = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
  const now = Date.now();
  if (strength > 25 && now - lastShakeAt > 6000) {
    lastShakeAt = now;
    startCountdown("shake detection");
  }
});

/* Voice SOS: speech recognition support and network behavior vary by browser. */
$("voiceButton").addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    toast("Voice recognition is not supported in this browser. Try a supported browser.");
    return;
  }
  if (recognition) {
    recognition.stop();
    recognition = null;
    $("voiceStatus").textContent = "Tap to start listening";
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onstart = () => { $("voiceStatus").textContent = 'Listening for "help" or "SOS"'; };
  recognition.onresult = event => {
    const spoken = event.results[0][0].transcript.toLowerCase();
    $("voiceStatus").textContent = `Heard: ${spoken}`;
    if (/\b(help|sos|emergency)\b/.test(spoken)) startCountdown("voice command");
    else toast('Say "Help", "SOS" or "Emergency".');
  };
  recognition.onerror = () => { $("voiceStatus").textContent = "Could not hear command"; };
  recognition.onend = () => {
    recognition = null;
    if (!$("voiceStatus").textContent.startsWith("Heard:")) $("voiceStatus").textContent = "Tap to start listening";
  };
  try { recognition.start(); }
  catch { recognition = null; toast("Voice recognition could not start."); }
});

/* Fake call is deliberately a visual simulation, not a real phone call. */
$("fakeCallButton").addEventListener("click", () => {
  const suggested = contacts[0]?.name || "Trusted caller";
  $("fakeCallerName").textContent = suggested;
  $("fakeCallScreen").hidden = false;
});
function closeFakeCall(note) {
  $("fakeCallNote").textContent = note;
  setTimeout(() => { $("fakeCallScreen").hidden = true; }, 700);
}
$("declineFakeCall").addEventListener("click", () => closeFakeCall("Simulated call declined."));
$("answerFakeCall").addEventListener("click", () => closeFakeCall("Simulated call answered. No real call was connected."));

/* Audio recording is local and requires explicit microphone permission. */
$("recordButton").addEventListener("click", async () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    toast("Audio recording is not supported in this browser.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = event => { if (event.data.size) recordedChunks.push(event.data); };
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      recordingUrl = URL.createObjectURL(blob);
      $("downloadRecording").href = recordingUrl;
      $("downloadRecording").hidden = false;
      $("recordingState").textContent = "Saved locally";
      toast("Recording ready. Tap Download recording to save it.");
    };
    mediaRecorder.start();
    $("recordButton").disabled = true;
    $("stopRecordButton").disabled = false;
    $("recordingState").textContent = "Recording…";
    toast("Recording started. Follow local laws and respect privacy.");
  } catch {
    toast("Microphone permission denied or unavailable.");
  }
});
$("stopRecordButton").addEventListener("click", () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
  $("recordButton").disabled = false;
  $("stopRecordButton").disabled = true;
});

/* PWA installation */
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  $("installButton").hidden = false;
});
$("installButton").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $("installButton").hidden = true;
});
$("installFallback").addEventListener("click", () => {
  toast("Use your browser menu and choose Install app or Add to Home screen.");
});

/* Cache the app shell for offline reopening. */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {
      toast("Offline setup could not start. Check that sw.js is in the project folder.");
    });
  });
}
