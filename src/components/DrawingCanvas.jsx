import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { DrawingEngine } from '../modules/drawingEngine';
import { StrokeManager } from '../modules/strokeManager';
import { InteractionEngine } from '../modules/interactionEngine';
import { TransformEngine } from '../modules/transformEngine';

const DrawingCanvas = forwardRef(({ 
  settings, gesture, landmark, eraseLandmark,
  controlGesture, controlLandmark, controlPinchDelta, controlAngleDelta
}, ref) => {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const managerRef = useRef(null);
  const interactionRef = useRef(null);
  const transformRef = useRef(null);

  // Current in-progress path
  const currentPathRef = useRef(null);
  const lastPointRef = useRef(null);
  const settingsRef = useRef(settings);
  const drawConfigRef = useRef({
    smoothing: 0.38,
    minPointDistance: 0.8,
    interpolationStep: 4,
    maxJumpDistance: 110,
  });

  // Track control gesture for rendering
  const controlGestureRef = useRef('CTRL_IDLE');

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useImperativeHandle(ref, () => ({
    clear: () => managerRef.current?.clear(),
    undo: () => managerRef.current?.undo(),
    redo: () => managerRef.current?.redo(),
    save: () => engineRef.current?.saveAsImage(),
    getStrokes: () => managerRef.current?.getAllStrokes() || [],
    loadStrokes: (strokes) => {
      if (managerRef.current) {
        managerRef.current.clear();
        strokes.forEach(stroke => {
          managerRef.current.addStroke(
            stroke.points,
            stroke.color,
            stroke.lineWidth,
            stroke.glowIntensity
          );
        });
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    managerRef.current = new StrokeManager();
    interactionRef.current = new InteractionEngine(managerRef.current);
    transformRef.current = new TransformEngine(managerRef.current);
    engineRef.current = new DrawingEngine(canvas);

    let animationFrameId;
    const renderLoop = () => {
      if (engineRef.current && managerRef.current) {
        const renderSettings = settingsRef.current;
        const selectedId = transformRef.current?.getSelectedStrokeId() 
          ?? interactionRef.current?.getSelectedStrokeId() 
          ?? null;
        engineRef.current.draw(
          managerRef.current.getAllStrokes(),
          currentPathRef.current,
          selectedId,
          controlGestureRef.current,
          renderSettings.brushStyle,
          renderSettings.showGrid,
          renderSettings.filter,
          renderSettings.filterIntensity
        );
      }
      animationFrameId = requestAnimationFrame(renderLoop);
    };
    renderLoop();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const saveCurrentPath = () => {
    if (currentPathRef.current) {
      managerRef.current.addStroke(
        currentPathRef.current.points,
        currentPathRef.current.color,
        currentPathRef.current.lineWidth,
        currentPathRef.current.glowIntensity
      );
      currentPathRef.current = null;
      lastPointRef.current = null;
    }
  };

  const beginPathAtPoint = (x, y) => {
    currentPathRef.current = {
      points: [{ x, y }],
      color: settings.color,
      lineWidth: settings.lineWidth,
      glowIntensity: settings.glowIntensity,
      brushStyle: settings.brushStyle,
      isEraser: false,
    };
    lastPointRef.current = { x, y };
  };

  // === PRIMARY HAND: Drawing gestures ===
  useEffect(() => {
    if (!landmark || !managerRef.current || !interactionRef.current) return;

    const activeLandmark = gesture === 'ERASE' && eraseLandmark ? eraseLandmark : landmark;
    const x = (1 - activeLandmark.x) * canvasRef.current.width;
    const y = activeLandmark.y * canvasRef.current.height;

    switch (gesture) {
      case 'DRAW':
        if (!currentPathRef.current) {
          beginPathAtPoint(x, y);
        } else {
          const { smoothing, minPointDistance, interpolationStep, maxJumpDistance } = drawConfigRef.current;
          const previousPoint = lastPointRef.current ?? { x, y };
          const rawDx = x - previousPoint.x;
          const rawDy = y - previousPoint.y;
          const rawDistance = Math.hypot(rawDx, rawDy);

          if (rawDistance > maxJumpDistance) {
            saveCurrentPath();
            beginPathAtPoint(x, y);
            break;
          }

          const smoothedX = previousPoint.x + rawDx * smoothing;
          const smoothedY = previousPoint.y + rawDy * smoothing;
          const smoothDx = smoothedX - previousPoint.x;
          const smoothDy = smoothedY - previousPoint.y;
          const smoothDistance = Math.hypot(smoothDx, smoothDy);

          if (smoothDistance < minPointDistance) {
            break;
          }

          const steps = Math.max(1, Math.ceil(smoothDistance / interpolationStep));
          for (let step = 1; step <= steps; step += 1) {
            currentPathRef.current.points.push({
              x: previousPoint.x + (smoothDx * step) / steps,
              y: previousPoint.y + (smoothDy * step) / steps,
            });
          }

          lastPointRef.current = { x: smoothedX, y: smoothedY };
        }
        break;

      case 'ERASE':
        saveCurrentPath();
        interactionRef.current.handleErase(x, y);
        break;

      case 'CLEAR':
        saveCurrentPath();
        managerRef.current.clear();
        break;

      default:
        saveCurrentPath();
        break;
    }
  }, [gesture, landmark, eraseLandmark, settings]);

  // === SECONDARY HAND: Control gestures (move/scale/rotate) ===
  useEffect(() => {
    if (!transformRef.current) return;
    controlGestureRef.current = controlGesture || 'CTRL_IDLE';

    if (!controlLandmark) {
      transformRef.current.releaseAll();
      return;
    }

    const x = (1 - controlLandmark.x) * canvasRef.current.width;
    const y = controlLandmark.y * canvasRef.current.height;

    switch (controlGesture) {
      case 'CTRL_MOVE':
        transformRef.current.handleMove(x, y);
        break;

      case 'CTRL_SCALE':
        // First, select nearest if not already selected
        transformRef.current.selectNearest(x, y);
        transformRef.current.handleMove(x, y);
        transformRef.current.handleScale(controlPinchDelta || 0);
        break;

      case 'CTRL_ROTATE':
        transformRef.current.selectNearest(x, y);
        transformRef.current.handleRotate(controlAngleDelta || 0);
        break;

      default:
        transformRef.current.releaseAll();
        break;
    }
  }, [controlGesture, controlLandmark, controlPinchDelta, controlAngleDelta]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 10,
        pointerEvents: 'none',
      }}
    />
  );
});

export default DrawingCanvas;
