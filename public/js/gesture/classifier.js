/**
 * Gesture Classifier
 * Rule-based classification using MediaPipe landmark heuristics.
 * Scale-invariant, priority-ordered, with temporal smoothing.
 *
 * Gestures supported:
 *   wave, open_palm, fist, thumbs_up, thumbs_down, stop_hand
 */

(function (global) {
  const L = global.GestureLandmarks || {};
  const {
    isFist,
    isThumbsUp,
    isThumbsDown,
    isStopHand,
    isOpenPalm,
    isWave,
  } = L;

  // Gesture-to-phrase map
  const GESTURE_MAP = {
    wave: { label: 'Wave', phrase: 'Hello', emoji: '👋' },
    open_palm: { label: 'Open Palm', phrase: 'Wait, hold on', emoji: '✋' },
    fist: { label: 'Fist', phrase: 'Stop', emoji: '✊' },
    thumbs_up: { label: 'Thumbs Up', phrase: 'Yes', emoji: '👍' },
    thumbs_down: { label: 'Thumbs Down', phrase: 'No', emoji: '👎' },
    stop_hand: { label: 'Stop Hand', phrase: 'Please stop', emoji: '🤚' },
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Temporal smoothing: keep last N frame results, use majority vote
  // ─────────────────────────────────────────────────────────────────────────────
  const SMOOTH_WINDOW = 5; // frames to average
  let recentResults = []; // array of gestureId strings (or null)

  function pushResult(gestureId) {
    recentResults.push(gestureId);
    if (recentResults.length > SMOOTH_WINDOW) recentResults.shift();
  }

  function smoothedGesture() {
    if (recentResults.length === 0) return null;
    const counts = {};
    for (const g of recentResults) {
      if (g) counts[g] = (counts[g] || 0) + 1;
    }
    let best = null;
    let bestCount = 0;
    for (const [g, c] of Object.entries(counts)) {
      if (c > bestCount) {
        best = g;
        bestCount = c;
      }
    }
    // Require majority (>= half of window) to stabilize
    if (bestCount >= Math.ceil(SMOOTH_WINDOW / 2)) return best;
    return null;
  }

  function resetSmoothing() {
    recentResults = [];
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Single-frame classification (raw)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Raw classify for one frame (no smoothing).
   * @param {Array} landmarks
   * @param {Object} opts - { waveHistory: number[] }
   * @returns {{ gestureId: string, matchedBy: string, confidence: number, waveHistory: number[], label: string, phrase: string, emoji: string } | null}
   */
  function classifyRaw(landmarks, opts = {}) {
    if (!landmarks || landmarks.length < 21) return null;

    const waveHistory = opts.waveHistory || [];
    const waveResult = isWave(landmarks, waveHistory);

    // Priority order: most specific → most general
    // Thumbs are very specific finger poses
    if (isThumbsUp(landmarks)) {
      return { gestureId: 'thumbs_up', matchedBy: 'thumbs_up', confidence: 0.9, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.thumbs_up };
    }
    if (isThumbsDown(landmarks)) {
      return { gestureId: 'thumbs_down', matchedBy: 'thumbs_down', confidence: 0.9, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.thumbs_down };
    }

    // Fist: all fingertips close to palm
    if (isFist(landmarks)) {
      return { gestureId: 'fist', matchedBy: 'fist', confidence: 0.85, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.fist };
    }

    // Stop hand: open palm + palm facing camera + thumb extended
    if (isStopHand(landmarks)) {
      return { gestureId: 'stop_hand', matchedBy: 'stop_hand', confidence: 0.8, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.stop_hand };
    }

    // Open palm: fingertips above palm (but not thumbs/stop)
    if (isOpenPalm(landmarks)) {
      return { gestureId: 'open_palm', matchedBy: 'open_palm', confidence: 0.75, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.open_palm };
    }

    // Wave: motion over time
    if (waveResult.isWave) {
      return { gestureId: 'wave', matchedBy: 'wave', confidence: 0.7, waveHistory: waveResult.updatedHistory, ...GESTURE_MAP.wave };
    }

    // No match
    return null;
  }

  /**
   * Classify with temporal smoothing (recommended).
   * @param {Array} landmarks
   * @param {Object} opts - { waveHistory: number[] }
   * @returns {{ gestureId: string|null, matchedBy: string, confidence: number, waveHistory: number[], label: string, phrase: string, emoji: string } | null}
   */
  function classify(landmarks, opts = {}) {
    const raw = classifyRaw(landmarks, opts);
    if (!raw) {
      pushResult(null);
      return null;
    }

    pushResult(raw.gestureId);

    // Always get the meta (label/phrase/emoji) for the detected gestureId
    const rawMeta = GESTURE_MAP[raw.gestureId] || {};

    const stable = smoothedGesture();
    if (!stable) {
      // Not stable yet — return raw with meta, indicate pending
      return { ...raw, ...rawMeta, stable: false };
    }

    // If stable matches current raw, return full result with meta
    if (stable === raw.gestureId) {
      return { ...raw, ...rawMeta, stable: true };
    }

    // Stable is different from raw — return stable with lower confidence
    const stableMeta = GESTURE_MAP[stable] || {};
    return {
      gestureId: stable,
      matchedBy: 'smoothed:' + stable,
      confidence: 0.6,
      waveHistory: raw.waveHistory,
      stable: true,
      ...stableMeta,
    };
  }

  // Expose
  global.GestureClassifier = {
    classify,
    classifyRaw,
    resetSmoothing,
    GESTURE_MAP,
  };
})(typeof window !== 'undefined' ? window : globalThis);
