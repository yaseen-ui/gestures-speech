/**
 * UI Module
 * Handles DOM manipulation, rendering gesture info, transcript, and history.
 */

(function (global) {
  // Elements
  let elVideo,
    elOverlay,
    elCameraStatus,
    elGestureEmoji,
    elGestureLabel,
    elGesturePhrase,
    elTranscript,
    elHistoryLog,
    elBtnCamera,
    elBtnMic,
    elBtnSpeak,
    elBtnClear,
    elAutoSpeak;

  function init() {
    elVideo = document.getElementById('video');
    elOverlay = document.getElementById('overlay');
    elCameraStatus = document.getElementById('camera-status');
    elGestureEmoji = document.getElementById('gesture-emoji');
    elGestureLabel = document.getElementById('gesture-label');
    elGesturePhrase = document.getElementById('gesture-phrase');
    elTranscript = document.getElementById('transcript');
    elHistoryLog = document.getElementById('history-log');
    elBtnCamera = document.getElementById('btn-camera');
    elBtnMic = document.getElementById('btn-mic');
    elBtnSpeak = document.getElementById('btn-speak');
    elBtnClear = document.getElementById('btn-clear');
    elAutoSpeak = document.getElementById('auto-speak');
  }

  function setCameraStatus(text, isActive) {
    if (elCameraStatus) {
      elCameraStatus.textContent = text;
      elCameraStatus.classList.toggle('active', !!isActive);
    }
  }

  function setGestureDisplay({ emoji = '—', label = 'No gesture detected', phrase = '—', debug = '' } = {}) {
    if (elGestureEmoji) elGestureEmoji.textContent = emoji;
    if (elGestureLabel) elGestureLabel.textContent = label;
    if (elGesturePhrase) elGesturePhrase.textContent = phrase;
    const dbg = document.getElementById('gesture-debug');
    if (dbg) dbg.textContent = debug ? `Rule: ${debug}` : '';
  }

  function appendTranscript(text) {
    if (!elTranscript || !text) return;
    const clean = text.trim();
    if (!clean) return;
    // Replace or append (for live STT we replace with latest)
    elTranscript.textContent = clean;
  }

  function addHistoryEntry(gestureLabel, phrase) {
    if (!elHistoryLog) return;
    const li = document.createElement('li');
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    li.innerHTML = `<span class="time">${time}</span> <strong>${gestureLabel}</strong> → ${phrase}`;
    elHistoryLog.appendChild(li);
    // Keep max 20 entries
    while (elHistoryLog.children.length > 20) {
      elHistoryLog.removeChild(elHistoryLog.firstChild);
    }
    elHistoryLog.scrollTop = elHistoryLog.scrollHeight;
  }

  function clearAll() {
    if (elTranscript) elTranscript.textContent = '';
    if (elHistoryLog) elHistoryLog.innerHTML = '';
    setGestureDisplay();
  }

  function setButtonState(btn, { text, disabled }) {
    if (!btn) return;
    if (text !== undefined) btn.textContent = text;
    if (disabled !== undefined) btn.disabled = !!disabled;
  }

  function isAutoSpeakEnabled() {
    return !!(elAutoSpeak && elAutoSpeak.checked);
  }

  function getElements() {
    return {
      video: elVideo,
      overlay: elOverlay,
      btnCamera: elBtnCamera,
      btnMic: elBtnMic,
      btnSpeak: elBtnSpeak,
      btnClear: elBtnClear,
    };
  }

  global.UI = {
    init,
    setCameraStatus,
    setGestureDisplay,
    appendTranscript,
    addHistoryEntry,
    clearAll,
    setButtonState,
    isAutoSpeakEnabled,
    getElements,
  };
})(typeof window !== 'undefined' ? window : globalThis);
