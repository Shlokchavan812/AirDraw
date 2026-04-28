import React, { useEffect, useMemo, useRef, useState } from 'react';

const DWELL_DURATION_MS = 700;

export default function GestureMenu({
  visible,
  cursor,
  settings,
  brushStyles,
  filters,
  onSettingsChange,
  onUndo,
  onRedo,
  onClear,
  onSave,
}) {
  const itemRefs = useRef(new Map());
  const selectionLockedRef = useRef(false);
  const [hoveredKey, setHoveredKey] = useState(null);
  const [dwellProgress, setDwellProgress] = useState(0);

  const styleValues = useMemo(() => Object.values(brushStyles || {}), [brushStyles]);
  const filterValues = useMemo(() => Object.values(filters || {}), [filters]);

  const sections = useMemo(() => {
    const brushPresets = [
      { label: 'Fine', lineWidth: 4, glowIntensity: 8 },
      { label: 'Flow', lineWidth: 8, glowIntensity: 16 },
      { label: 'Bold', lineWidth: 14, glowIntensity: 24 },
      { label: 'Beam', lineWidth: 22, glowIntensity: 32 },
    ];

    const filterOptions = filterValues.filter((value) => (
      ['none', 'blur', 'sketch', 'sepia', 'invert'].includes(value)
    ));

    return [
      {
        title: 'Colors',
        items: ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff7a00', '#ffffff'].map((color) => ({
          key: `color-${color}`,
          label: color.replace('#', '').toUpperCase(),
          swatch: color,
          active: settings.color === color,
          onSelect: () => onSettingsChange({ color }),
        })),
      },
      {
        title: 'Brush',
        items: styleValues.map((style) => ({
          key: `style-${style}`,
          label: style,
          active: settings.brushStyle === style,
          onSelect: () => onSettingsChange({ brushStyle: style }),
        })),
      },
      {
        title: 'Paint',
        items: brushPresets.map((preset) => ({
          key: `preset-${preset.label}`,
          label: preset.label,
          meta: `${preset.lineWidth}px`,
          active: settings.lineWidth === preset.lineWidth && settings.glowIntensity === preset.glowIntensity,
          onSelect: () => onSettingsChange({
            lineWidth: preset.lineWidth,
            glowIntensity: preset.glowIntensity,
          }),
        })),
      },
      {
        title: 'Effects',
        items: filterOptions.map((filter) => ({
          key: `filter-${filter}`,
          label: filter,
          active: settings.filter === filter,
          onSelect: () => onSettingsChange({ filter }),
        })),
      },
      {
        title: 'Actions',
        items: [
          {
            key: 'action-undo',
            label: 'Undo',
            onSelect: onUndo,
          },
          {
            key: 'action-redo',
            label: 'Redo',
            onSelect: onRedo,
          },
          {
            key: 'action-clear',
            label: 'Clear',
            onSelect: onClear,
          },
          {
            key: 'action-save',
            label: 'Save',
            onSelect: onSave,
          },
          {
            key: 'action-grid',
            label: settings.showGrid ? 'Grid On' : 'Grid Off',
            active: settings.showGrid,
            onSelect: () => onSettingsChange({ showGrid: !settings.showGrid }),
          },
        ],
      },
    ];
  }, [
    styleValues,
    filterValues,
    onClear,
    onRedo,
    onSave,
    onSettingsChange,
    onUndo,
    settings.brushStyle,
    settings.color,
    settings.filter,
    settings.glowIntensity,
    settings.lineWidth,
    settings.showGrid,
  ]);

  const itemLookup = useMemo(() => {
    const lookup = new Map();
    sections.forEach((section) => {
      section.items.forEach((item) => lookup.set(item.key, item));
    });
    return lookup;
  }, [sections]);

  useEffect(() => {
    if (!visible || !cursor) {
      setHoveredKey(null);
      setDwellProgress(0);
      selectionLockedRef.current = false;
      return;
    }

    let nextHoveredKey = null;

    itemRefs.current.forEach((element, key) => {
      if (!element || nextHoveredKey) return;
      const rect = element.getBoundingClientRect();
      const withinX = cursor.x >= rect.left && cursor.x <= rect.right;
      const withinY = cursor.y >= rect.top && cursor.y <= rect.bottom;
      if (withinX && withinY) {
        nextHoveredKey = key;
      }
    });

    setHoveredKey((previousKey) => {
      if (previousKey !== nextHoveredKey) {
        selectionLockedRef.current = false;
        setDwellProgress(0);
      }
      return nextHoveredKey;
    });
  }, [cursor, visible, sections]);

  useEffect(() => {
    if (!visible || !hoveredKey) {
      setDwellProgress(0);
      return undefined;
    }

    const hoveredItem = itemLookup.get(hoveredKey);
    if (!hoveredItem) {
      setDwellProgress(0);
      return undefined;
    }

    const start = performance.now();
    let animationFrameId;

    const tick = () => {
      const progress = Math.min((performance.now() - start) / DWELL_DURATION_MS, 1);
      setDwellProgress(progress);

      if (progress >= 1) {
        if (!selectionLockedRef.current) {
          selectionLockedRef.current = true;
          hoveredItem.onSelect?.();
        }
        return;
      }

      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [hoveredKey, itemLookup, visible]);

  if (!visible) {
    return null;
  }

  return (
    <div className="gesture-menu">
      <div className="gesture-menu__header">
        <span className="gesture-menu__title">Gesture Dock</span>
        <span className="gesture-menu__hint">Hold your left-hand cursor over a tile to apply it</span>
      </div>

      <div className="gesture-menu__sections">
        {sections.map((section) => (
          <div key={section.title} className="gesture-menu__section">
            <div className="gesture-menu__section-title">{section.title}</div>
            <div className="gesture-menu__items">
              {section.items.map((item) => {
                const isHovered = hoveredKey === item.key;
                const progress = isHovered ? dwellProgress : 0;

                return (
                  <button
                    key={item.key}
                    ref={(element) => {
                      if (element) {
                        itemRefs.current.set(item.key, element);
                      } else {
                        itemRefs.current.delete(item.key);
                      }
                    }}
                    type="button"
                    className={`gesture-menu__item${item.active ? ' is-active' : ''}${isHovered ? ' is-hovered' : ''}`}
                  >
                    {item.swatch ? (
                      <span
                        className="gesture-menu__swatch"
                        style={{ backgroundColor: item.swatch }}
                      />
                    ) : (
                      <span className="gesture-menu__label">{item.label}</span>
                    )}
                    {item.meta && <span className="gesture-menu__meta">{item.meta}</span>}
                    <span
                      className="gesture-menu__progress"
                      style={{ transform: `scaleX(${progress})` }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
