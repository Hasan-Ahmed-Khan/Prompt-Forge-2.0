import React, { useEffect, useRef } from 'react';

/**
 * Context Menu Component
 * Right-click menu for nodes and canvas
 * 
 * @param {Object} position - Menu position {x, y}
 * @param {Array} items - Menu items array
 * @param {Function} onClose - Close callback
 * @param {Function} onSelect - Select callback (optional)
 */
function ContextMenu({ position, items = [], onClose, onSelect }) {
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose();
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  if (!position) return null;

  const handleItemClick = (item) => {
    if (item.submenu) return; // Don't close for submenu items
    
    // Call onSelect if it's a function
    if (typeof onSelect === 'function') {
      onSelect(item);
    }
    
    // Call item's action if it exists (legacy support)
    if (typeof item.action === 'function') {
      item.action(item);
    }
    
    // Call item's onClick if it exists
    if (typeof item.onClick === 'function') {
      item.onClick(item);
    }
    
    onClose();
  };

  const renderMenuItem = (item, index) => {
    if (item.type === 'separator') {
      return <div key={index} className="context-menu-separator" />;
    }

    return (
      <div
        key={index}
        className={`context-menu-item ${item.disabled ? 'disabled' : ''} ${item.submenu ? 'has-submenu' : ''}`}
        onClick={() => !item.disabled && handleItemClick(item)}
      >
        {item.icon && <span className="menu-item-icon">{item.icon}</span>}
        <span className="menu-item-label">{item.label}</span>
        {item.shortcut && <span className="menu-item-shortcut">{item.shortcut}</span>}
        {item.submenu && <span className="menu-item-arrow">▶</span>}
      </div>
    );
  };

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      {items.map((item, index) => renderMenuItem(item, index))}
    </div>
  );
}

export default ContextMenu;
