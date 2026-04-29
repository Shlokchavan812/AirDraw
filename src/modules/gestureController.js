export const GESTURES = {
  IDLE: 'IDLE',
  DRAW: 'DRAW',
  ERASE: 'ERASE',
  CLEAR: 'CLEAR',
  MOVE: 'MOVE',
};

export class GestureController {
  constructor() {
    this.currentGesture = GESTURES.IDLE;
    this.lastGesture = GESTURES.IDLE;
    this.gestureStartTime = Date.now();
    this.pendingGesture = GESTURES.IDLE;
    this.pendingFrames = 0;
    this.framesToConfirm = 3;
    this.idleFramesToConfirm = 2;
    this.eraseFramesToConfirm = 5;
    this.clearFramesToConfirm = 8;
  }

  detectGesture(landmarks) {
    if (!landmarks) return GESTURES.IDLE;

    const isFingerUp = (fingerIndex) => {
      // Finger indices: 0:Thumb, 1:Index, 2:Middle, 3:Ring, 4:Pinky
      // Landmarks: Thumb(4), Index(8), Middle(12), Ring(16), Pinky(20)
      const tip = landmarks[fingerIndex * 4 + 4];
      const pip = landmarks[fingerIndex * 4 + 2];
      return tip.y < pip.y;
    };

    const thumbUp = isFingerUp(0);
    const indexUp = isFingerUp(1);
    const middleUp = isFingerUp(2);
    const ringUp = isFingerUp(3);
    const pinkyUp = isFingerUp(4);

    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const pinchDistance = Math.sqrt(
      Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2)
    );

    // 1. Fist -> CLEAR ALL
    if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
      return GESTURES.CLEAR;
    }

    // 2. Pinch -> ERASE
    if (pinchDistance < 0.045 && !middleUp && !ringUp && !pinkyUp) {
      return GESTURES.ERASE;
    }

    // 3. Two fingers up (index + middle) = IDLE / stop drawing
    //    This is the "pointer" gesture — user is indicating they want to pause.
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
      return GESTURES.IDLE;
    }

    // 4. Only index finger up = DRAW
    if (indexUp && !middleUp && !ringUp && !pinkyUp) {
      return GESTURES.DRAW;
    }

    return GESTURES.IDLE;
  }

  update(landmarks) {
    const detected = this.detectGesture(landmarks);

    if (detected === this.currentGesture) {
      this.pendingGesture = detected;
      this.pendingFrames = 0;
      return this.currentGesture;
    }

    if (detected !== this.pendingGesture) {
      this.pendingGesture = detected;
      this.pendingFrames = 1;
      return this.currentGesture;
    }

    this.pendingFrames += 1;
    let requiredFrames = this.framesToConfirm;
    if (detected === GESTURES.IDLE) {
      requiredFrames = this.idleFramesToConfirm;
    } else if (detected === GESTURES.ERASE) {
      requiredFrames = this.eraseFramesToConfirm;
    } else if (detected === GESTURES.CLEAR) {
      requiredFrames = this.clearFramesToConfirm;
    }

    if (this.pendingFrames >= requiredFrames) {
      this.lastGesture = this.currentGesture;
      this.currentGesture = detected;
      this.gestureStartTime = Date.now();
      this.pendingFrames = 0;
    }

    return this.currentGesture;
  }
}
