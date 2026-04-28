/**
 * Brush Style Engine - Provides different brush rendering modes
 */

export class BrushStyles {
  static STYLES = {
    NORMAL: 'normal',
    GRADIENT: 'gradient',
    DOTTED: 'dotted',
    SPRAY: 'spray',
    SOFT: 'soft',
  };

  /**
   * Draw a stroke with the specified brush style
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Array} points - Array of {x, y} points
   * @param {string|CanvasGradient} color - Color or gradient object
   * @param {number} lineWidth - Brush width
   * @param {string} style - Brush style
   * @param {boolean} isSelected - Whether stroke is selected
   * @param {Object} gradientManager - GradientManager instance for gradient support
   */
  static drawStroke(ctx, points, color, lineWidth, style = 'normal', isSelected = false, gradientManager = null) {
    if (!points || points.length === 0) return;

    switch (style) {
      case this.STYLES.GRADIENT:
        this._drawGradientStroke(ctx, points, color, lineWidth, isSelected, gradientManager);
        break;
      case this.STYLES.DOTTED:
        this._drawDottedStroke(ctx, points, color, lineWidth, isSelected);
        break;
      case this.STYLES.SPRAY:
        this._drawSprayStroke(ctx, points, color, lineWidth, isSelected);
        break;
      case this.STYLES.SOFT:
        this._drawSoftStroke(ctx, points, color, lineWidth, isSelected);
        break;
      default:
        this._drawNormalStroke(ctx, points, color, lineWidth, isSelected);
    }
  }

  static _drawNormalStroke(ctx, points, color, lineWidth, isSelected) {
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, lineWidth / 2, 0, 2 * Math.PI);
      ctx.fillStyle = isSelected ? '#ffffff' : (typeof color === 'string' ? color : '#00ffff');
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }

    ctx.strokeStyle = isSelected ? '#ffffff' : color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  static _drawGradientStroke(ctx, points, color, lineWidth, isSelected, gradientManager) {
    if (points.length < 2) {
      this._drawNormalStroke(ctx, points, color, lineWidth, isSelected);
      return;
    }

    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      
      // Create gradient from start to end color
      let gradient;
      
      if (typeof color === 'string') {
        // String color - create a color gradient
        gradient = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
        const progress = i / (points.length - 1);
        
        gradient.addColorStop(0, this._adjustColorBrightness(color, 0.5 + progress * 0.5));
        gradient.addColorStop(1, color);
      } else {
        // Already a gradient object
        gradient = color;
      }
      
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  static _drawDottedStroke(ctx, points, color, lineWidth, isSelected) {
    const dotSpacing = lineWidth * 1.5;
    const strokeColor = isSelected ? '#ffffff' : (typeof color === 'string' ? color : '#00ffff');
    
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const steps = Math.ceil(distance / dotSpacing);
      
      for (let s = 0; s <= steps; s++) {
        const t = steps > 0 ? s / steps : 0;
        const x = p1.x + dx * t;
        const y = p1.y + dy * t;
        
        ctx.beginPath();
        ctx.arc(x, y, lineWidth / 3, 0, 2 * Math.PI);
        ctx.fillStyle = strokeColor;
        ctx.fill();
      }
    }
  }

  static _drawSprayStroke(ctx, points, color, lineWidth, isSelected) {
    const strokeColor = isSelected ? '#ffffff' : (typeof color === 'string' ? color : '#00ffff');
    
    for (const p of points) {
      const particleCount = Math.floor(lineWidth * 0.5);
      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * lineWidth;
        const x = p.x + Math.cos(angle) * distance;
        const y = p.y + Math.sin(angle) * distance;
        
        ctx.beginPath();
        ctx.arc(x, y, 1 + Math.random() * 2, 0, 2 * Math.PI);
        ctx.fillStyle = strokeColor;
        ctx.globalAlpha = 0.6;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  static _drawSoftStroke(ctx, points, color, lineWidth, isSelected) {
    if (points.length < 2) {
      this._drawNormalStroke(ctx, points, color, lineWidth, isSelected);
      return;
    }

    const strokeColor = isSelected ? '#ffffff' : color;
    ctx.globalAlpha = 0.7;
    
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      
      // Draw multiple strokes with decreasing alpha
      for (let offset = lineWidth * 0.3; offset > 0; offset -= 2) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth - offset;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.7 - (offset / (lineWidth * 0.3)) * 0.5;
        ctx.stroke();
      }
    }
    
    ctx.globalAlpha = 1;
  }

  static _adjustColorBrightness(hexColor, factor) {
    const num = parseInt(hexColor.slice(1), 16);
    const r = Math.floor(((num >> 16) & 255) * factor);
    const g = Math.floor(((num >> 8) & 255) * factor);
    const b = Math.floor((num & 255) * factor);
    return `rgb(${r}, ${g}, ${b})`;
  }
}
