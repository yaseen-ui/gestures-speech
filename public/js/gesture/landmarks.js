/**
 * MediaPipe Landmarks Utilities
 * Helper functions for working with hand landmark data from MediaPipe Hands.
 *
 * MediaPipe Hands returns 21 landmarks per hand:
 *   0: wrist
 *   1-4: thumb (base → tip)
 *   5-8: index finger
 *   9-12: middle finger
 *   13-16: ring finger
 *   17-20: pinky
 *
 * Each landmark is { x, y, z } normalized (0-1) relative to image size.
 */

const LandmarkIndices = {
  WRIST: 0,
  THUMB_BASE: 1,
  THUMB_TIP: 4,
  INDEX_BASE: 5,
  INDEX_TIP: 8,
  MIDDLE_BASE: 9,
  MIDDLE_TIP: 12,
  RING_BASE: 13,
  RING_TIP: 16,
  PINKY_BASE: 17,
  PINKY_TIP: 20,
};

/**
 * Compute the center (average) of a list of landmarks.
 * @param {Array<{x:number,y:number,z:number}>} landmarks
 * @param {number[]} indices
 * @returns {{x:number,y:number,z:number}}
 */
function averageLandmarks(landmarks, indices) {
  if (!landmarks || indices.length === 0) return { x: 0, y: 0, z: 0 };
  let sx = 0,
    sy = 0,
    sz = 0;
  for (const i of indices) {
    sx += landmarks[i].x;
    sy += landmarks[i].y;
    sz += landmarks[i].z;
  }
  const n = indices.length;
  return { x: sx / n, y: sy / n, z: sz / n };
}

/**
 * Compute Euclidean distance between two points (ignoring z for 2D distance).
 * @param {{x:number,y:number}} a
 * @param {{x:number,y:number}} b
 * @returns {number}
 */
function distance2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Check if all fingertips are above (smaller y) the palm center.
 * y decreases upward in MediaPipe coordinates.
 * @param {Array} landmarks
 * @returns {boolean}
 */
function fingertipsAbovePalm(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const palmCenter = averageLandmarks(landmarks, [
    LandmarkIndices.WRIST,
    LandmarkIndices.INDEX_BASE,
    LandmarkIndices.MIDDLE_BASE,
    LandmarkIndices.RING_BASE,
    LandmarkIndices.PINKY_BASE,
  ]);
  const tips = [
    LandmarkIndices.THUMB_TIP,
    LandmarkIndices.INDEX_TIP,
    LandmarkIndices.MIDDLE_TIP,
    LandmarkIndices.RING_TIP,
    LandmarkIndices.PINKY_TIP,
  ];
  return tips.every((i) => landmarks[i].y < palmCenter.y - 0.02);
}

/**
 * Check if hand is closed (fist): all fingertips close to palm center.
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isFist(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const palmCenter = averageLandmarks(landmarks, [
    LandmarkIndices.WRIST,
    LandmarkIndices.INDEX_BASE,
    LandmarkIndices.MIDDLE_BASE,
    LandmarkIndices.RING_BASE,
    LandmarkIndices.PINKY_BASE,
  ]);
  const tips = [
    LandmarkIndices.THUMB_TIP,
    LandmarkIndices.INDEX_TIP,
    LandmarkIndices.MIDDLE_TIP,
    LandmarkIndices.RING_TIP,
    LandmarkIndices.PINKY_TIP,
  ];
  const avgTipDist =
    tips.reduce((sum, i) => sum + distance2D(landmarks[i], palmCenter), 0) / tips.length;
  return avgTipDist < 0.12; // threshold tuned empirically
}

/**
 * Check if thumb is up (thumb tip above thumb base, and thumb is extended).
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isThumbsUp(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const thumbTip = landmarks[LandmarkIndices.THUMB_TIP];
  const thumbBase = landmarks[LandmarkIndices.THUMB_BASE];
  const indexTip = landmarks[LandmarkIndices.INDEX_TIP];
  // Thumb tip should be above thumb base (smaller y)
  const thumbUp = thumbTip.y < thumbBase.y - 0.05;
  // And thumb should be separated from index (not touching)
  const thumbIndexDist = distance2D(thumbTip, indexTip);
  return thumbUp && thumbIndexDist > 0.06;
}

/**
 * Check if thumb is down (thumb tip below thumb base).
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isThumbsDown(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const thumbTip = landmarks[LandmarkIndices.THUMB_TIP];
  const thumbBase = landmarks[LandmarkIndices.THUMB_BASE];
  const indexTip = landmarks[LandmarkIndices.INDEX_TIP];
  const thumbDown = thumbTip.y > thumbBase.y + 0.05;
  const thumbIndexDist = distance2D(thumbTip, indexTip);
  return thumbDown && thumbIndexDist > 0.06;
}

/**
 * Check for "stop" hand: palm facing camera, fingers extended upward (open palm variant).
 * Similar to open palm but with palm more frontal (z values near 0).
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isStopHand(landmarks) {
  // Reuse fingertipsAbovePalm; additionally check thumb not folded
  if (!landmarks || landmarks.length < 21) return false;
  const open = fingertipsAbovePalm(landmarks);
  const thumbExtended = landmarks[LandmarkIndices.THUMB_TIP].y < landmarks[LandmarkIndices.THUMB_BASE].y;
  return open && thumbExtended;
}

/**
 * Check for wave: side-to-side motion. This needs tracking over time.
 * For POC, we approximate by checking palm position variance (placeholder).
 * In production, store a short history and check oscillation.
 * @param {Array} landmarks
 * @param {Array} history - array of recent palm x positions
 * @returns {{isWave: boolean, updatedHistory: number[]}}
 */
function isWave(landmarks, history = []) {
  if (!landmarks || landmarks.length < 21) return { isWave: false, updatedHistory: history };
  const wrist = landmarks[LandmarkIndices.WRIST];
  const newHistory = [...history.slice(-10), wrist.x]; // keep last 10 samples
  if (newHistory.length < 6) return { isWave: false, updatedHistory: newHistory };
  // Compute variance
  const mean = newHistory.reduce((a, b) => a + b, 0) / newHistory.length;
  const variance = newHistory.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / newHistory.length;
  // If variance is moderate (not still, not huge jitter), consider wave
  const isWave = variance > 0.0008 && variance < 0.02;
  return { isWave, updatedHistory: newHistory };
}

// Expose globally for browser (non-module scripts)
if (typeof window !== 'undefined') {
  window.GestureLandmarks = {
    LandmarkIndices,
    averageLandmarks,
    distance2D,
    fingertipsAbovePalm,
    isFist,
    isThumbsUp,
    isThumbsDown,
    isStopHand,
    isWave,
  };
}

// Also support CommonJS (server/tests)
if (typeof module !== 'undefined') {
  module.exports = {
    LandmarkIndices,
    averageLandmarks,
    distance2D,
    fingertipsAbovePalm,
    isFist,
    isThumbsUp,
    isThumbsDown,
    isStopHand,
    isWave,
  };
}
