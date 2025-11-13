import React, { useState, useEffect, useMemo } from 'react';

/**
 * Node Palette Panel
 * Searchable, categorized node library browser
 */
function NodePalettePanel({ onAddNode, onClose }) {
  const [nodeLibrary, setNodeLibrary] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(new Set(['sampling', 'loaders', 'conditioning']));

  // Load node library
  useEffect(() => {
    loadNodeLibrary();
  }, []);

  const loadNodeLibrary = async () => {
    try {
      if (window.electron?.invoke) {
        const definitions = await window.electron.invoke('get-node-definitions');
        console.log('Received node definitions:', Object.keys(definitions).length, 'nodes');
        
        if (!definitions || Object.keys(definitions).length === 0) {
          console.warn('No node definitions received from backend');
          return;
        }
        
        const libraryNodes = Object.entries(definitions).map(([name, def]) => ({
          id: name,
          name: def.display_name || name,
          category: def.category || 'utility',
          description: def.description || '',
          inputs: def.input_types || {},
          outputs: def.output || [],
          outputNames: def.output_names || [],
        }));
        
        console.log('Processed', libraryNodes.length, 'nodes for display');
        setNodeLibrary(libraryNodes);
      } else {
        console.error('Electron IPC not available');
      }
    } catch (error) {
      console.error('Failed to load node library:', error);
    }
  };

  // Filter and group nodes
  const { filteredNodes, nodesByCategory } = useMemo(() => {
    const filtered = nodeLibrary.filter(node =>
      node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const grouped = filtered.reduce((acc, node) => {
      const category = node.category || 'other';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(node);
      return acc;
    }, {});

    return { filteredNodes: filtered, nodesByCategory: grouped };
  }, [nodeLibrary, searchQuery]);

  // Toggle category expansion
  const toggleCategory = (category) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  // Category icons
  const getCategoryIcon = (category) => {
    const icons = {
      sampling: '🎲',
      loaders: '📦',
      conditioning: '🎨',
      latent: '🌊',
      image: '🖼️',
      mask: '🎭',
      model: '🧠',
      utility: '🔧',
      advanced: '⚡',
    };
    return icons[category] || '📌';
  };

  return (
    <div className="workflow-panel" style={{ width: '280px' }}>
      <div className="workflow-panel-header">
        <div className="workflow-panel-title">Node Library</div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--wf-text-secondary)',
            cursor: 'pointer',
            fontSize: '18px',
          }}
        >
          ✕
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: '12px', borderBottom: '1px solid var(--wf-node-border)' }}>
        <input
          type="text"
          className="workflow-node-property-input"
          placeholder="Search nodes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          autoFocus
        />
      </div>

      {/* Node Categories */}
      <div className="workflow-panel-content">
        {Object.entries(nodesByCategory).sort(([a], [b]) => a.localeCompare(b)).map(([category, categoryNodes]) => (
          <div key={category} style={{ marginBottom: '8px' }}>
            {/* Category Header */}
            <div
              onClick={() => toggleCategory(category)}
              style={{
                padding: '8px',
                background: 'var(--wf-bg-tertiary)',
                borderRadius: '4px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '4px',
                userSelect: 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{getCategoryIcon(category)}</span>
                <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                  {category}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--wf-text-disabled)' }}>
                  ({categoryNodes.length})
                </span>
              </div>
              <span style={{ fontSize: '12px' }}>
                {expandedCategories.has(category) ? '▼' : '▶'}
              </span>
            </div>

            {/* Category Nodes */}
            {expandedCategories.has(category) && (
              <div style={{ paddingLeft: '8px' }}>
                {categoryNodes.map(node => (
                  <div
                    key={node.id}
                    onClick={() => onAddNode(node)}
                    style={{
                      padding: '8px',
                      background: 'var(--wf-node-bg)',
                      border: '1px solid var(--wf-node-border)',
                      borderRadius: '4px',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      transition: 'all var(--wf-transition-fast)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--wf-bg-hover)';
                      e.currentTarget.style.borderColor = 'var(--wf-accent)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'var(--wf-node-bg)';
                      e.currentTarget.style.borderColor = 'var(--wf-node-border)';
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: '13px', marginBottom: '2px' }}>
                      {node.name}
                    </div>
                    {node.description && (
                      <div style={{ fontSize: '11px', color: 'var(--wf-text-disabled)', lineHeight: '1.3' }}>
                        {node.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {filteredNodes.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--wf-text-disabled)' }}>
            No nodes found
          </div>
        )}
      </div>
    </div>
  );
}

export default NodePalettePanel;
