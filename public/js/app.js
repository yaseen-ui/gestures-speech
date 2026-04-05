/**
 * Gesture ↔ Speech POC — Main Application
 * Orchestrates camera, MediaPipe Hands, gesture classification, STT, TTS, and UI.
 */

(function (global) {
  // DOM + Modules
  let videoEl, canvasEl, ctx;
  let hands, camera;
  let waveHistory = [];
  let lastGestureId = null;
  let lastGestureTime = 0;
  let isCameraOn = false;
  let isMicOn = false;

  // Elements from UI module
  let els;

  // Config
  const COOLDOWN_MS = 1500;

  // ─────────────────────────────────────────────────────────────────────────────
  // Initialization
  // ─────────────────────────────────────────────────────────────────────────────

  function init() {
    UI.init();
    els = UI.getElements();
    videoEl = els.video;
    canvasEl = els.overlay;
    ctx = canvasEl.getContext('2d');

    // Button handlers
    els.btnCamera.addEventListener('click', toggleCamera);
    els.btnMic.addEventListener('click', toggleMic);
    els.btnSpeak.addEventListener('click', speakCurrentPhrase);
    els.btnClear.addEventListener('click', () => {
      UI.clearAll();
      waveHistory = [];
      lastGestureId = null;
    });

    // STT callbacks
    SpeechSTT.setCallbacks({
      onResult: (text) => {
        UI.appendTranscript(text);
        // If auto-speak and user typed/spoke something meaningful, speak it
        if (UI.isAutoSpeakEnabled() && text && text.length > 3) {
          SpeechTTS.speak(text).catch(() => {});
        }
      },
      onError: (err) => console.warn('STT error:', err),
    });

    // Check for browser support hints
    if (!SpeechSTT.isSupported()) {
      console.warn('SpeechRecognition not supported — mic button may not work.');
    }
    if (!SpeechTTS.isSupported()) {
      console.warn('SpeechSynthesis not supported — speak button may not work.');
    }

    // Resize canvas when video metadata loads
    videoEl.addEventListener('loadedmetadata', resizeCanvas);
    window.addEventListener('resize', resizeCanvas);
  }

  function resizeCanvas() {
    if (!videoEl || !canvasEl) return;
    canvasEl.width = videoEl.videoWidth || videoEl.clientWidth;
    canvasEl.height = videoEl.videoHeight || videoEl.clientHeight;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Camera + MediaPipe
  // ─────────────────────────────────────────────────────────────────────────────

  async function toggleCamera() {
    if (!isCameraOn) {
      await startCamera();
    } else {
      stopCamera();
    }
  }

  async function startCamera() {
    try {
      UI.setCameraStatus('Starting...', false);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      videoEl.srcObject = stream;
      await videoEl.play();

      resizeCanvas();

      // Initialize MediaPipe Hands
      hands = new global.Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });
      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7,
      });
      hands.onResults(onHandsResults);

      // Camera utils for continuous frame feeding
      camera = new global.Camera(videoEl, {
        onFrame: async () => {
          if (hands) {
            await hands.send({ image: videoEl });
          }
        },
        width: 640,
        height: 360,
      });
      await camera.start();

      isCameraOn = true;
      UI.setCameraStatus('Live', true);
      UI.setButtonState(els.btnCamera, { text: '⏹️ Stop Camera' });
    } catch (err) {
      console.error('Camera error:', err);
      UI.setCameraStatus('Error', false);
      alert('Could not access camera. Please allow camera permission and try again.');
    }
  }

  function stopCamera() {
    // Stop camera feed
    if (camera) {
      camera.stop();
      camera = null;
    }
    if (videoEl.srcObject) {
      videoEl.srcObject.getTracks().forEach((t) => t.stop());
      videoEl.srcObject = null;
    }
    if (hands) {
      hands.close();
      hands = null;
    }
    // Clear canvas
    if (ctx && canvasEl) {
      ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    }
    // Reset classifier smoothing state
    if (global.GestureClassifier && global.GestureClassifier.resetSmoothing) {
      global.GestureClassifier.resetSmoothing();
    }
    waveHistory = [];
    lastGestureId = null;
    isCameraOn = false;
    UI.setCameraStatus('Idle', false);
    UI.setButtonState(els.btnCamera, { text: '🎥 Start Camera' });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // MediaPipe Results → Gesture Classification → UI
  // ─────────────────────────────────────────────────────────────────────────────

  function onHandsResults(results) {
    // Clear previous drawing
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      // No hand detected — keep last state but optionally fade
      return;
    }

    // Draw landmarks for first detected hand
    const landmarks = results.multiHandLandmarks[0];
    if (global.drawConnectors && global.drawLandmarks) {
      global.drawConnectors(ctx, landmarks, global.HAND_CONNECTIONS, {
        color: '#22c55e',
        lineWidth: 2,
      });
      global.drawLandmarks(ctx, landmarks, { color: '#3b82f6', lineWidth: 1, radius: 3 });
    }

    // Classify gesture
    const result = global.GestureClassifier.classify(landmarks, { waveHistory });
    if (result) {
      waveHistory = result.waveHistory || waveHistory;

      const now = Date.now();
      // Cooldown to avoid spamming
      if (result.gestureId !== lastGestureId || now - lastGestureTime > COOLDOWN_MS) {
        lastGestureId = result.gestureId;
        lastGestureTime = now;

        // Update UI
        UI.setGestureDisplay({
          emoji: result.emoji,
          label: result.label,
          phrase: result.phrase,
          debug: result.matchedBy || result.stable === false ? (result.matchedBy || 'pending') : '',
        });
        UI.addHistoryEntry(result.label, result.phrase);

        // Auto-speak if enabled
        if (UI.isAutoSpeakEnabled()) {
          SpeechTTS.speak(result.phrase).catch(() => {});
        }
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Microphone (STT)
  // ─────────────────────────────────────────────────────────────────────────────

  function toggleMic() {
    if (!SpeechSTT.isSupported()) {
      alert('Speech recognition is not supported in this browser. Use Chrome or Edge.');
      return;
    }
    if (!isMicOn) {
      SpeechSTT.start();
      isMicOn = true;
      UI.setButtonState(els.btnMic, { text: '🎙️ Stop Mic' });
    } else {
      SpeechSTT.stop();
      isMicOn = false;
      UI.setButtonState(els.btnMic, { text: '🎤 Start Mic' });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Speak Current Gesture Phrase
  // ─────────────────────────────────────────────────────────────────────────────

  async function speakCurrentPhrase() {
    const phrase = elGesturePhrase ? elGesturePhrase.textContent : '';
    if (!phrase || phrase === '—') {
      // Try transcript
      const t = document.getElementById('transcript');
      if (t && t.textContent) {
        await SpeechTTS.speak(t.textContent).catch(console.warn);
      }
      return;
    }
    await SpeechTTS.speak(phrase).catch(console.warn);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Boot
  // ─────────────────────────────────────────────────────────────────────────────

  // Wait for DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for debugging
  global.App = { init, startCamera, stopCamera, toggleMic };
})(typeof window !== 'undefined' ? window : globalThis);
