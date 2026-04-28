# Developer Guide - Extending AirDrawer Features

## 🏗️ **Architecture Overview**

### Module Structure
```
src/
├── App.jsx                 - Main app state & handlers
├── components/
│   ├── DrawingCanvas.jsx  - Canvas rendering & gesture handling
│   ├── ControlPanel.jsx   - UI controls & settings
│   ├── CameraView.jsx     - Webcam feed
│   └── HelpPanel.jsx      - Help documentation
└── modules/
    ├── drawingEngine.js       - Canvas drawing logic
    ├── strokeManager.js       - Stroke data management
    ├── gestureController.js   - Hand gesture detection
    ├── gestureInterpreter.js  - Gesture interpretation
    ├── handTracking.js        - MediaPipe hand detection
    ├── interactionEngine.js   - Stroke interaction (selection, erasing)
    ├── transformEngine.js     - Stroke transformation (move, scale, rotate)
    ├── brushStyles.js         - NEW: Brush rendering styles
    ├── filterEngine.js        - NEW: Visual effects/filters
    ├── drawingHistory.js      - NEW: Save/load drawings
    └── layerManager.js        - NEW: Layer management
```

---

## 🎨 **Extending Brush Styles**

### Add a New Brush Style

1. **Add to BrushStyles.STYLES**
```javascript
static STYLES = {
  NORMAL: 'normal',
  GRADIENT: 'gradient',
  DOTTED: 'dotted',
  SPRAY: 'spray',
  SOFT: 'soft',
  WATERCOLOR: 'watercolor',  // NEW
};
```

2. **Implement Drawing Method**
```javascript
static _drawWatercolorStroke(ctx, points, color, lineWidth, isSelected) {
  // Your custom rendering logic
  // Use ctx.drawImage, filters, or any canvas API
}
```

3. **Add Switch Case**
```javascript
case this.STYLES.WATERCOLOR:
  this._drawWatercolorStroke(ctx, points, color, lineWidth, isSelected);
  break;
```

4. **Update UI in ControlPanel.jsx**
```javascript
{Object.values(brushStyles).map((style) => (
  <motion.button>...</motion.button>
))}
// Automatically picks up new style from BrushStyles.STYLES
```

---

## 🎭 **Adding New Filters**

### Add a New Filter Effect

1. **Add to FilterEngine.FILTERS**
```javascript
static FILTERS = {
  NONE: 'none',
  BLUR: 'blur',
  SKETCH: 'sketch',
  INVERT: 'invert',
  SEPIA: 'sepia',
  BRIGHTNESS: 'brightness',
  VINTAGE: 'vintage',  // NEW
};
```

2. **Implement Filter Method**
```javascript
static _applyVintage(data, intensity) {
  // Manipulate imageData.data array
  // Each pixel: [R, G, B, A] as 4 consecutive array elements
  for (let i = 0; i < data.length; i += 4) {
    // Reduce saturation, add grain, adjust color curves
  }
}
```

3. **Add to Apply Function**
```javascript
case this.FILTERS.VINTAGE:
  this._applyVintage(data, intensity);
  break;
```

---

## 💾 **Using Drawing History**

### Save Drawings Programmatically
```javascript
const history = new DrawingHistory();
const drawing = history.saveDrawing(strokes, 'My Drawing');
console.log(drawing.id); // Timestamp ID
```

### Load Drawings
```javascript
const drawing = history.loadDrawing(drawingId);
canvas.loadStrokes(drawing.strokes);
```

### Export/Import
```javascript
// Export as JSON file
const url = history.exportDrawing(drawingId);
// User downloads file

// Import from file
const file = document.getElementById('file-input').files[0];
await history.importDrawing(file);
```

---

## 🎚️ **Using Layer Manager**

### Create & Manage Layers
```javascript
const layers = new LayerManager();

// Create layers
const layer1 = layers.createLayer('Background');
const layer2 = layers.createLayer('Foreground');

// Set active layer
layers.setActiveLayer(layer2.id);

// Add strokes to active layer
const stroke = {
  points: [...],
  color: '#00ffff',
  lineWidth: 8,
};
layers.addStrokeToActive(stroke);

// Get all visible strokes across layers
const allStrokes = layers.getAllVisibleStrokes();

// Toggle visibility
layers.toggleLayerVisibility(layer1.id);

// Merge layers
layers.mergeLayerDown(layer2.id);
```

---

## 🎯 **Adding UI for Layers**

Create a new component `LayerPanel.jsx`:

