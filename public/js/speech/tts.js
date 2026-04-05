/**
 * Text-to-Speech (TTS) Handler
 * Wraps Web Speech API (SpeechSynthesis).
 */

(function (global) {
  const synth = global.speechSynthesis;

  function isSupported() {
    return !!synth;
  }

  /**
   * Speak a string of text.
   * @param {string} text
   * @param {Object} opts - { rate?: number, pitch?: number, volume?: number }
   * @returns {Promise<void>}
   */
  function speak(text, opts = {}) {
    return new Promise((resolve, reject) => {
      if (!isSupported()) {
        reject(new Error('SpeechSynthesis not supported'));
        return;
      }
      if (!text || !text.trim()) {
        resolve();
        return;
      }

      // Cancel any ongoing utterance
      synth.cancel();

      const utterance = new global.SpeechSynthesisUtterance(text.trim());
      utterance.rate = opts.rate ?? 1;
      utterance.pitch = opts.pitch ?? 1;
      utterance.volume = opts.volume ?? 1;

      utterance.onend = () => resolve();
      utterance.onerror = (e) => reject(e);

      synth.speak(utterance);
    });
  }

  function cancel() {
    if (synth) synth.cancel();
  }

  function getVoices() {
    return synth ? synth.getVoices() : [];
  }

  global.SpeechTTS = {
    isSupported,
    speak,
    cancel,
    getVoices,
  };
})(typeof window !== 'undefined' ? window : globalThis);
