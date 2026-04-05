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
 * Compute palm scale (approximate hand size) for scale-invariant thresholds.
 * Uses distance between index base and pinky base as palm width.
 * @param {Array} landmarks
 * @returns {number} palm scale (0 if invalid)
 */
function palmScale(landmarks) {
  if (!landmarks || landmarks.length < 21) return 0;
  const indexBase = landmarks[LandmarkIndices.INDEX_BASE];
  const pinkyBase = landmarks[LandmarkIndices.PINKY_BASE];
  const scale = distance2D(indexBase, pinkyBase);
  return scale > 0.001 ? scale : 0.1; // fallback to avoid divide-by-zero
}

/**
 * Check if all fingertips are above (smaller y) the palm center.
 * Uses scale-relative margin.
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
  const scale = palmScale(landmarks);
  const margin = scale * 0.15; // 15% of palm width as margin
  return tips.every((i) => landmarks[i].y < palmCenter.y - margin);
}

/**
 * Check if hand is closed (fist): all fingertips close to palm center.
 * Scale-invariant: compares to palm width.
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
  const scale = palmScale(landmarks);
  const avgTipDist =
    tips.reduce((sum, i) => sum + distance2D(landmarks[i], palmCenter), 0) / tips.length;
  // Fist: tips within ~40% of palm width from center
  return avgTipDist < scale * 0.45;
}

/**
 * Check if thumb is up (thumb tip above thumb base, thumb extended away from palm).
 * Scale-invariant.
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isThumbsUp(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const thumbTip = landmarks[LandmarkIndices.THUMB_TIP];
  const thumbBase = landmarks[LandmarkIndices.THUMB_BASE];
  const indexTip = landmarks[LandmarkIndices.INDEX_TIP];
  const scale = palmScale(landmarks);

  // Thumb tip above thumb base (y smaller)
  const thumbUp = thumbTip.y < thumbBase.y - scale * 0.4;

  // Thumb separated from index finger
  const thumbIndexDist = distance2D(thumbTip, indexTip);
  const thumbExtended = thumbIndexDist > scale * 0.5;

  return thumbUp && thumbExtended;
}

/**
 * Check if thumb is down (thumb tip below thumb base, thumb extended).
 * Scale-invariant.
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isThumbsDown(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const thumbTip = landmarks[LandmarkIndices.THUMB_TIP];
  const thumbBase = landmarks[LandmarkIndices.THUMB_BASE];
  const indexTip = landmarks[LandmarkIndices.INDEX_TIP];
  const scale = palmScale(landmarks);

  const thumbDown = thumbTip.y > thumbBase.y + scale * 0.4;
  const thumbIndexDist = distance2D(thumbTip, indexTip);
  const thumbExtended = thumbIndexDist > scale * 0.5;

  return thumbDown && thumbExtended;
}

/**
 * Check for "stop" hand: open palm with thumb extended, palm facing camera (z shallow).
 * More strict than open_palm — requires frontal palm orientation.
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isStopHand(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;

  const scale = palmScale(landmarks);
  const open = fingertipsAbovePalm(landmarks);

  // Thumb extended (not folded into palm)
  const thumbExtended = landmarks[LandmarkIndices.THUMB_TIP].y < landmarks[LandmarkIndices.THUMB_BASE].y - scale * 0.2;

  // Palm facing camera: fingertips z values similar to palm (not curled back)
  // Average z of fingertips should be close to palm z (within small range)
  const tipsZ = [
    landmarks[LandmarkIndices.INDEX_TIP].z,
    landmarks[LandmarkIndices.MIDDLE_TIP].z,
    landmarks[LandmarkIndices.RING_TIP].z,
    landmarks[LandmarkIndices.PINKY_TIP].z,
  ];
  const palmCenter = averageLandmarks(landmarks, [
    LandmarkIndices.INDEX_BASE,
    LandmarkIndices.MIDDLE_BASE,
    LandmarkIndices.RING_BASE,
    LandmarkIndices.PINKY_BASE,
  ]);
  const avgTipZ = tipsZ.reduce((a, b) => a + b, 0) / tipsZ.length;
  const palmFacing = Math.abs(avgTipZ - palmCenter.z) < scale * 0.5;

  return open && thumbExtended && palmFacing;
}

/**
 * Check for open palm: fingertips above palm, thumb may or may not be extended.
 * More general than stop_hand.
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isOpenPalm(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  // Must be open (fingertips above palm)
  if (!fingertipsAbovePalm(landmarks)) return false;

  // Exclude if it's a thumbs-up (thumb extended upward away from palm)
  if (isThumbsUp(landmarks)) return false;

  // Exclude if it's a stop_hand (open + palm facing + thumb extended)
  if (isStopHand(landmarks)) return false;

  return true;
}

/**
 * Check for wave: side-to-side motion tracked over time.
 * Uses variance of wrist x position.
 * @param {Array} landmarks
 * @param {Array} history - array of recent palm x positions
 * @returns {{isWave: boolean, updatedHistory: number[]}}
 */
function isWave(landmarks, history = []) {
  if (!landmarks || landmarks.length < 21) return { isWave: false, updatedHistory: history };
  const wrist = landmarks[LandmarkIndices.WRIST];
  const newHistory = [...history.slice(-12), wrist.x];
  if (newHistory.length < 8) return { isWave: false, updatedHistory: newHistory };

  // Compute variance
  const mean = newHistory.reduce((a, b) => a + b, 0) / newHistory.length;
  const variance = newHistory.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / newHistory.length;

  // Wave: variance in a moderate range (tuned for typical webcam)
  const isWave = variance > 0.0012 && variance < 0.025;
  return { isWave, updatedHistory: newHistory };
}

// Expose globally for browser (non-module scripts)
if (typeof window !== 'undefined') {
  window.GestureLandmarks = {
    LandmarkIndices,
    averageLandmarks,
    distance2D,
    palmScale,
    fingertipsAbovePalm,
    isFist,
    isThumbsUp,
    isThumbsDown,
    isStopHand,
    isOpenPalm,
    isWave,
  };
}

// Also support CommonJS (server/tests)
if (typeof module !== 'undefined') {
  module.exports = {
    LandmarkIndices,
    averageLandmarks,
    distance2D,
    palmScale,
    fingertipsAbovePalm,
    isFist,
    isThumbsUp,
    isThumbsDown,
    isStopHand,
    isOpenPalm,
    isWave,
  };
}
