import { TransformEngine } from './transformEngine';
import { BrushStyles } from './brushStyles';
import { FilterEngine } from './filterEngine';

export class DrawingEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  clearCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * @param {Array} strokes - All committed strokes from StrokeManager
   * @param {Object|null} currentPath - The in-progress drawing path
   * @param {number|null} selectedStrokeId - ID of stroke selected by control hand
   * @param {string} controlGesture - Current control gesture for visual guides
   * @param {string} brushStyle - Current brush style
   * @param {boolean} showGrid - Whether to show grid
   * @param {string} filter - Current filter effect
   * @param {number} filterIntensity - Filter intensity (0-1)
   */
  draw(strokes, currentPath = null, selectedStrokeId = null, controlGesture = 'CTRL_IDLE', 
       brushStyle = 'normal', showGrid = false, filter = 'none', filterIntensity = 1.0) {
    this.clearCanvas();
    const ctx = this.ctx;

    // Draw grid if enabled
    if (showGrid) {
      this._drawGrid(ctx);
    }

    const allStrokes = [...strokes];
    if (currentPath) allStrokes.push(currentPath);

    allStrokes.forEach((stroke) => {
      if (!stroke.points || stroke.points.length === 0) return;

      // Get transformed points if stroke has transform, otherwise use raw points
      const points = stroke.transform
        ? TransformEngine.getTransformedPoints(stroke)
        : stroke.points;

      if (points.length < 2 && points.length !== 1) return;

      const isSelected = selectedStrokeId !== null && stroke.id === selectedStrokeId;

      ctx.save();

      // --- Draw the stroke using brush styles ---
      if (stroke.isEraser) {
        // Handle eraser strokes
        ctx.globalCompositeOperation = 'destination-out';
        ctx.clearRect(
          Math.min(...points.map(p => p.x)) - stroke.lineWidth,
          Math.min(...points.map(p => p.y)) - stroke.lineWidth,
          Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x)) + stroke.lineWidth * 2,
          Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y)) + stroke.lineWidth * 2
        );
        ctx.globalCompositeOperation = 'source-over';
      } else if (points.length === 1) {
        // Single point
        ctx.beginPath();
        ctx.arc(points[0].x, points[0].y, stroke.lineWidth / 2, 0, 2 * Math.PI);
        ctx.fillStyle = isSelected ? '#ffffff' : stroke.color;
        ctx.fill();
      } else {
        // Use brush style for multi-point strokes
        const appliedBrushStyle = stroke.brushStyle || brushStyle;
        
        // Apply shadow for glow effect
        if (!isSelected) {
          ctx.shadowBlur = stroke.glowIntensity || 0;
          ctx.shadowColor = stroke.color;
        } else {
          ctx.shadowBlur = (stroke.glowIntensity || 15) * 2.5;
          ctx.shadowColor = '#ffffff';
        }

        BrushStyles.drawStroke(
          ctx,
          points,
          isSelected ? '#ffffff' : stroke.color,
          stroke.lineWidth * (stroke.transform?.scale || 1),
          appliedBrushStyle,
          isSelected
        );

        ctx.shadowBlur = 0;
      }

      // --- Visual Guides for Selected Stroke ---
      if (isSelected) {
        this._drawSelectionGuides(ctx, points, stroke, controlGesture);
      }

      ctx.restore();
    });

    // Apply filters
    if (filter !== 'none') {
      FilterEngine.applyFilter(ctx, this.canvas, filter, filterIntensity);
    }
  }

  /**
   * Draw a grid on the canvas
   */
  _drawGrid(ctx) {
    const gridSize = 50;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Draw visual guides around a selected stroke.
   */
  _drawSelectionGuides(ctx, points, stroke, controlGesture) {
    // Calculate bounding box center
    let cx = 0, cy = 0;
    for (const p of points) { cx += p.x; cy += p.y; }
    cx /= points.length;
    cy /= points.length;

    // Calculate bounding radius
    let maxR = 0;
    for (const p of points) {
      const d = Math.sqrt((p.x - cx) ** 2 + (p.y - cy) ** 2);
      if (d > maxR) maxR = d;
    }
    const guideRadius = maxR + 20;

    ctx.save();

    // Dashed selection ring
    ctx.beginPath();
    ctx.arc(cx, cy, guideRadius, 0, 2 * Math.PI);
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Mode-specific guides
    if (controlGesture === 'CTRL_ROTATE') {
      // Rotation arc indicator
      const angle = stroke.transform?.rotation || 0;
      ctx.beginPath();
      ctx.arc(cx, cy, guideRadius + 8, -Math.PI / 2, -Math.PI / 2 + angle, angle < 0);
      ctx.strokeStyle = 'rgba(255, 165, 0, 0.7)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Arrow at end
      const endAngle = -Math.PI / 2 + angle;
      const ax = cx + (guideRadius + 8) * Math.cos(endAngle);
      const ay = cy + (guideRadius + 8) * Math.sin(endAngle);
      ctx.beginPath();
      ctx.arc(ax, ay, 5, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(255, 165, 0, 0.9)';
      ctx.fill();
    } else if (controlGesture === 'CTRL_SCALE') {
      // Scale expansion rings
      const scale = stroke.transform?.scale || 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, guideRadius * (0.5 + i * 0.2), 0, 2 * Math.PI);
        ctx.strokeStyle = `rgba(0, 255, 200, ${0.15 * (4 - i)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // Scale label
      ctx.fillStyle = 'rgba(0, 255, 200, 0.8)';
      ctx.font = '12px monospace';
      ctx.fillText(`${(scale * 100).toFixed(0)}%`, cx - 15, cy - guideRadius - 12);
    } else if (controlGesture === 'CTRL_MOVE') {
      // Move shadow
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(100, 180, 255, 0.6)';
      ctx.fill();
      // Crosshair
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy); ctx.lineTo(cx + 12, cy);
      ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy + 12);
      ctx.strokeStyle = 'rgba(100, 180, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  saveAsImage() {
    return this.canvas.toDataURL('image/png');
  }
}
