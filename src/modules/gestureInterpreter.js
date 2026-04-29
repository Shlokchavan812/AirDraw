import { GestureController, GESTURES } from './gestureController';

/**
 * Control gestures for the secondary (non-dominant) hand.
 */
export const CONTROL_GESTURES = {
  IDLE: 'CTRL_IDLE',
  MOVE: 'CTRL_MOVE',
  SCALE: 'CTRL_SCALE',
  MENU: 'CTRL_MENU',
  ROTATE: 'CTRL_ROTATE',
};

/**
 * Interprets gestures from two hands simultaneously.
 * Primary hand (right by default) → drawing gestures
 * Secondary hand (left by default) → control/transform gestures
 */
export class GestureInterpreter {
  constructor() {
    this.primaryController = new GestureController();

    // Secondary hand state
    this.controlGesture = CONTROL_GESTURES.IDLE;

    // Scale tracking: rotation of the thumb-index pinch on the secondary hand
    this.lastPinchAngle = null;

    // Rotate tracking: angle of the hand
    this.lastHandAngle = null;

    // Gesture smoothing: require N consecutive frames of a new gesture before switching
    this._lastControlGesture = CONTROL_GESTURES.IDLE;
    this._idleFrameCount = 0;
    this._idleFramesRequired = 6; // Need 6 consecutive IDLE frames before releasing

    this.primaryPositionSmoothing = 0.18;
    this.secondaryPositionSmoothing = 0.15;
    this.pointBuffers = {};
    this._velocityBuffers = {};
  }

  /**
   * Process results from MediaPipe Hands.
   * @param {Object} results - MediaPipe results with multiHandLandmarks and multiHandedness
   * @returns {{ primary, secondary }} - Gesture data for both hands
   */
  interpret(results) {
    const output = {
      primary: {
        gesture: GESTURES.IDLE,
        landmark: null,      // Index fingertip (landmark 8)
        eraseLandmark: null,
        fingertips: [],
      },
      secondary: {
        gesture: CONTROL_GESTURES.IDLE,
        landmark: null,
        fingertips: [],
        palmCenter: null,
        pinchDelta: 0,       // Change in pinch distance (for scaling)
        angleDelta: 0,       // Change in wrist angle (for rotation)
      },
    };

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      this.lastPinchAngle = null;
      this.lastHandAngle = null;
      this._resetPointBuffers('primary');
      this._resetPointBuffers('secondary');
      this._resetPointBuffers('secondaryPalm');
      return output;
    }

    // --- Assign roles based on handedness ---
    let primaryLandmarks = null;
    let secondaryLandmarks = null;

    if (results.multiHandLandmarks.length === 1) {
      // Only one hand: treat it as primary (drawing hand)
      primaryLandmarks = results.multiHandLandmarks[0];
      this.lastPinchAngle = null;
      this.lastHandAngle = null;
    } else if (results.multiHandLandmarks.length >= 2) {
      // Two hands detected: use handedness to assign roles
      const handedness = results.multiHandedness || [];

      let primaryIdx = 0;
      let secondaryIdx = 1;

      // MediaPipe reports handedness from the camera's perspective (mirrored).
      // "Right" label = user's left hand, "Left" label = user's right hand.
      // We want user's right hand = primary = "Left" label in MediaPipe.
      if (handedness.length >= 2) {
        const label0 = handedness[0]?.label || '';
        if (label0 === 'Right') {
          // Index 0 is user's left hand → secondary
          primaryIdx = 1;
          secondaryIdx = 0;
        }
      }

      primaryLandmarks = results.multiHandLandmarks[primaryIdx];
      secondaryLandmarks = results.multiHandLandmarks[secondaryIdx];
    }

    // --- Process Primary Hand ---
    if (primaryLandmarks) {
      output.primary.gesture = this.primaryController.update(primaryLandmarks);
      output.primary.landmark = this._smoothPoint(primaryLandmarks[8], 'primary-index');
      output.primary.eraseLandmark = this._smoothPoint(
        this._getPrimaryErasePoint(primaryLandmarks),
        'primary-erase'
      );
      output.primary.fingertips = [4, 8, 12, 16, 20].map((index, tipIndex) => (
        this._smoothPoint(primaryLandmarks[index], `primary-tip-${tipIndex}`)
      ));
    } else {
      this._resetPointBuffers('primary');
    }

