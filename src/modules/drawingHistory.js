/**
 * Drawing History - Save and load drawings to localStorage
 */

export class DrawingHistory {
  constructor() {
    this.storageKey = 'airdrawer_drawings';
    this.maxSaves = 10;
  }

  /**
   * Save a drawing to localStorage
   */
  saveDrawing(strokes, name = null) {
    const timestamp = Date.now();
    const drawingName = name || `Drawing_${new Date(timestamp).toLocaleDateString()}`;

    const drawing = {
      id: timestamp,
      name: drawingName,
      timestamp,
      strokes: JSON.parse(JSON.stringify(strokes)), // Deep copy
    };

    const drawings = this.getAllDrawings();
    drawings.unshift(drawing);

    // Keep only the most recent saves
    if (drawings.length > this.maxSaves) {
      drawings.pop();
    }

    localStorage.setItem(this.storageKey, JSON.stringify(drawings));
    return drawing;
  }

  /**
   * Get all saved drawings
   */
  getAllDrawings() {
    const data = localStorage.getItem(this.storageKey);
    return data ? JSON.parse(data) : [];
  }

  /**
   * Load a drawing by ID
   */
  loadDrawing(id) {
    const drawings = this.getAllDrawings();
    return drawings.find(d => d.id === id);
  }

  /**
   * Delete a drawing by ID
   */
  deleteDrawing(id) {
    let drawings = this.getAllDrawings();
    drawings = drawings.filter(d => d.id !== id);
    localStorage.setItem(this.storageKey, JSON.stringify(drawings));
  }

  /**
   * Clear all drawings
   */
  clearAllDrawings() {
    localStorage.removeItem(this.storageKey);
  }

  /**
   * Export drawing as JSON
   */
  exportDrawing(id) {
    const drawing = this.loadDrawing(id);
    if (!drawing) return null;

    const json = JSON.stringify(drawing, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    return URL.createObjectURL(blob);
  }

  /**
   * Import drawing from JSON file
   */
  async importDrawing(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const drawing = JSON.parse(e.target.result);
          if (!drawing.strokes || !drawing.name) {
            throw new Error('Invalid drawing format');
          }
          // Update timestamp
          drawing.id = Date.now();
          drawing.timestamp = Date.now();
          
          const drawings = this.getAllDrawings();
          drawings.unshift(drawing);
          
          if (drawings.length > this.maxSaves) {
            drawings.pop();
          }
          
          localStorage.setItem(this.storageKey, JSON.stringify(drawings));
          resolve(drawing);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }
}
