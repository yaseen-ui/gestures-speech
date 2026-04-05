/**
 * Application Constants
 * Centralized config values and gesture definitions.
 * No database — all gesture mappings are defined here.
 */

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * Gesture Definitions
 * Each gesture has:
 *   - id: internal key
 *   - label: human-readable name
 *   - phrase: the message to display and speak
 *   - emoji: visual cue
 */
const GESTURES = {
  wave: {
    id: 'wave',
    label: 'Wave',
    phrase: 'Hello',
    emoji: '👋',
  },
  open_palm: {
    id: 'open_palm',
    label: 'Open Palm',
    phrase: 'Wait, hold on',
    emoji: '✋',
  },
  fist: {
    id: 'fist',
    label: 'Fist',
    phrase: 'Stop',
    emoji: '✊',
  },
  thumbs_up: {
    id: 'thumbs_up',
    label: 'Thumbs Up',
    phrase: 'Yes',
    emoji: '👍',
  },
  thumbs_down: {
    id: 'thumbs_down',
    label: 'Thumbs Down',
    phrase: 'No',
    emoji: '👎',
  },
  stop_hand: {
    id: 'stop_hand',
    label: 'Stop Hand',
    phrase: 'Please stop',
    emoji: '🤚',
  },
};

/**
 * Detection settings
 */
const DETECTION = {
  // Minimum confidence to accept a gesture (for future ML; rule-based is binary now)
  minConfidence: 0.7,
  // Cooldown in ms to prevent rapid re-detection of same gesture
  cooldownMs: 1500,
};

module.exports = {
  PORT,
  NODE_ENV,
  GESTURES,
  DETECTION,
};
