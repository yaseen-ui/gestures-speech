/**
 * Speech-to-Text (STT) Handler
 * Wraps Web Speech API (SpeechRecognition).
 * Works best in Chrome/Edge.
 */

(function (global) {
  const SpeechRecognitionAPI = global.SpeechRecognition || global.webkitSpeechRecognition;

  let recognition = null;
  let isListening = false;
  let onResultCallback = null;
  let onErrorCallback = null;
  let onStartCallback = null;
  let onEndCallback = null;

  function isSupported() {
    return !!SpeechRecognitionAPI;
  }

  function init() {
    if (!isSupported()) {
      console.warn('SpeechRecognition not supported in this browser.');
      return false;
    }
    recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (onResultCallback) onResultCallback(transcript.trim());
    };

    recognition.onerror = (event) => {
      console.error('STT Error:', event.error);
      if (onErrorCallback) onErrorCallback(event.error);
    };

    recognition.onstart = () => {
      isListening = true;
      if (onStartCallback) onStartCallback();
    };

    recognition.onend = () => {
      isListening = false;
      if (onEndCallback) onEndCallback();
    };

    return true;
  }

  function start() {
    if (!recognition) init();
    if (recognition) {
      try {
        recognition.start();
      } catch (e) {
        console.warn('STT start error (may already be running):', e);
      }
    }
  }

  function stop() {
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {
        /* ignore */
      }
    }
  }

  function setCallbacks({ onResult, onError, onStart, onEnd }) {
    onResultCallback = onResult || null;
    onErrorCallback = onError || null;
    onStartCallback = onStart || null;
    onEndCallback = onEnd || null;
  }

  function getIsListening() {
    return isListening;
  }

  global.SpeechSTT = {
    isSupported,
    init,
    start,
    stop,
    setCallbacks,
    getIsListening,
  };
})(typeof window !== 'undefined' ? window : globalThis);
