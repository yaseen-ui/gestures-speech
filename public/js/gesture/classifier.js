/**
 * Gesture Classifier
 * Rule-based classification using MediaPipe landmark heuristics.
 * Maps detected gesture → { gestureId, label, phrase, emoji }
 *
 * Gestures supported (from constants):
 *   wave, open_palm, fist, thumbs_up, thumbs_down, stop_hand
 */

(function (global) {
  const L = global.GestureLandmarks || {};
  const {
    fingertipsAbovePalm,
    isFist,
    isThumbsUp,
    isThumbsDown,
    isStopHand,
    isWave,
  } = L;

  // Gesture-to-phrase map (matches server constants for consistency)
  const GESTURE_MAP = {
    wave: { label: 'Wave', phrase: 'Hello', emoji: '👋' },
    open_palm: { label: 'Open Palm', phrase: 'Wait, hold on', emoji: '✋' },
    fist: { label: 'Fist', phrase: 'Stop', emoji: '✊' },
    thumbs_up: { label: 'Thumbs Up', phrase: 'Yes', emoji: '👍' },
    thumbs_down: { label: 'Thumbs Down', phrase: 'No', emoji: '👎' },
    stop_hand: { label: 'Stop Hand', phrase: 'Please stop', emoji: '🤚' },
  };

  /**
   * Classify a single frame's landmarks.
   * @param {Array} landmarks - 21 MediaPipe hand landmarks
   * @param {Object} opts - { waveHistory: number[] }
   * @returns { { gestureId: string|null, confidence: number, ...meta } | null }
   */
  function classify(landmarks, opts = {}) {
    if (!landmarks || landmarks.length < 21) return null;

    const waveHistory = opts.waveHistory || [];
    const waveResult = isWave(landmarks, waveHistory);

    // Priority: wave (motion) → fist → thumbs → stop_hand → open_palm
    if (waveResult.isWave) {
      return { gestureId: 'wave', confidence: 0.8, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.wave };
    }
    if (isFist(landmarks)) {
      return { gestureId: 'fist', confidence: 0.9, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.fist };
    }
    if (isThumbsUp(landmarks)) {
      return { gestureId: 'thumbs_up', confidence: 0.85, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.thumbs_up };
    }
    if (isThumbsDown(landmarks)) {
      return { gestureId: 'thumbs_down', confidence: 0.85, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.thumbs_down };
    }
    if (isStopHand(landmarks)) {
      return { gestureId: 'stop_hand', confidence: 0.8, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.stop_hand };
    }
    if (fingertipsAbovePalm(landmarks)) {
      return { gestureId: 'open_palm', confidence: 0.75, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.open_palm };
    }

    // No recognized gesture
    return null;
  }

  // Expose
  global.GestureClassifier = { classify, GESTURE_MAP };
})(typeof window !== 'undefined' ? window : globalThis);
