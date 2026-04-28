/**
 * Enhanced Color Picker UI Component
 * Supports solid colors, gradients, and custom color selection
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, Plus, Trash2, Copy, Download } from 'lucide-react';

export const EnhancedColorPicker = ({
  currentColor,
  currentGradient,
  onColorChange,
  onGradientChange,
  gradientManager,
  solidColors = [],
  mode = 'solid', // 'solid' or 'gradient'
  onModeChange,
}) => {
  const [showCustomColor, setShowCustomColor] = useState(false);
  const [showGradients, setShowGradients] = useState(false);
  const [showCreateGradient, setShowCreateGradient] = useState(false);
  const [customGradientName, setCustomGradientName] = useState('');
  const [gradientColors, setGradientColors] = useState(['#ff00ff', '#00ffff']);
  const colorInputRef = useRef(null);

  const allGradients = gradientManager?.getAllGradients() || [];
  const defaultGradients = allGradients.filter(g => !g.isCustom);
  const customGradients = allGradients.filter(g => g.isCustom);

  const handleColorClick = () => {
    colorInputRef.current?.click();
  };

  const handleColorInputChange = (e) => {
    const color = e.target.value;
    onColorChange(color);
    setShowCustomColor(false);
  };

  const handleAddColorToGradient = () => {
    setGradientColors([...gradientColors, '#ffffff']);
  };

  const handleRemoveColorFromGradient = (index) => {
    if (gradientColors.length > 2) {
      const newColors = gradientColors.filter((_, i) => i !== index);
      setGradientColors(newColors);
    }
  };

  const handleGradientColorChange = (index, color) => {
    const newColors = [...gradientColors];
    newColors[index] = color;
    setGradientColors(newColors);
  };

  const handleCreateGradient = () => {
    if (customGradientName.trim() && gradientColors.length >= 2) {
      const newGradient = gradientManager.createGradient(customGradientName, gradientColors);
      if (newGradient) {
        onGradientChange(newGradient.id);
        setCustomGradientName('');
        setGradientColors(['#ff00ff', '#00ffff']);
        setShowCreateGradient(false);
      }
    }
  };

  const handleDeleteGradient = (gradientId) => {
    gradientManager.deleteGradient(gradientId);
  };

  const handleGradientSelect = (gradientId) => {
    onGradientChange(gradientId);
    setShowGradients(false);
  };

  const previewStyle = mode === 'gradient' && currentGradient
    ? { background: gradientManager?.getGradientPreview(currentGradient) }
    : { backgroundColor: currentColor };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Mode Toggle */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onModeChange('solid')}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '8px',
            backgroundColor: mode === 'solid' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
            color: '#fff',
            border: mode === 'solid' ? '1px solid rgba(255, 255, 255, 0.4)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 500,
          }}
        >
          Solid
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onModeChange('gradient')}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '8px',
            backgroundColor: mode === 'gradient' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
            color: '#fff',
            border: mode === 'gradient' ? '1px solid rgba(255, 255, 255, 0.4)' : '1px solid transparent',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 500,
          }}
        >
          Gradient
        </motion.button>
      </div>

      {/* Color Preview & Input */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleColorClick}
        style={{
          width: '100%',
          height: '50px',
          borderRadius: '12px',
          ...previewStyle,
          cursor: 'pointer',
          border: '2px solid rgba(255, 255, 255, 0.3)',
          boxShadow: mode === 'gradient' && currentGradient 
            ? '0 0 20px rgba(255, 255, 255, 0.2)' 
            : `0 0 15px ${currentColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '12px',
          color: '#fff',
          fontWeight: 500,
        }}
      >
        {mode === 'solid' ? (
          <>
            <input
              ref={colorInputRef}
              type="color"
              value={currentColor}
              onChange={handleColorInputChange}
              style={{ display: 'none' }}
            />
            {currentColor.toUpperCase()}
          </>
        ) : (
          currentGradient ? gradientManager?.getGradient(currentGradient)?.name : 'Select Gradient'
        )}
      </motion.div>

      {/* Solid Color Selection */}
      {mode === 'solid' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Preset Colors */}
          {solidColors.length > 0 && (
            <div>
              <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '8px' }}>
                Preset Colors
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
                {solidColors.map((color) => (
                  <motion.div
                    key={color}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onColorChange(color)}
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      backgroundColor: color,
                      borderRadius: '8px',
                      cursor: 'pointer',
                      border: currentColor === color ? '2px solid #fff' : '1px solid rgba(255, 255, 255, 0.2)',
                      boxShadow: currentColor === color ? `0 0 12px ${color}` : 'none',
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Custom Color Picker */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowCustomColor(!showCustomColor)}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: '#fff',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <Plus size={14} />
            Add Custom Color
          </motion.button>

          {/* RGB/Hex Input Section */}
          <AnimatePresence>
            {showCustomColor && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  padding: '12px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px',
                }}
              >
                <input
                  type="color"
                  value={currentColor}
                  onChange={(e) => onColorChange(e.target.value)}
                  style={{
                    width: '100%',
                    height: '40px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                />
                <input
                  type="text"
                  value={currentColor}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.match(/^#[0-9A-F]{6}$/i)) {
                      onColorChange(val);
                    }
                  }}
                  placeholder="#00ffff"
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    fontSize: '12px',
                    textAlign: 'center',
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Gradient Selection */}
      {mode === 'gradient' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Gradient Presets */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowGradients(!showGradients)}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              color: '#fff',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            {showGradients ? 'Hide Gradients' : `Show Gradients (${defaultGradients.length})`}
          </motion.button>

          <AnimatePresence>
            {showGradients && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                }}
              >
                {/* Default Gradients */}
                {defaultGradients.map((gradient) => (
                  <motion.div
                    key={gradient.id}
                    whileHover={{ scale: 1.02 }}
                    onClick={() => handleGradientSelect(gradient.id)}
                    style={{
                      padding: '10px',
                      borderRadius: '8px',
                      background: gradientManager?.getGradientPreview(gradient.id),
                      border: currentGradient === gradient.id ? '2px solid #fff' : '1px solid rgba(255, 255, 255, 0.2)',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: '#000',
                      fontWeight: 500,
                      textShadow: '0 0 3px rgba(255, 255, 255, 0.8)',
                    }}
                  >
                    {gradient.name}
                  </motion.div>
                ))}

                {/* Custom Gradients */}
                {customGradients.length > 0 && (
                  <>
                    <div style={{
                      fontSize: '11px',
                      color: 'rgba(255, 255, 255, 0.5)',
                      marginTop: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    }}>
                      My Gradients
                    </div>
                    {customGradients.map((gradient) => (
                      <div
                        key={gradient.id}
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          onClick={() => handleGradientSelect(gradient.id)}
                          style={{
                            flex: 1,
                            padding: '8px',
                            borderRadius: '6px',
                            background: gradientManager?.getGradientPreview(gradient.id),
                            border: currentGradient === gradient.id ? '2px solid #fff' : '1px solid rgba(255, 255, 255, 0.2)',
                            cursor: 'pointer',
                            fontSize: '11px',
                            color: '#000',
                            fontWeight: 500,
                            textShadow: '0 0 2px rgba(255, 255, 255, 0.8)',
                          }}
                        >
                          {gradient.name}
                        </motion.div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleDeleteGradient(gradient.id)}
                          style={{
                            padding: '6px',
                            borderRadius: '6px',
                            backgroundColor: 'rgba(255, 0, 0, 0.2)',
                            color: '#ff6b6b',
                            border: '1px solid rgba(255, 0, 0, 0.3)',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={12} />
                        </motion.button>
                      </div>
                    ))}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Create Custom Gradient */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowCreateGradient(!showCreateGradient)}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: 'rgba(0, 255, 200, 0.1)',
              color: '#00ffcc',
              border: '1px solid rgba(0, 255, 200, 0.3)',
              cursor: 'pointer',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <Plus size={14} />
            Create Gradient
          </motion.button>

          {/* Gradient Creator Form */}
          <AnimatePresence>
            {showCreateGradient && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  padding: '12px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '8px',
                  border: '1px solid rgba(0, 255, 200, 0.2)',
                }}
              >
                <input
                  type="text"
                  value={customGradientName}
                  onChange={(e) => setCustomGradientName(e.target.value)}
                  placeholder="Gradient name..."
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    fontSize: '12px',
                  }}
                />

                {/* Color stops editor */}
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '11px',
                  color: 'rgba(255, 255, 255, 0.6)',
                }}>
                  Colors:
                  {gradientColors.map((color, index) => (
                    <div key={index} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => handleGradientColorChange(index, e.target.value)}
                        style={{
                          width: '40px',
                          height: '30px',
                          borderRadius: '6px',
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      />
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => {
                          if (e.target.value.match(/^#[0-9A-F]{6}$/i)) {
                            handleGradientColorChange(index, e.target.value);
                          }
                        }}
                        style={{
                          flex: 1,
                          padding: '6px',
                          borderRadius: '6px',
                          backgroundColor: 'rgba(255, 255, 255, 0.05)',
                          color: '#fff',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          fontSize: '11px',
                        }}
                      />
                      {gradientColors.length > 2 && (
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleRemoveColorFromGradient(index)}
                          style={{
                            padding: '4px',
                            borderRadius: '4px',
                            backgroundColor: 'rgba(255, 0, 0, 0.2)',
                            color: '#ff6b6b',
                            border: '1px solid rgba(255, 0, 0, 0.3)',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={12} />
                        </motion.button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add color button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleAddColorToGradient}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    cursor: 'pointer',
                    fontSize: '11px',
                  }}
                >
                  + Add Color
                </motion.button>

                {/* Preview */}
                <div
                  style={{
                    width: '100%',
                    height: '30px',
                    borderRadius: '6px',
                    background: `linear-gradient(90deg, ${gradientColors.join(', ')})`,
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                  }}
                />

                {/* Create button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCreateGradient}
                  disabled={!customGradientName.trim() || gradientColors.length < 2}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: customGradientName.trim() && gradientColors.length >= 2
                      ? 'rgba(0, 255, 200, 0.3)'
                      : 'rgba(255, 255, 255, 0.05)',
                    color: customGradientName.trim() && gradientColors.length >= 2
                      ? '#00ffcc'
                      : 'rgba(255, 255, 255, 0.3)',
                    border: '1px solid rgba(0, 255, 200, 0.2)',
                    cursor: customGradientName.trim() && gradientColors.length >= 2
                      ? 'pointer'
                      : 'not-allowed',
                    fontSize: '12px',
                    fontWeight: 500,
                  }}
                >
                  Create Gradient
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default EnhancedColorPicker;
