import React, { useEffect, useState, useCallback } from 'react';

/**
 * Accessibility Helper Component
 * Provides screen reader support and keyboard navigation for workflow editor
 */
function AccessibilityHelper({ nodes, edges, selectedNode, onNodeSelect, onNodeAction }) {
  const [announcements, setAnnouncements] = useState([]);
  const [focusedNodeIndex, setFocusedNodeIndex] = useState(-1);

  // Announce changes to screen readers
  const announce = useCallback((message, priority = 'polite') => {
    setAnnouncements(prev => [...prev, { message, priority, id: Date.now() }]);
    
    // Clear announcement after it's been read
    setTimeout(() => {
      setAnnouncements(prev => prev.slice(1));
    }, 3000);
  }, []);

  // Announce node selection
  useEffect(() => {
    if (selectedNode) {
      const nodeType = selectedNode.data?.label || 'Node';
      const connections = edges.filter(
        e => e.source === selectedNode.id || e.target === selectedNode.id
      ).length;
      
      announce(
        `Selected ${nodeType}. ${connections} connection${connections !== 1 ? 's' : ''}.`,
        'assertive'
      );
    }
  }, [selectedNode, edges, announce]);

  // Keyboard navigation through nodes
  const handleNodeNavigation = useCallback((direction) => {
    if (nodes.length === 0) return;

    let newIndex = focusedNodeIndex;

    switch (direction) {
      case 'next':
        newIndex = (focusedNodeIndex + 1) % nodes.length;
        break;
      case 'previous':
        newIndex = focusedNodeIndex <= 0 ? nodes.length - 1 : focusedNodeIndex - 1;
        break;
      case 'first':
        newIndex = 0;
        break;
      case 'last':
        newIndex = nodes.length - 1;
        break;
      default:
        return;
    }

    setFocusedNodeIndex(newIndex);
    const node = nodes[newIndex];
    if (node && onNodeSelect) {
      onNodeSelect(node);
      announce(`Focused on ${node.data?.label || 'Node'} (${newIndex + 1} of ${nodes.length})`);
    }
  }, [nodes, focusedNodeIndex, onNodeSelect, announce]);

  // Handle keyboard shortcuts for accessibility
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Skip if typing in input
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
        return;
      }

      switch (event.key) {
        case 'Tab':
          if (!event.shiftKey) {
            event.preventDefault();
            handleNodeNavigation('next');
          } else {
            event.preventDefault();
            handleNodeNavigation('previous');
          }
          break;

        case 'Home':
          if (event.ctrlKey) {
            event.preventDefault();
            handleNodeNavigation('first');
          }
          break;

        case 'End':
          if (event.ctrlKey) {
            event.preventDefault();
            handleNodeNavigation('last');
          }
          break;

        case 'Enter':
          if (selectedNode && onNodeAction) {
            event.preventDefault();
            onNodeAction('edit', selectedNode);
            announce(`Editing ${selectedNode.data?.label || 'Node'}`);
          }
          break;

        case ' ':
          if (selectedNode && onNodeAction) {
            event.preventDefault();
            onNodeAction('toggle', selectedNode);
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNode, handleNodeNavigation, onNodeAction, announce]);

  // Provide context information
  const getWorkflowContext = useCallback(() => {
    return {
      totalNodes: nodes.length,
      totalConnections: edges.length,
      selectedNode: selectedNode?.data?.label || 'None',
      focusedNode: focusedNodeIndex >= 0 ? nodes[focusedNodeIndex]?.data?.label : 'None',
    };
  }, [nodes, edges, selectedNode, focusedNodeIndex]);

  return (
    <>
      {/* Live region for screen reader announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcements
          .filter(a => a.priority === 'polite')
          .map(a => (
            <div key={a.id}>{a.message}</div>
          ))}
      </div>

      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {announcements
          .filter(a => a.priority === 'assertive')
          .map(a => (
            <div key={a.id}>{a.message}</div>
          ))}
      </div>

      {/* Workflow context for screen readers */}
      <div className="sr-only" role="region" aria-label="Workflow Information">
        <h2>Workflow Editor</h2>
        <p>
          Total nodes: {nodes.length}. Total connections: {edges.length}.
          {selectedNode && ` Selected: ${selectedNode.data?.label || 'Node'}.`}
        </p>
        <p>
          Use Tab to navigate between nodes. Press Enter to edit a node.
          Press Space to toggle node selection. Use Ctrl+Z to undo, Ctrl+Y to redo.
        </p>
      </div>

      {/* Keyboard shortcuts help */}
      <div className="sr-only" role="region" aria-label="Keyboard Shortcuts">
        <h3>Available Keyboard Shortcuts</h3>
        <ul>
          <li>Tab / Shift+Tab: Navigate between nodes</li>
          <li>Enter: Edit selected node</li>
          <li>Space: Toggle node selection</li>
          <li>Delete: Delete selected nodes</li>
          <li>Ctrl+C: Copy selected nodes</li>
          <li>Ctrl+V: Paste nodes</li>
          <li>Ctrl+Z: Undo</li>
          <li>Ctrl+Y: Redo</li>
          <li>Ctrl+A: Select all nodes</li>
          <li>Escape: Deselect all</li>
          <li>Ctrl+F: Search nodes</li>
          <li>Ctrl+S: Save workflow</li>
          <li>Ctrl+Enter: Execute workflow</li>
        </ul>
      </div>
    </>
  );
}

export default AccessibilityHelper;

/**
 * Hook for accessibility features
 */
export function useAccessibility() {
  const [announcer, setAnnouncer] = useState(null);

  useEffect(() => {
    // Create announcer element if it doesn't exist
    let announcerEl = document.getElementById('workflow-announcer');
    if (!announcerEl) {
      announcerEl = document.createElement('div');
      announcerEl.id = 'workflow-announcer';
      announcerEl.setAttribute('role', 'status');
      announcerEl.setAttribute('aria-live', 'polite');
      announcerEl.setAttribute('aria-atomic', 'true');
      announcerEl.className = 'sr-only';
      document.body.appendChild(announcerEl);
    }
    setAnnouncer(announcerEl);

    return () => {
      if (announcerEl && announcerEl.parentNode) {
        announcerEl.parentNode.removeChild(announcerEl);
      }
    };
  }, []);

  const announce = useCallback((message) => {
    if (announcer) {
      announcer.textContent = message;
      setTimeout(() => {
        announcer.textContent = '';
      }, 1000);
    }
  }, [announcer]);

  return { announce };
}

/**
 * Utility to add ARIA labels to workflow elements
 */
export function addAriaLabels(element, labels) {
  if (!element) return;

  Object.entries(labels).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      element.setAttribute(`aria-${key}`, value);
    }
  });
}

/**
 * Focus management utility
 */
export class FocusManager {
  constructor() {
    this.focusStack = [];
  }

  push(element) {
    if (document.activeElement) {
      this.focusStack.push(document.activeElement);
    }
    if (element && element.focus) {
      element.focus();
    }
  }

  pop() {
    const element = this.focusStack.pop();
    if (element && element.focus) {
      element.focus();
    }
  }

  clear() {
    this.focusStack = [];
  }
}