```javascript
import React, { useState } from 'react';

const LayerPanel = ({ layerManager, onLayersChange }) => {
  const layers = layerManager.getLayers();

  return (
    <div className="layer-panel">
      {layers.map((layer) => (
        <div
          key={layer.id}
          className={layer.id === layerManager.activeLayerId ? 'active' : ''}
          onClick={() => {
            layerManager.setActiveLayer(layer.id);
            onLayersChange();
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              layerManager.toggleLayerVisibility(layer.id);
              onLayersChange();
            }}
          >
            {layer.visible ? '👁' : '👁‍🗨'}
          </button>
          <span>{layer.name}</span>
        </div>
      ))}
    </div>
  );
};

export default LayerPanel;
```

---

## 🔌 **Integrating New Modules**

### Example: Add Undo History Stack

1. **Create undoHistoryEngine.js**
```javascript
export class UndoHistoryEngine {
  constructor(maxStates = 50) {
    this.history = [];
    this.currentIndex = -1;
    this.maxStates = maxStates;
  }

  pushState(strokes) {
    // Remove any future states if we're in the middle
    this.history = this.history.slice(0, this.currentIndex + 1);
    
    this.history.push(JSON.parse(JSON.stringify(strokes)));
    
    // Limit history size
    if (this.history.length > this.maxStates) {
      this.history.shift();
    } else {
      this.currentIndex++;
    }
  }

  undo() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return this.history[this.currentIndex];
    }
    return null;
  }

  redo() {
    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      return this.history[this.currentIndex];
    }
    return null;
  }
}
```

2. **Use in DrawingCanvas.jsx**
```javascript
const historyEngine = useRef(new UndoHistoryEngine());

const saveCurrentPath = () => {
  if (currentPathRef.current) {
    managerRef.current.addStroke(...);
    // Save state after each stroke
    historyEngine.current.pushState(managerRef.current.getAllStrokes());
  }
};
```

---

## 🎬 **Adding Animation Support**

### Example: Playback Drawing Process

```javascript
export class DrawingPlayback {
  constructor(strokes) {
    this.strokes = strokes;
    this.playbackIndex = 0;
    this.isPlaying = false;
    this.speed = 1.0;
  }

  play() {
    this.isPlaying = true;
  }

  pause() {
    this.isPlaying = false;
  }

  getVisibleStrokes(progress = 0) {
    // Returns strokes up to a certain progress point
    const count = Math.floor(this.strokes.length * progress);
    return this.strokes.slice(0, count);
  }

  getAnimationFrames(fps = 30) {
    // Return strokes grouped by animation frames
    // Useful for video export
  }
}
```

---

## 🧪 **Testing New Features**

### Test Brush Styles
```javascript
// In browser console
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const points = [{x: 100, y: 100}, {x: 200, y: 200}];

BrushStyles.drawStroke(ctx, points, '#00ffff', 10, 'spray');
```

### Test Filters
```javascript
const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
FilterEngine.applyFilter(ctx, canvas, 'sketch', 0.8);
```

---

## 📦 **Performance Optimization Tips**

1. **Brush Styles**: Cache gradient objects if they're reused
2. **Filters**: Use offscreen canvas for complex filters
3. **Grid**: Cache grid drawing as image and redraw less frequently
4. **Layers**: Don't render invisible layers
5. **History**: Compress old states or use delta encoding

---

## 🔗 **External Dependencies**

- **React 19.2**: UI framework
- **Framer Motion 12.38**: Animations
- **Tailwind CSS**: Styling
- **MediaPipe**: Hand tracking (via CDN)
- **Three.js 0.183**: 3D graphics (loaded but currently unused - potential feature)
- **Lucide React**: Icons

---

## 🚀 **Future Enhancement Roadmap**

- [ ] Blend modes for layers (multiply, screen, overlay)
- [ ] Color picker with custom colors
- [ ] Drawing symmetry modes (mirror, radial)
- [ ] Particle system for advanced effects
- [ ] 3D drawing support (using Three.js)
- [ ] Animation timeline editor
- [ ] AI-powered auto-complete (shape recognition)
- [ ] Cloud storage integration
- [ ] Collaborative drawing (WebSockets)
- [ ] Pressure sensitivity (for compatible devices)

---

## 💡 **Code Style Guide**

```javascript
// Class naming
export class FeatureName {
  // Constant naming
  static CONSTANTS = { ... };

  // Method naming
  publicMethod() { ... }
  _privateMethod() { ... }
}

// Use arrow functions for callbacks
const handler = () => { ... };

// Document parameters
/**
 * Brief description
 * @param {Type} paramName - Description
 * @returns {Type} Description
 */
```

---

**Happy coding! Feel free to extend AirDrawer with your own creative features! 🎨✨**