    // --- Process Secondary Hand ---
    if (secondaryLandmarks) {
      const result = this._detectControlGesture(secondaryLandmarks);
      const rawGesture = result.gesture;

      // Gesture smoothing: prevent flickering
      if (rawGesture === CONTROL_GESTURES.IDLE) {
        this._idleFrameCount++;
        if (this._idleFrameCount < this._idleFramesRequired && this._lastControlGesture !== CONTROL_GESTURES.IDLE) {
          // Not enough idle frames yet — keep previous gesture alive
          result.gesture = this._lastControlGesture;
        } else {
          this._lastControlGesture = CONTROL_GESTURES.IDLE;
        }
      } else {
        this._idleFrameCount = 0;
        this._lastControlGesture = rawGesture;
      }

      output.secondary.gesture = result.gesture;
      const secondaryControlPoint = result.gesture === CONTROL_GESTURES.SCALE
        ? this._getPinchCenter(secondaryLandmarks)
        : secondaryLandmarks[8];
      output.secondary.landmark = this._smoothPoint(secondaryControlPoint, 'secondary-index');
      output.secondary.fingertips = [4, 8, 12, 16, 20].map((index, tipIndex) => (
        this._smoothPoint(secondaryLandmarks[index], `secondary-tip-${tipIndex}`)
      ));
      output.secondary.palmCenter = this._smoothPoint(
        this._getPalmCenter(secondaryLandmarks),
        'secondaryPalm-center'
      );
      output.secondary.pinchDelta = result.pinchDelta;
      output.secondary.angleDelta = result.angleDelta;
    } else {
      this.lastPinchAngle = null;
      this.lastHandAngle = null;
      this._lastControlGesture = CONTROL_GESTURES.IDLE;
      this._idleFrameCount = 0;
      this._resetPointBuffers('secondary');
      this._resetPointBuffers('secondaryPalm');
    }

