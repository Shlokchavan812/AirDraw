import React, { useState, useRef, useCallback, useMemo } from 'react';
import CameraView from './components/CameraView';
import DrawingCanvas from './components/DrawingCanvas';
import GestureMenu from './components/GestureMenu';
import HelpPanel from './components/HelpPanel';
import ControlPanel from './components/ControlPanel';
import { GestureInterpreter, CONTROL_GESTURES } from './modules/gestureInterpreter';
import { GESTURES } from './modules/gestureController';
import { BrushStyles } from './modules/brushStyles';
import { FilterEngine } from './modules/filterEngine';
import { DrawingHistory } from './modules/drawingHistory';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

function App() {
  const [settings, setSettings] = useState({
    color: '#00ffff',
    lineWidth: 8,
    glowIntensity: 20,
    brushStyle: BrushStyles.STYLES.NORMAL,
    isEraser: false,
    showGrid: false,
    filter: FilterEngine.FILTERS.NONE,
    filterIntensity: 1.0,
  });

  // Primary hand (drawing)
  const [gesture, setGesture] = useState(GESTURES.IDLE);
  const [landmark, setLandmark] = useState(null);
  const [eraseLandmark, setEraseLandmark] = useState(null);

  // Secondary hand (control)
  const [controlGesture, setControlGesture] = useState(CONTROL_GESTURES.IDLE);
  const [controlLandmark, setControlLandmark] = useState(null);
  const [controlPalmCenter, setControlPalmCenter] = useState(null);
  const [controlPinchDelta, setControlPinchDelta] = useState(0);
  const [controlAngleDelta, setControlAngleDelta] = useState(0);

  const [cameraVisible, setCameraVisible] = useState(true);
  const [gesturesEnabled, setGesturesEnabled] = useState(true);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [handConfidence, setHandConfidence] = useState({ primary: 0, secondary: 0 });
  const [savedDrawings, setSavedDrawings] = useState([]);

  const canvasRef = useRef(null);
  const historyRef = useRef(new DrawingHistory());
  const interpreter = useMemo(() => new GestureInterpreter(), []);

  const onResults = useCallback((results) => {
    if (!gesturesEnabled) {
      setGesture(GESTURES.IDLE);
      setLandmark(null);
      setEraseLandmark(null);
      setControlGesture(CONTROL_GESTURES.IDLE);
      setControlLandmark(null);
      setControlPalmCenter(null);
      return;
    }

    const { primary, secondary } = interpreter.interpret(results);

    // Track hand confidence
    if (results.multiHandedness && results.multiHandedness.length > 0) {
      setHandConfidence({
        primary: results.multiHandedness[0]?.score || 0,
        secondary: results.multiHandedness[1]?.score || 0,
      });
    }

    // Primary hand
    setGesture(primary.gesture);
    setLandmark(primary.landmark);
    setEraseLandmark(primary.eraseLandmark);

    // Secondary hand
    setControlGesture(secondary.gesture);
    setControlLandmark(secondary.landmark);
    setControlPalmCenter(secondary.palmCenter);
    setControlPinchDelta(secondary.pinchDelta);
    setControlAngleDelta(secondary.angleDelta);
  }, [interpreter, gesturesEnabled]);

  const handleSave = () => {
    const dataUrl = canvasRef.current?.save();
    if (dataUrl) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `air-drawing-${Date.now()}.png`;
      link.click();
    }
  };

  const handleSaveToHistory = () => {
    const strokes = canvasRef.current?.getStrokes();
    if (strokes) {
      const drawing = historyRef.current.saveDrawing(strokes);
      setSavedDrawings(historyRef.current.getAllDrawings());
      alert(`Drawing saved: ${drawing.name}`);
    }
  };

  const handleLoadDrawing = (drawingId) => {
    const drawing = historyRef.current.loadDrawing(drawingId);
    if (drawing && canvasRef.current) {
      canvasRef.current.loadStrokes(drawing.strokes);
    }
  };

  const handleDeleteDrawing = (drawingId) => {
    historyRef.current.deleteDrawing(drawingId);
    setSavedDrawings(historyRef.current.getAllDrawings());
  };

  const handleEraser = () => {
    setSettings(prev => ({
      ...prev,
      isEraser: false,
    }));
    setIsHelpOpen(true);
  };

  // Determine active mode label for the HUD
  const activeMode = controlGesture !== CONTROL_GESTURES.IDLE
    ? controlGesture.replace('CTRL_', '')
    : gesture;

  const primaryCursor = landmark
    ? {
        x: (1 - landmark.x) * window.innerWidth,
        y: landmark.y * window.innerHeight,
      }
    : null;

  const eraseCursor = eraseLandmark
    ? {
        x: (1 - eraseLandmark.x) * window.innerWidth,
        y: eraseLandmark.y * window.innerHeight,
      }
    : null;

  const secondaryCursor = controlLandmark
    ? {
        x: (1 - controlLandmark.x) * window.innerWidth,
        y: controlLandmark.y * window.innerHeight,
      }
    : null;

  const palmOrbitCenter = controlPalmCenter
    ? {
        x: (1 - controlPalmCenter.x) * window.innerWidth,
        y: controlPalmCenter.y * window.innerHeight,
      }
    : null;

  const gestureMenuVisible = controlGesture === CONTROL_GESTURES.MENU && !!secondaryCursor;

  return (
    <div className="app-container">
      {cameraVisible && (
        <CameraView
          onResults={onResults}
        />
      )}

      <DrawingCanvas
        ref={canvasRef}
        settings={settings}
        gesture={gesture}
        landmark={landmark}
        eraseLandmark={eraseLandmark}
        controlGesture={controlGesture}
        controlLandmark={controlLandmark}
        controlPinchDelta={controlPinchDelta}
        controlAngleDelta={controlAngleDelta}
      />

      <ControlPanel
        settings={settings}
        onSettingsChange={(newSettings) => setSettings(prev => ({
          ...prev,
          ...newSettings,
          isEraser: false,
        }))}
        onClear={() => canvasRef.current?.clear()}
        onUndo={() => canvasRef.current?.undo()}
        onRedo={() => canvasRef.current?.redo()}
        onSave={handleSave}
        onSaveToHistory={handleSaveToHistory}
        onLoadDrawing={handleLoadDrawing}
        onDeleteDrawing={handleDeleteDrawing}
        onToggleCamera={() => setCameraVisible(!cameraVisible)}
        cameraVisible={cameraVisible}
        gestureVisible={gesturesEnabled}
        onToggleGestures={() => setGesturesEnabled(!gesturesEnabled)}
        onHelp={() => setIsHelpOpen(true)}
        onToggleEraser={handleEraser}
        savedDrawings={savedDrawings}
        handConfidence={handConfidence}
        brushStyles={BrushStyles.STYLES}
        filters={FilterEngine.FILTERS}
      />

      <HelpPanel isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      <GestureMenu
        visible={gestureMenuVisible}
        cursor={secondaryCursor}
        settings={settings}
        brushStyles={BrushStyles.STYLES}
        filters={FilterEngine.FILTERS}
        onSettingsChange={(newSettings) => setSettings(prev => ({
          ...prev,
          ...newSettings,
          isEraser: false,
        }))}
        onUndo={() => canvasRef.current?.undo()}
        onRedo={() => canvasRef.current?.redo()}
        onClear={() => canvasRef.current?.clear()}
        onSave={handleSave}
      />

      {/* Floating Gesture Status */}
      <AnimatePresence>
        {activeMode !== 'IDLE' && activeMode !== CONTROL_GESTURES.IDLE && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="gesture-status glass-meta"
          >
            {activeMode} MODE
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Hand Cursor */}
      {primaryCursor && (
        <div
          style={{
            position: 'fixed',
            left: gesture === GESTURES.ERASE && eraseCursor ? eraseCursor.x : primaryCursor.x,
            top: gesture === GESTURES.ERASE && eraseCursor ? eraseCursor.y : primaryCursor.y,
            width: gesture === GESTURES.ERASE ? '58px' : '18px',
            height: gesture === GESTURES.ERASE ? '58px' : '18px',
            backgroundColor: gesture === GESTURES.ERASE ? 'transparent' : settings.color,
            border: gesture === GESTURES.ERASE ? '2px solid rgba(255, 70, 70, 0.85)' : 'none',
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            boxShadow: gesture === GESTURES.ERASE
              ? '0 0 18px 5px rgba(255, 0, 0, 0.65), inset 0 0 12px 2px rgba(255, 70, 70, 0.5)'
              : `0 0 18px 4px ${settings.color}`,
            opacity: 1,
            zIndex: 40,
            pointerEvents: 'none',
            transition: 'left 0.05s linear, top 0.05s linear, width 0.12s ease, height 0.12s ease',
            willChange: 'left, top, width, height',
          }}
        />
      )}

      {/* Secondary Hand Cursor */}
      {secondaryCursor && (
        <div
          style={{
            position: 'fixed',
            left: secondaryCursor.x,
            top: secondaryCursor.y,
            width: '18px',
            height: '18px',
            backgroundColor: 'transparent',
            border: controlGesture === CONTROL_GESTURES.MOVE
              ? '2px solid rgba(100, 180, 255, 0.85)'
              : controlGesture === CONTROL_GESTURES.SCALE
                ? '2px solid rgba(0, 255, 200, 0.85)'
                : controlGesture === CONTROL_GESTURES.MENU
                  ? '2px solid rgba(255, 255, 255, 0.92)'
                : '2px solid rgba(255, 165, 0, 0.8)',
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            boxShadow: controlGesture === CONTROL_GESTURES.MOVE
              ? '0 0 20px 4px rgba(100, 180, 255, 0.75)'
              : controlGesture === CONTROL_GESTURES.SCALE
                ? '0 0 20px 4px rgba(0, 255, 200, 0.75)'
                : controlGesture === CONTROL_GESTURES.MENU
                  ? '0 0 18px 4px rgba(255, 255, 255, 0.7)'
                : '0 0 18px 4px rgba(255, 165, 0, 0.75)',
            opacity: 1,
            zIndex: 40,
            pointerEvents: 'none',
            transition: 'left 0.05s linear, top 0.05s linear',
            willChange: 'left, top',
          }}
        />
      )}

      {controlGesture === CONTROL_GESTURES.ROTATE && palmOrbitCenter && (
        <div
          className="palm-orbit"
          style={{
            left: palmOrbitCenter.x,
            top: palmOrbitCenter.y,
          }}
        >
          {'ROTATE'.split('').map((letter, index) => (
            <span
              key={`${letter}-${index}`}
              className="palm-orbit-letter"
              style={{
                '--orbit-angle': `${(index / 'ROTATE'.length) * 360}deg`,
                '--orbit-delay': `${index * 0.08}s`,
              }}
            >
              {letter}
            </span>
          ))}
        </div>
      )}

      {!landmark && !controlLandmark && (
        <div className="overlay-message">
          👋 Raise your hand to start drawing
        </div>
      )}

      {/* Hand Confidence Indicator */}
      <AnimatePresence>
        {(handConfidence.primary > 0 || handConfidence.secondary > 0) && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            style={{
              position: 'fixed',
              top: '24px',
              left: '24px',
              zIndex: 90,
              fontSize: '12px',
              color: 'rgba(255, 255, 255, 0.7)',
            }}
          >
            {handConfidence.primary > 0 && (
              <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: `rgb(0, ${Math.floor(handConfidence.primary * 255)}, 255)`,
                  boxShadow: `0 0 8px rgba(0, ${Math.floor(handConfidence.primary * 255)}, 255, 0.8)`,
                }} />
                Primary: {Math.round(handConfidence.primary * 100)}%
              </div>
            )}
            {handConfidence.secondary > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: `rgb(255, ${Math.floor(handConfidence.secondary * 255)}, 0)`,
                  boxShadow: `0 0 8px rgba(255, ${Math.floor(handConfidence.secondary * 255)}, 0, 0.8)`,
                }} />
                Secondary: {Math.round(handConfidence.secondary * 100)}%
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
