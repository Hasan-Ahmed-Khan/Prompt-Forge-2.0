/**
 * Tooltip Component
 * Displays contextual tooltips on hover
 */

import React, { useState, useRef, useEffect } from 'react';
import helpService from '../services/helpService';

const Tooltip = ({ elementId, children, content, placement = 'top', delay = 500 }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const timeoutRef = useRef(null);
  const containerRef = useRef(null);
  const tooltipRef = useRef(null);
  
  // Get tooltip content from help service if not provided
  const tooltipContent = content || (elementId ? helpService.getTooltip(elementId) : null);
  
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  
  const handleMouseEnter = () => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
      updatePosition();
    }, delay);
  };
  
  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(false);
  };
  
  const updatePosition = () => {
    if (!containerRef.current || !tooltipRef.current) return;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const padding = 8;
    
    let top, left;
    
    switch (placement) {
      case 'top':
        top = containerRect.top - tooltipRect.height - padding;
        left = containerRect.left + (containerRect.width - tooltipRect.width) / 2;
        break;
      
      case 'bottom':
        top = containerRect.bottom + padding;
        left = containerRect.left + (containerRect.width - tooltipRect.width) / 2;
        break;
      
      case 'left':
        top = containerRect.top + (containerRect.height - tooltipRect.height) / 2;
        left = containerRect.left - tooltipRect.width - padding;
        break;
      
      case 'right':
        top = containerRect.top + (containerRect.height - tooltipRect.height) / 2;
        left = containerRect.right + padding;
        break;
      
      default:
        top = containerRect.top - tooltipRect.height - padding;
        left = containerRect.left + (containerRect.width - tooltipRect.width) / 2;
    }
    
    // Keep tooltip within viewport
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    if (left < padding) {
      left = padding;
    } else if (left + tooltipRect.width > viewportWidth - padding) {
      left = viewportWidth - tooltipRect.width - padding;
    }
    
    if (top < padding) {
      top = padding;
    } else if (top + tooltipRect.height > viewportHeight - padding) {
      top = viewportHeight - tooltipRect.height - padding;
    }
    
    setPosition({ top, left });
  };
  
  if (!tooltipContent) {
    return <>{children}</>;
  }
  
  return (
    <>
      <div
        ref={containerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="inline-block"
      >
        {children}
      </div>
      
      {isVisible && (
        <div
          ref={tooltipRef}
          className="fixed z-50 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg shadow-lg text-sm text-white max-w-xs pointer-events-none"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`
          }}
        >
          {tooltipContent}
          
          {/* Arrow */}
          <div
            className={`absolute w-2 h-2 bg-gray-900 border-gray-700 transform rotate-45 ${
              placement === 'top' ? 'bottom-[-5px] left-1/2 -translate-x-1/2 border-b border-r' :
              placement === 'bottom' ? 'top-[-5px] left-1/2 -translate-x-1/2 border-t border-l' :
              placement === 'left' ? 'right-[-5px] top-1/2 -translate-y-1/2 border-t border-r' :
              'left-[-5px] top-1/2 -translate-y-1/2 border-b border-l'
            }`}
          />
        </div>
      )}
    </>
  );
};

export default Tooltip;