    return output;
  }

  /**
   * Detect control gesture from secondary hand landmarks.
   */
  _detectControlGesture(landmarks) {
    const result = { gesture: CONTROL_GESTURES.IDLE, pinchDelta: 0, angleDelta: 0 };

    const isFingerUp = (fingerIndex) => {
      const tip = landmarks[fingerIndex * 4 + 4];
      const pip = landmarks[fingerIndex * 4 + 2];
      return tip.y < pip.y;
    };

    const indexUp = isFingerUp(1);
    const middleUp = isFingerUp(2);
    const ringUp = isFingerUp(3);
    const pinkyUp = isFingerUp(4);

    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const indexBase = landmarks[5];
    const pinkyBase = landmarks[17];

    // Pinch distance
    const pinchDist = Math.sqrt(
      Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2)
    );
    const pinchAngle = Math.atan2(indexTip.y - thumbTip.y, indexTip.x - thumbTip.x);

    // Palm axis angle is more stable than wrist-to-middle for twist gestures.
    const handAngle = Math.atan2(pinkyBase.y - indexBase.y, pinkyBase.x - indexBase.x);

    // === SCALE: Pinch gesture (thumb + index very close)
    // While pinching, clockwise rotation increases size and anticlockwise decreases it.
    if (pinchDist < 0.06) {
      result.gesture = CONTROL_GESTURES.SCALE;
      if (this.lastPinchAngle !== null) {
        result.pinchDelta = this._normalizeAngle(pinchAngle - this.lastPinchAngle);
      }
      this.lastPinchAngle = pinchAngle;
      this.lastHandAngle = null;
      return result;
    }
    this.lastPinchAngle = null;

    // === MENU: Three fingers up (index + middle + ring) ===
    if (indexUp && middleUp && ringUp && !pinkyUp) {
      this.lastHandAngle = null;
      return { ...result, gesture: CONTROL_GESTURES.MENU };
    }

    // === ROTATE: All fingers up (open palm) + wrist twist ===
    if (indexUp && middleUp && ringUp && pinkyUp) {
      result.gesture = CONTROL_GESTURES.ROTATE;
      if (this.lastHandAngle !== null) {
        result.angleDelta = this._normalizeAngle(handAngle - this.lastHandAngle) * 0.9;
        if (Math.abs(result.angleDelta) > 0.35) {
          result.angleDelta = 0;
        }
      }
      this.lastHandAngle = handAngle;
      return result;
    }
    this.lastHandAngle = null;

    // === MOVE: Two fingers up (index + middle) ===
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
      result.gesture = CONTROL_GESTURES.MOVE;
      return result;
    }

    return result;
  }

  _smoothPoint(point, key) {
    if (!point) return null;

    const previous = this.pointBuffers[key];
    const prevVelocity = this._velocityBuffers[key] || { vx: 0, vy: 0 };
    const isSecondary = key.startsWith('secondary');
    const isErase = key.includes('erase');

    if (!previous) {
      const initialPoint = { x: point.x, y: point.y, z: point.z ?? 0 };
      this.pointBuffers[key] = initialPoint;
      this._velocityBuffers[key] = { vx: 0, vy: 0 };
      return { ...initialPoint };
    }

    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const dz = (point.z ?? 0) - previous.z;
    const movement = Math.hypot(dx, dy);

    // Adaptive dead zone: larger for erase, base for others
    const deadzone = isErase ? 0.003 : 0.002;

    if (movement < deadzone && Math.abs(dz) < 0.003) {
      // Decay velocity toward zero when in dead zone
      this._velocityBuffers[key] = { vx: prevVelocity.vx * 0.5, vy: prevVelocity.vy * 0.5 };
      return { ...previous };
    }

    // 1€ filter inspired: adaptive alpha based on velocity
    // Higher velocity → higher alpha (more responsive)
    // Lower velocity → lower alpha (more stable, less jitter)
    const baseMinCutoff = isSecondary ? 0.008 : 0.012; // stability at rest
    const betaCoeff = isSecondary ? 0.004 : 0.007;      // responsiveness to speed
    const dCutoff = 0.7; // derivative cutoff

    // Smooth the velocity (derivative) first
    const alphaD = 1.0 / (1.0 + (1.0 / (2 * Math.PI * dCutoff)));
    const smoothVx = prevVelocity.vx + alphaD * (dx - prevVelocity.vx);
    const smoothVy = prevVelocity.vy + alphaD * (dy - prevVelocity.vy);
    this._velocityBuffers[key] = { vx: smoothVx, vy: smoothVy };

    const speed = Math.hypot(smoothVx, smoothVy);

    // Adaptive cutoff frequency
    const cutoff = baseMinCutoff + betaCoeff * speed;
    const tau = 1.0 / (2 * Math.PI * cutoff);
    const alpha = Math.max(0.05, Math.min(0.65, 1.0 / (1.0 + tau)));

    const smoothedPoint = {
      x: previous.x + dx * alpha,
      y: previous.y + dy * alpha,
      z: previous.z + dz * alpha,
    };

    this.pointBuffers[key] = smoothedPoint;
    return { ...smoothedPoint };
  }

  _resetPointBuffers(prefix) {
    Object.keys(this.pointBuffers)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => {
        delete this.pointBuffers[key];
      });
    Object.keys(this._velocityBuffers)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => {
        delete this._velocityBuffers[key];
      });
  }

  _getPalmCenter(landmarks) {
    const palmPoints = [0, 5, 9, 13, 17]
      .map((index) => landmarks[index])
      .filter(Boolean);

    if (palmPoints.length === 0) {
      return null;
    }

    const totals = palmPoints.reduce((accumulator, point) => ({
      x: accumulator.x + point.x,
      y: accumulator.y + point.y,
      z: accumulator.z + (point.z ?? 0),
    }), { x: 0, y: 0, z: 0 });

    return {
      x: totals.x / palmPoints.length,
      y: totals.y / palmPoints.length,
      z: totals.z / palmPoints.length,
    };
  }

  _getPrimaryErasePoint(landmarks) {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];

    if (!thumbTip || !indexTip) {
      return landmarks[8] || landmarks[9] || landmarks[0] || null;
    }

    return {
      x: (thumbTip.x + indexTip.x) / 2,
      y: (thumbTip.y + indexTip.y) / 2,
      z: ((thumbTip.z ?? 0) + (indexTip.z ?? 0)) / 2,
    };
  }

  _getPinchCenter(landmarks) {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];

    if (!thumbTip || !indexTip) {
      return indexTip || thumbTip || landmarks[8] || null;
    }

    return {
      x: (thumbTip.x + indexTip.x) / 2,
      y: (thumbTip.y + indexTip.y) / 2,
      z: ((thumbTip.z ?? 0) + (indexTip.z ?? 0)) / 2,
    };
  }

  _normalizeAngle(angle) {
    let nextAngle = angle;
    while (nextAngle > Math.PI) nextAngle -= Math.PI * 2;
    while (nextAngle < -Math.PI) nextAngle += Math.PI * 2;
    return nextAngle;
  }
}
