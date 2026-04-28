# 🎨 AirDrawer - Quick Start Guide

## ▶️ **Start Drawing in 30 Seconds**

### **1. Open the App**
```
The dev server is already running at: http://localhost:5173/
```
👉 **Click the link above or navigate to it in your browser**

### **2. Allow Camera Access**
When prompted, click "Allow" to access your webcam

### **3. Draw!**
Raise your hand in front of the camera and watch your hand position guide the drawing cursor

---

## 🎮 **Basic Controls**

### **Drawing**
- **Raise your hand** → Cursor follows your index finger
- **Make a pointing gesture** → Draw on canvas
- **Two hands** → Use secondary hand to transform strokes

### **Control Panel** (⚙️ icon, top-right)
- **Color Palette** → Click any colored square to change color
- **Sliders** → Adjust brush thickness and glow
- **Brush Style** → Select from 5 different brush effects
- **Effects** → Apply visual filters
- **Grid** → Toggle alignment grid on/off
- **Eraser** → Switch to eraser mode
- **Save** → Save drawing to browser history
- **Load** → Load previously saved drawings
- **Clear** → Erase entire canvas
- **Undo/Redo** → Revert or restore actions

---

## 🎨 **Feature Quick Tour**

### **1. Change Brush Style**
```
Control Panel → Brush Style → Select Style
Current options: Normal, Gradient, Dotted, Spray, Soft
```

### **2. Apply Visual Effects**
```
Control Panel → Effects → Select Filter
Try: Sketch (edge detection), Blur, Sepia, Invert
```

### **3. Show Grid Guide**
```
Control Panel → "Show Grid" button
Perfect for drawing geometric shapes
```

### **4. Use Eraser**
```
Control Panel → "Eraser" button
Button highlights when active
Click again to return to drawing
```

### **5. Save Your Drawing**
```
Control Panel → "Save" button
Drawing saved to browser (up to 10 drawings)
See confirmation message with drawing name
```

### **6. Load Saved Drawing**
```
Control Panel → "Load (N)" button
Click drawing name to load
Click "✕" to delete
```

---

## 👁️ **Hand Tracking Tips**

### **Improve Tracking Quality**
- ✅ Ensure good lighting from front/sides
- ✅ Keep hand clearly visible to camera
- ✅ Move hand smoothly (avoid jerky movements)
- ✅ Watch the **confidence indicator** (top-left)
  - Cyan dot = primary hand (drawing)
  - Orange dot = secondary hand (control)
  - Higher percentage = better tracking

### **Using Secondary Hand**
- **Move**: Place thumb + index finger in pinch, move to reposition stroke
- **Scale**: Pinch thumb + index, spread to enlarge, pinch to shrink
- **Rotate**: Use specific hand gesture (check help panel for details)

---

## 🎯 **Pro Tips**

1. **Layer Your Work**: Save frequently before trying new effects
2. **Use Grid**: Enable grid for precise, geometric designs
3. **Combine Effects**: Sketch effect + Sepia = cool vintage look
4. **Brush Styles**: Spray works great for organic shapes
5. **Hand Position**: Draw with a relaxed arm, not tense
6. **Background**: Solid color background behind you helps tracking
7. **Distance**: Sit 1-3 feet from camera for best tracking

---

## 📁 **What Was Added**

### **New Features** ✨
- 5 Brush Styles (Normal, Gradient, Dotted, Spray, Soft)
- 6 Visual Filters (Blur, Sketch, Invert, Sepia, Brightness)
- Grid/Guide System
- Eraser Tool
- Drawing Save/Load System (Browser Storage)
- Hand Confidence Indicator
- Layer Management Backend

### **Preserved Features** ✅
- Hand gesture drawing
- Undo/Redo
- Multi-hand control (move, scale, rotate)
- Camera toggle
- Gesture toggle
- Help documentation
- Color selection (6 neon colors)
- Customizable brush size & glow

---

## 📚 **Documentation Files**

| File | Purpose |
|------|---------|
| [FEATURES_GUIDE.md](FEATURES_GUIDE.md) | Detailed feature documentation |
| [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md) | How to extend & customize |
| [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) | Technical overview |

---

## ⚙️ **Troubleshooting**

### **Camera not working?**
```
1. Check browser permissions (allow camera access)
2. Ensure camera isn't in use by another app
3. Try refreshing the page
4. Check browser console for errors (F12)
```

### **Hand not tracking?**
```
1. Improve lighting (more light from front/sides)
2. Ensure good contrast (avoid wearing black gloves)
3. Keep hand in center of frame
4. Avoid back-lighting situations
```

### **Drawing lag?**
```
1. Close other tabs/applications
2. Reduce brush size or disable filters
3. Clear the canvas (start fresh)
4. Restart the browser
```

### **Strokes look weird?**
```
1. Try different brush styles
2. Adjust brush thickness slider
3. Reduce glow intensity
4. Clear canvas and try again
```

---

## 💾 **Saving Your Work**

### **Two Ways to Save**

**Option 1: Save as Image (PNG)**
```
Control Panel → "Save IMG" button
Downloads PNG file to your Downloads folder
```

**Option 2: Save to History (Browser)**
```
Control Panel → "Save" button
Saves to browser (up to 10 drawings)
Can load later using "Load" button
```

### **Load Saved Drawings**
```
Control Panel → "Load (N)" button
Shows list of saved drawings
Click name to load
Click "✕" to delete
```

---

## 🎬 **Example Workflows**

### **Workflow 1: Create & Export**
1. Open app
2. Draw with hand
3. Apply effect (e.g., Sketch filter)
4. Click "Save IMG" to download PNG
5. Done!

### **Workflow 2: Experiment & Save**
1. Draw something
2. Save to history ("Save" button)
3. Try different brush styles
4. Try different effects
5. Load saved version to compare ("Load" button)

### **Workflow 3: Grid-Based Design**
1. Enable Grid ("Show Grid" button)
2. Select drawing tool
3. Draw using grid as alignment guide
4. Perfect for geometric designs

### **Workflow 4: Eraser Cleanup**
1. Draw with normal brush
2. Click "Eraser" button (becomes active)
3. Erase unwanted parts
4. Click "Eraser" again to return to drawing
5. Continue drawing

---

## 🔄 **Browser Storage Info**

### **LocalStorage Details**
- **Max drawings saved**: 10 (older ones removed)
- **Storage location**: Browser's local storage
- **Persistence**: Drawings stay until you manually delete
- **Clearing data**: Deleting browser data will remove drawings
- **Export**: Can export individual drawings as JSON (for backup)

---

## 🎓 **Learn More**

### **Deep Dive into Features**
👉 See [FEATURES_GUIDE.md](FEATURES_GUIDE.md)

### **Extend the App**
👉 See [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md)

### **Technical Details**
👉 See [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)

---

## 🚀 **Ready to Create?**

**Navigate to: http://localhost:5173/**

Allow camera access, raise your hand, and start drawing! 🎨

**Questions?** Check the Help panel (❓ icon) or review documentation files.

---

**Happy creating! 🎨✨👋**
