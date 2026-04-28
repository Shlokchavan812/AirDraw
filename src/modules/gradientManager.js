/**
 * Gradient Color Manager - Create and manage color gradients
 */

export class GradientManager {
  constructor() {
    this.gradients = this.initializeDefaultGradients();
    this.customGradients = [];
    this.maxCustomGradients = 20;
  }

  /**
   * Initialize default gradient presets
   */
  initializeDefaultGradients() {
    return [
      {
        id: 'gradient_1',
        name: 'Neon Pink to Cyan',
        colors: ['#ff00ff', '#00ffff'],
        type: 'linear',
      },
      {
        id: 'gradient_2',
        name: 'Sunset',
        colors: ['#ff0000', '#ffff00', '#00ff00'],
        type: 'linear',
      },
      {
        id: 'gradient_3',
        name: 'Ocean',
        colors: ['#0000ff', '#00ffff', '#00ff00'],
        type: 'linear',
      },
      {
        id: 'gradient_4',
        name: 'Fire',
        colors: ['#ff0000', '#ff7700', '#ffff00'],
        type: 'linear',
      },
      {
        id: 'gradient_5',
        name: 'Purple Dream',
        colors: ['#ff00ff', '#8000ff', '#0000ff'],
        type: 'linear',
      },
      {
        id: 'gradient_6',
        name: 'Rainbow',
        colors: ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff'],
        type: 'linear',
      },
      {
        id: 'gradient_7',
        name: 'Mint Fresh',
        colors: ['#00ff88', '#00ffff', '#88ffff'],
        type: 'linear',
      },
      {
        id: 'gradient_8',
        name: 'Dark Matter',
        colors: ['#000000', '#ff00ff', '#000000'],
        type: 'linear',
      },
    ];
  }

  /**
   * Get all available gradients (default + custom)
   */
  getAllGradients() {
    return [...this.gradients, ...this.customGradients];
  }

  /**
   * Get gradient by ID
   */
  getGradient(id) {
    return this.getAllGradients().find(g => g.id === id);
  }

  /**
   * Create a custom gradient
   */
  createGradient(name, colors) {
    if (!name || !colors || colors.length < 2) {
      return null;
    }

    const gradient = {
      id: `custom_${Date.now()}`,
      name,
      colors,
      type: 'linear',
      isCustom: true,
    };

    if (this.customGradients.length < this.maxCustomGradients) {
      this.customGradients.push(gradient);
      this.saveToStorage();
      return gradient;
    }

    return null; // Max custom gradients reached
  }

  /**
   * Delete a custom gradient
   */
  deleteGradient(id) {
    if (id.startsWith('custom_')) {
      this.customGradients = this.customGradients.filter(g => g.id !== id);
      this.saveToStorage();
      return true;
    }
    return false; // Can't delete default gradients
  }

  /**
   * Rename a custom gradient
   */
  renameGradient(id, newName) {
    if (id.startsWith('custom_')) {
      const gradient = this.customGradients.find(g => g.id === id);
      if (gradient) {
        gradient.name = newName;
        this.saveToStorage();
        return true;
      }
    }
    return false;
  }

  /**
   * Save custom gradients to localStorage
   */
  saveToStorage() {
    try {
      localStorage.setItem('airdrawer_custom_gradients', JSON.stringify(this.customGradients));
    } catch (e) {
      console.warn('Failed to save gradients to storage:', e);
    }
  }

  /**
   * Load custom gradients from localStorage
   */
  loadFromStorage() {
    try {
      const saved = localStorage.getItem('airdrawer_custom_gradients');
      if (saved) {
        this.customGradients = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load gradients from storage:', e);
    }
  }

  /**
   * Get gradient as canvas CanvasGradient (linear)
   */
  getCanvasGradient(ctx, gradientId, startX, startY, endX, endY) {
    const gradient = this.getGradient(gradientId);
    if (!gradient) return null;

    const canvasGradient = ctx.createLinearGradient(startX, startY, endX, endY);
    
    gradient.colors.forEach((color, index) => {
      const position = index / (gradient.colors.length - 1);
      canvasGradient.addColorStop(position, color);
    });

    return canvasGradient;
  }

  /**
   * Get radial gradient for circular drawing
   */
  getRadialGradient(ctx, gradientId, x, y, radius) {
    const gradient = this.getGradient(gradientId);
    if (!gradient) return null;

    const canvasGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    
    gradient.colors.forEach((color, index) => {
      const position = index / (gradient.colors.length - 1);
      canvasGradient.addColorStop(position, color);
    });

    return canvasGradient;
  }

  /**
   * Preview gradient as SVG for UI display
   */
  getGradientPreview(gradientId) {
    const gradient = this.getGradient(gradientId);
    if (!gradient) return 'white';

    // Create CSS linear gradient for UI preview
    const colorStops = gradient.colors
      .map((color, index) => {
        const percent = (index / (gradient.colors.length - 1)) * 100;
        return `${color} ${percent}%`;
      })
      .join(', ');

    return `linear-gradient(90deg, ${colorStops})`;
  }

  /**
   * Get average color of gradient (useful for UI)
   */
  getAverageColor(gradientId) {
    const gradient = this.getGradient(gradientId);
    if (!gradient || gradient.colors.length === 0) return '#ffffff';

    // Use middle color as representative
    const middleIndex = Math.floor(gradient.colors.length / 2);
    return gradient.colors[middleIndex];
  }

  /**
   * Export gradient as JSON
   */
  exportGradient(id) {
    const gradient = this.getGradient(id);
    if (!gradient) return null;
    return JSON.stringify(gradient, null, 2);
  }

  /**
   * Import gradient from JSON
   */
  importGradient(jsonString) {
    try {
      const gradient = JSON.parse(jsonString);
      if (gradient.name && gradient.colors && Array.isArray(gradient.colors)) {
        return this.createGradient(gradient.name, gradient.colors);
      }
    } catch (e) {
      console.error('Failed to import gradient:', e);
    }
    return null;
  }
}
