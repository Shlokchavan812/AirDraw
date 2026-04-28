/**
 * Layer Manager - Support for drawing layers
 */

export class LayerManager {
  constructor() {
    this.layers = [];
    this.activeLayerId = null;
    this._nextId = 1;
  }

  /**
   * Create a new layer
   */
  createLayer(name = null) {
    const layer = {
      id: this._nextId++,
      name: name || `Layer ${this.layers.length + 1}`,
      strokes: [],
      visible: true,
      opacity: 1.0,
      blendMode: 'normal',
    };
    
    this.layers.push(layer);
    if (!this.activeLayerId) {
      this.activeLayerId = layer.id;
    }
    
    return layer;
  }

  /**
   * Get active layer
   */
  getActiveLayer() {
    return this.layers.find(l => l.id === this.activeLayerId);
  }

  /**
   * Set active layer
   */
  setActiveLayer(id) {
    if (this.layers.find(l => l.id === id)) {
      this.activeLayerId = id;
      return true;
    }
    return false;
  }

  /**
   * Delete a layer
   */
  deleteLayer(id) {
    if (this.layers.length === 1) return false; // Keep at least one layer

    this.layers = this.layers.filter(l => l.id !== id);
    
    if (this.activeLayerId === id) {
      this.activeLayerId = this.layers[0].id;
    }
    
    return true;
  }

  /**
   * Add stroke to active layer
   */
  addStrokeToActive(stroke) {
    const layer = this.getActiveLayer();
    if (layer) {
      layer.strokes.push(stroke);
    }
  }

  /**
   * Get all visible strokes across all layers
   */
  getAllVisibleStrokes() {
    const allStrokes = [];
    for (const layer of this.layers) {
      if (layer.visible) {
        allStrokes.push(...layer.strokes);
      }
    }
    return allStrokes;
  }

  /**
   * Toggle layer visibility
   */
  toggleLayerVisibility(id) {
    const layer = this.layers.find(l => l.id === id);
    if (layer) {
      layer.visible = !layer.visible;
    }
  }

  /**
   * Rename layer
   */
  renameLayer(id, newName) {
    const layer = this.layers.find(l => l.id === id);
    if (layer) {
      layer.name = newName;
    }
  }

  /**
   * Merge layer down
   */
  mergeLayerDown(id) {
    const index = this.layers.findIndex(l => l.id === id);
    if (index <= 0 || index >= this.layers.length) return false;

    const currentLayer = this.layers[index];
    const belowLayer = this.layers[index - 1];

    belowLayer.strokes.push(...currentLayer.strokes);
    this.deleteLayer(id);
    
    return true;
  }

  /**
   * Get all layers
   */
  getLayers() {
    return [...this.layers];
  }

  /**
   * Clear all layers
   */
  clear() {
    this.layers = [];
    this.activeLayerId = null;
    this._nextId = 1;
  }
}
