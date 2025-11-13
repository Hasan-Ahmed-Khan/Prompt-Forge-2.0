import React, { useState } from 'react';

/**
 * Contextual Help Component
 * Provides tooltips and contextual help for UI elements
 */
function ContextualHelp({ content, position = 'top', children }) {
  const [visible, setVisible] = useState(false);

  if (!content) {
    return children;
  }

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      
      {visible && (
        <div
          className={`absolute z-50 ${getPositionClasses(position)}`}
          style={{ minWidth: '200px', maxWidth: '300px' }}
        >
          <div className="bg-gray-900 text-white text-sm rounded-lg shadow-lg p-3">
            {typeof content === 'string' ? (
              <p>{content}</p>
            ) : (
              <>
                {content.title && (
                  <p className="font-semibold mb-2">{content.title}</p>
                )}
                {content.description && (
                  <p className="mb-2">{content.description}</p>
                )}
                {content.example && (
                  <div className="bg-gray-800 p-2 rounded text-xs mt-2">
                    <p className="text-gray-400 mb-1">Example:</p>
                    <code>{content.example}</code>
                  </div>
                )}
                {content.link && (
                  <a
                    href={content.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 text-xs mt-2 inline-block"
                  >
                    Learn more →
                  </a>
                )}
              </>
            )}
            
            {/* Arrow */}
            <div
              className={`absolute w-2 h-2 bg-gray-900 transform rotate-45 ${getArrowPosition(position)}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Get position classes for tooltip
 */
function getPositionClasses(position) {
  switch (position) {
    case 'top':
      return 'bottom-full left-1/2 transform -translate-x-1/2 mb-2';
    case 'bottom':
      return 'top-full left-1/2 transform -translate-x-1/2 mt-2';
    case 'left':
      return 'right-full top-1/2 transform -translate-y-1/2 mr-2';
    case 'right':
      return 'left-full top-1/2 transform -translate-y-1/2 ml-2';
    default:
      return 'bottom-full left-1/2 transform -translate-x-1/2 mb-2';
  }
}

/**
 * Get arrow position classes
 */
function getArrowPosition(position) {
  switch (position) {
    case 'top':
      return 'top-full left-1/2 transform -translate-x-1/2 -mt-1';
    case 'bottom':
      return 'bottom-full left-1/2 transform -translate-x-1/2 -mb-1';
    case 'left':
      return 'left-full top-1/2 transform -translate-y-1/2 -ml-1';
    case 'right':
      return 'right-full top-1/2 transform -translate-y-1/2 -mr-1';
    default:
      return 'top-full left-1/2 transform -translate-x-1/2 -mt-1';
  }
}

/**
 * Help Icon Component
 * Small icon that shows help when hovered
 */
export function HelpIcon({ content, position = 'top' }) {
  return (
    <ContextualHelp content={content} position={position}>
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs cursor-help hover:bg-gray-400">
        ?
      </span>
    </ContextualHelp>
  );
}

export default ContextualHelp;
