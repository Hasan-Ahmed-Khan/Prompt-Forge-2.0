/**
 * Clipboard Manager for Workflow Editor
 * Handles copy/paste operations for nodes and node groups
 */

export class ClipboardManager {
  constructor() {
    this.clipboard = null;
    this.clipboardType = null; // 'nodes', 'edges', 'workflow'
  }

  /**
   * Copy nodes and their connections to clipboard
   * @param {Array} nodes - Nodes to copy
   * @param {Array} edges - All edges in the workflow
   */
  copyNodes(nodes, edges) {
    if (!nodes || nodes.length === 0) return false;

    const nodeIds = new Set(nodes.map(n => n.id));
    
    // Get edges that connect copied nodes
    const relevantEdges = edges.filter(
      edge => nodeIds.has(edge.source) && nodeIds.has(edge.target)
    );

    this.clipboard = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(relevantEdges)),
    };
    this.clipboardType = 'nodes';

    return true;
  }

  /**
   * Cut nodes (copy and mark for deletion)
   * @param {Array} nodes - Nodes to cut
   * @param {Array} edges - All edges in the workflow
   */
  cutNodes(nodes, edges) {
    const success = this.copyNodes(nodes, edges);
    if (success) {
      this.clipboard.cut = true;
    }
    return success;
  }

  /**
   * Paste nodes from clipboard
   * @param {Object} offset - Position offset for pasted nodes
   * @returns {Object} { nodes, edges } - Pasted nodes and edges with new IDs
   */
  pasteNodes(offset = { x: 50, y: 50 }) {
    if (!this.clipboard || this.clipboardType !== 'nodes') return null;

    const idMap = new Map();
    const wasCut = this.clipboard.cut === true;
    
    // Create new nodes with new IDs and offset positions
    const newNodes = this.clipboard.nodes.map(node => {
      const newId = `${node.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      idMap.set(node.id, newId);

      return {
        ...node,
        id: newId,
        position: {
          x: node.position.x + offset.x,
          y: node.position.y + offset.y,
        },
        selected: true, // Select pasted nodes
      };
    });

    // Create new edges with updated node IDs
    const newEdges = this.clipboard.edges.map(edge => ({
      ...edge,
      id: `${edge.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      source: idMap.get(edge.source),
      target: idMap.get(edge.target),
    }));

    // Clear clipboard after paste if it was a cut operation
    if (wasCut) {
      this.clear();
    }

    return { nodes: newNodes, edges: newEdges };
  }

  /**
   * Check if clipboard has content
   * @returns {boolean}
   */
  hasContent() {
    return this.clipboard !== null;
  }

  /**
   * Check if clipboard contains cut content
   * @returns {boolean}
   */
  isCut() {
    return this.clipboard?.cut === true;
  }

  /**
   * Clear clipboard
   */
  clear() {
    this.clipboard = null;
    this.clipboardType = null;
  }

  /**
   * Get clipboard content info
   * @returns {Object}
   */
  getInfo() {
    if (!this.clipboard) return null;

    return {
      type: this.clipboardType,
      nodeCount: this.clipboard.nodes?.length || 0,
      edgeCount: this.clipboard.edges?.length || 0,
      isCut: this.isCut(),
    };
  }

  /**
   * Duplicate nodes (copy and paste in one operation)
   * @param {Array} nodes - Nodes to duplicate
   * @param {Array} edges - All edges in the workflow
   * @param {Object} offset - Position offset
   * @returns {Object} { nodes, edges } - Duplicated nodes and edges
   */
  duplicateNodes(nodes, edges, offset = { x: 50, y: 50 }) {
    this.copyNodes(nodes, edges);
    return this.pasteNodes(offset);
  }
}

/**
 * React hook for clipboard functionality
 */
export function useClipboard() {
  const [manager] = React.useState(() => new ClipboardManager());
  const [hasContent, setHasContent] = React.useState(false);

  const copy = React.useCallback((nodes, edges) => {
    const success = manager.copyNodes(nodes, edges);
    setHasContent(manager.hasContent());
    return success;
  }, [manager]);

  const cut = React.useCallback((nodes, edges) => {
    const success = manager.cutNodes(nodes, edges);
    setHasContent(manager.hasContent());
    return success;
  }, [manager]);

  const paste = React.useCallback((offset) => {
    const result = manager.pasteNodes(offset);
    return result;
  }, [manager]);

  const duplicate = React.useCallback((nodes, edges, offset) => {
    return manager.duplicateNodes(nodes, edges, offset);
  }, [manager]);

  const clear = React.useCallback(() => {
    manager.clear();
    setHasContent(false);
  }, [manager]);

  return {
    copy,
    cut,
    paste,
    duplicate,
    clear,
    hasContent,
    getInfo: () => manager.getInfo(),
  };
}
