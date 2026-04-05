# Gesture ↔ Speech POC

> **Real-time gesture recognition to speech** for accessible communication between deaf/hard-of-hearing individuals and hearing individuals.

---

## 🎯 Purpose

This POC enables practical, real-world gesture → phrase communication:

- ✋ Open palm → "Wait, hold on"
- 👋 Wave → "Hello"
- ✊ Fist → "Stop"
- 👍 Thumbs up → "Yes"
- 👎 Thumbs down → "No"
- 🤚 Stop hand → "Please stop"

**Not letter-by-letter spelling** — gestures map directly to meaningful phrases.

---

## 🏗️ Architecture

```
Browser (Chrome/Edge recommended)
├── Camera (getUserMedia) → Video feed
├── MediaPipe Hands (CDN) → 21 hand landmarks per frame
├── Rule-based Classifier → Gesture ID (wave, fist, thumbs_up, ...)
├── UI → Display emoji, label, phrase
├── STT (Web Speech API) → Speech → Text (transcript)
├── TTS (Web Speech API) → Phrase → Spoken audio
└── Canvas overlay → Hand landmarks drawn in real-time
```

**Backend**: Node.js + Express (serves static files only, no DB).

---

## 📁 Project Structure

```
gesture-speech-poc/
├── server.js              # Express server
├── src/
│   ├── config/constants.js  # Gesture definitions, app config
│   └── utils/logger.js      # Simple console logger
├── public/
│   ├── index.html           # Main UI
│   ├── css/style.css        # Accessible dark-theme styles
│   └── js/
│       ├── app.js           # Main orchestrator
│       ├── gesture/
│       │   ├── landmarks.js   # Landmark helpers
│       │   └── classifier.js  # Rule-based gesture classifier
│       ├── speech/
│       │   ├── stt.js         # Speech-to-text wrapper
│       │   └── tts.js         # Text-to-speech wrapper
│       └── ui/ui.js           # DOM manipulation
├── package.json
├── .eslintrc.js
├── prettier.config.js
├── .env.example
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+**
- **Chrome or Edge** (best Web Speech API support)

### Install & Run

```bash
# Install dependencies
npm install

# Start server
npm start
# → Open http://localhost:3000 in Chrome/Edge
```

### Development (auto-reload)

```bash
npm run dev
```

---

## 🖥️ Usage

1. **Allow camera & microphone** when prompted.
2. **Click "Start Camera"** → Live video with hand landmarks overlay.
3. **Perform a gesture** in front of the camera:
   - Wave hand side-to-side → "Hello"
   - Show open palm → "Wait, hold on"
   - Make a fist → "Stop"
   - Thumbs up → "Yes"
   - Thumbs down → "No"
   - Palm forward (stop) → "Please stop"
4. **Detected gesture** shows in the panel with emoji, label, and phrase.
5. **Click "Speak Phrase"** or enable **Auto-speak** checkbox.
6. **Click "Start Mic"** to speak → text appears in Transcript.
7. **History** logs all detected gestures.

---

## ⚙️ Configuration

- **Port**: Set `PORT=3001` in `.env` (copy from `.env.example`).
- **Gesture phrases**: Edit `src/config/constants.js` → `GESTURES` object.
- **Cooldown**: Default 1.5s between same gesture repeats.

---

## 🧪 Browser Support

| Feature | Chrome | Edge | Firefox | Safari |
|---------|--------|------|---------|--------|
| Camera (getUserMedia) | ✅ | ✅ | ✅ | ✅ |
| MediaPipe Hands | ✅ | ✅ | ✅ | ⚠️ |
| SpeechRecognition (STT) | ✅ | ✅ | ❌ | ❌ |
| SpeechSynthesis (TTS) | ✅ | ✅ | ✅ | ✅ |

> **Recommended**: Chrome or Edge for full STT + TTS support.

---

## 🛡️ Code Quality

```bash
# Lint
npm run lint

# Auto-fix
npm run lint:fix

# Format
npm run format
```

---

## 🗺️ Future Enhancements

- [ ] Train a proper ML classifier (TF.js / ONNX) for more gestures
- [ ] Two-way video chat (WebRTC P2P)
- [ ] Mobile app (Flutter/React Native)
- [ ] Offline mode (local models via ONNX)
- [ ] Multi-language gesture support

---

## 📄 License

MIT
