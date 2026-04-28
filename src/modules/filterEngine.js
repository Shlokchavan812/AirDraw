/**
 * Filter Engine - Apply visual filters to the canvas
 */

export class FilterEngine {
  static FILTERS = {
    NONE: 'none',
    BLUR: 'blur',
    SKETCH: 'sketch',
    INVERT: 'invert',
    SEPIA: 'sepia',
    BRIGHTNESS: 'brightness',
  };

  /**
   * Apply a filter to canvas image data
   */
  static applyFilter(ctx, canvas, filterType, intensity = 1.0) {
    if (filterType === this.FILTERS.NONE) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    switch (filterType) {
      case this.FILTERS.BLUR:
        this._applyBlur(ctx, canvas, imageData, intensity);
        break;
      case this.FILTERS.SKETCH:
        this._applySketch(ctx, canvas, imageData, intensity);
        break;
      case this.FILTERS.INVERT:
        this._applyInvert(data);
        break;
      case this.FILTERS.SEPIA:
        this._applySepia(data, intensity);
        break;
      case this.FILTERS.BRIGHTNESS:
        this._applyBrightness(data, intensity);
        break;
    }

    if (filterType !== this.FILTERS.BLUR && filterType !== this.FILTERS.SKETCH) {
      ctx.putImageData(imageData, 0, 0);
    }
  }

  static _applyBlur(ctx, canvas, imageData, intensity) {
    const radius = Math.floor(intensity * 5);
    if (radius <= 0) return;

    const canvas2 = document.createElement('canvas');
    canvas2.width = canvas.width;
    canvas2.height = canvas.height;
    const ctx2 = canvas2.getContext('2d');

    // Create blurred version
    ctx2.filter = `blur(${radius}px)`;
    ctx2.drawImage(canvas, 0, 0);

    // Blend with original
    ctx.globalAlpha = 0.5;
    ctx.drawImage(canvas2, 0, 0);
    ctx.globalAlpha = 1;
  }

  static _applySketch(ctx, canvas, imageData, intensity) {
    const width = canvas.width;
    const height = canvas.height;
    const data = imageData.data;
    const outputData = new Uint8ClampedArray(data);

    // Sobel edge detection
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;

        // Get grayscale values
        const getGray = (xx, yy) => {
          const i = (yy * width + xx) * 4;
          return (data[i] + data[i + 1] + data[i + 2]) / 3;
        };

        // Sobel X
        const gx =
          -1 * getGray(x - 1, y - 1) +
          1 * getGray(x + 1, y - 1) +
          -2 * getGray(x - 1, y) +
          2 * getGray(x + 1, y) +
          -1 * getGray(x - 1, y + 1) +
          1 * getGray(x + 1, y + 1);

        // Sobel Y
        const gy =
          -1 * getGray(x - 1, y - 1) +
          -2 * getGray(x, y - 1) +
          -1 * getGray(x + 1, y - 1) +
          1 * getGray(x - 1, y + 1) +
          2 * getGray(x, y + 1) +
          1 * getGray(x + 1, y + 1);

        const magnitude = Math.sqrt(gx * gx + gy * gy);
        const value = Math.max(0, 255 - magnitude * intensity);

        outputData[idx] = value;
        outputData[idx + 1] = value;
        outputData[idx + 2] = value;
        outputData[idx + 3] = 255;
      }
    }

    ctx.putImageData(new ImageData(outputData, width, height), 0, 0);
  }

  static _applyInvert(data) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 255 - data[i];
      data[i + 1] = 255 - data[i + 1];
      data[i + 2] = 255 - data[i + 2];
    }
  }

  static _applySepia(data, intensity) {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const newR = r * 0.393 + g * 0.769 + b * 0.189;
      const newG = r * 0.349 + g * 0.686 + b * 0.168;
      const newB = r * 0.272 + g * 0.534 + b * 0.131;

      data[i] = Math.min(255, newR * intensity + r * (1 - intensity));
      data[i + 1] = Math.min(255, newG * intensity + g * (1 - intensity));
      data[i + 2] = Math.min(255, newB * intensity + b * (1 - intensity));
    }
  }

  static _applyBrightness(data, intensity) {
    const factor = intensity;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.min(255, data[i] * factor);
      data[i + 1] = Math.min(255, data[i + 1] * factor);
      data[i + 2] = Math.min(255, data[i + 2] * factor);
    }
  }
}
