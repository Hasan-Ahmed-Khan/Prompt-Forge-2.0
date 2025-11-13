import React, { useState, useEffect } from 'react';

/**
 * Workflow Gallery Component
 * Browse and load example workflows
 */
function WorkflowGallery({ onLoadWorkflow, onClose }) {
  const [workflows, setWorkflows] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/templates');
      if (response.ok) {
        const data = await response.json();
        setWorkflows(data.templates || []);
      }
    } catch (error) {
      console.error('Failed to load workflows:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredWorkflows = workflows.filter(workflow => {
    // Category filter
    if (selectedCategory !== 'all' && workflow.category !== selectedCategory) {
      return false;
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        workflow.title.toLowerCase().includes(query) ||
        workflow.description.toLowerCase().includes(query) ||
        workflow.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    return true;
  });

  const categories = [
    { id: 'all', name: 'All Workflows' },
    { id: 'txt2img', name: 'Text to Image' },
    { id: 'img2img', name: 'Image to Image' },
    { id: 'inpainting', name: 'Inpainting' },
    { id: 'upscaling', name: 'Upscaling' },
    { id: 'controlnet', name: 'ControlNet' },
    { id: 'lora', name: 'LoRA' },
    { id: 'advanced', name: 'Advanced' },
  ];

  const handleLoadWorkflow = async (workflowId) => {
    try {
      const response = await fetch(`/api/templates/${workflowId}`);
      if (response.ok) {
        const data = await response.json();
        if (onLoadWorkflow) {
          onLoadWorkflow(data.template);
        }
        if (onClose) {
          onClose();
        }
      }
    } catch (error) {
      console.error('Failed to load workflow:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-2xl font-bold">Workflow Gallery</h2>
            <p className="text-gray-600 mt-1">
              Browse and load example workflows to get started
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Search and filters */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-4">
            <input
              type="text"
              placeholder="Search workflows..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center space-x-2 mt-4 overflow-x-auto">
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-4 py-2 rounded-lg font-semibold whitespace-nowrap ${
                  selectedCategory === category.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Workflow grid */}
        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-500">Loading workflows...</div>
            </div>
          ) : filteredWorkflows.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <p className="text-gray-500 text-lg mb-2">No workflows found</p>
                <p className="text-gray-400 text-sm">
                  Try adjusting your search or filters
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredWorkflows.map(workflow => (
                <div
                  key={workflow.id}
                  className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handleLoadWorkflow(workflow.id)}
                >
                  {/* Thumbnail */}
                  {workflow.thumbnail ? (
                    <img
                      src={workflow.thumbnail}
                      alt={workflow.title}
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="w-full h-48 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                      <span className="text-white text-4xl">🎨</span>
                    </div>
                  )}

                  {/* Content */}
                  <div className="p-4">
                    <h3 className="font-bold text-lg mb-2">{workflow.title}</h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {workflow.description}
                    </p>

                    {/* Tags */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {workflow.tags.slice(0, 3).map(tag => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                        >
                          {tag}
                        </span>
                      ))}
                      {workflow.tags.length > 3 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          +{workflow.tags.length - 3}
                        </span>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>By {workflow.author || 'Anonymous'}</span>
                      {workflow.difficulty && (
                        <span className={`px-2 py-1 rounded ${
                          workflow.difficulty === 'beginner'
                            ? 'bg-green-100 text-green-700'
                            : workflow.difficulty === 'intermediate'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {workflow.difficulty}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Load button */}
                  <div className="px-4 pb-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLoadWorkflow(workflow.id);
                      }}
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
                    >
                      Load Workflow
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorkflowGallery;
