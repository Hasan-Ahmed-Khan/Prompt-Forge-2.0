import React, { useState } from 'react';

/**
 * API Models Showcase Component
 * Displays latest API models (November 2025) with detailed information
 * Helps users choose the right model for their needs
 */
function APIModelsShowcase({ onSelectModel, currentProvider = 'all' }) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const apiModels = {
    openai: {
      name: 'OpenAI',
      icon: '🤖',
      models: [
        {
          id: 'gpt-5',
          name: 'GPT-5',
          badge: 'NEW',
          category: 'premium',
          context: '200K',
          pricing: '$10 / $30',
          description: 'Latest flagship model with best performance',
          features: ['Advanced reasoning', 'Multimodal', 'Latest training data'],
          useCase: 'Complex tasks, research, production'
        },
        {
          id: 'gpt-5-instant',
          name: 'GPT-5 Instant',
          badge: 'NEW',
          category: 'performance',
          context: '200K',
          pricing: '$5 / $15',
          description: 'Fast GPT-5 variant for real-time applications',
          features: ['High speed', 'Latest capabilities', 'Lower latency'],
          useCase: 'Real-time chat, interactive apps'
        },
        {
          id: 'gpt-4.1',
          name: 'GPT-4.1',
          badge: 'NEW',
          category: 'performance',
          context: '128K',
          pricing: '$5 / $15',
          description: 'Enhanced GPT-4 with better reasoning',
          features: ['Improved reasoning', 'Better coding', 'Enhanced math'],
          useCase: 'Code generation, analysis, tutoring'
        },
        {
          id: 'gpt-4.1-nano',
          name: 'GPT-4.1 Nano',
          badge: 'NEW',
          category: 'budget',
          context: '128K',
          pricing: '$2 / $8',
          description: 'Fast and efficient GPT-4.1',
          features: ['Low cost', 'Good quality', 'Fast responses'],
          useCase: 'High-volume tasks, chatbots'
        },
        {
          id: 'o1',
          name: 'O1',
          badge: 'REASONING',
          category: 'reasoning',
          context: '200K',
          pricing: '$15 / $60',
          description: 'Advanced reasoning model for complex problems',
          features: ['Deep reasoning', 'Complex logic', 'Scientific tasks'],
          useCase: 'Research, mathematics, science'
        },
        {
          id: 'o1-mini',
          name: 'O1 Mini',
          badge: 'REASONING',
          category: 'reasoning',
          context: '128K',
          pricing: '$3 / $12',
          description: 'Faster reasoning at lower cost',
          features: ['Quick reasoning', 'Affordable', 'Good accuracy'],
          useCase: 'Coding, logic problems, tutoring'
        },
        {
          id: 'gpt-4o',
          name: 'GPT-4o',
          category: 'performance',
          context: '128K',
          pricing: '$2.50 / $10',
          description: 'Multimodal flagship model',
          features: ['Vision', 'Fast', 'Multimodal'],
          useCase: 'Vision tasks, general purpose'
        },
        {
          id: 'gpt-4o-mini',
          name: 'GPT-4o Mini',
          badge: 'BEST VALUE',
          category: 'budget',
          context: '128K',
          pricing: '$0.15 / $0.60',
          description: 'Fast and affordable',
          features: ['Very affordable', 'Fast', 'Good quality'],
          useCase: 'High-volume, budget-conscious'
        }
      ]
    },
    gemini: {
      name: 'Google Gemini',
      icon: '💎',
      models: [
        {
          id: 'gemini-3-pro-preview',
          name: 'Gemini 3 Pro Preview',
          badge: 'PREVIEW',
          category: 'experimental',
          context: '2M',
          pricing: '$1.25 / $5.00',
          description: 'Next-generation preview model',
          features: ['2M context', 'Next-gen reasoning', 'Multimodal'],
          useCase: 'Cutting-edge research, testing'
        },
        {
          id: 'gemini-3.0-flash-exp',
          name: 'Gemini 3.0 Flash (Exp)',
          badge: 'NEW',
          category: 'budget',
          context: '1M',
          pricing: '$0.04 / $0.15',
          description: 'Ultra-fast and ultra-affordable',
          features: ['Lowest cost', 'Still capable', 'High volume'],
          useCase: 'High-volume, simple tasks'
        },
        {
          id: 'gemini-2.0-flash-exp',
          name: 'Gemini 2.0 Flash (Exp)',
          badge: 'FREE',
          category: 'experimental',
          context: '1M',
          pricing: 'FREE',
          description: 'Experimental model - free during preview!',
          features: ['Free', 'Full featured', 'Latest tech'],
          useCase: 'Testing, development, learning'
        },
        {
          id: 'gemini-1.5-pro',
          name: 'Gemini 1.5 Pro',
          category: 'premium',
          context: '2M',
          pricing: '$1.25 / $5.00',
          description: 'Production-ready with massive context',
          features: ['2M context', 'Reliable', 'Well-tested'],
          useCase: 'Enterprise, production'
        },
        {
          id: 'gemini-1.5-flash',
          name: 'Gemini 1.5 Flash',
          category: 'performance',
          context: '1M',
          pricing: '$0.075 / $0.30',
          description: 'Fast and efficient',
          features: ['Fast', 'Affordable', 'Reliable'],
          useCase: 'General purpose'
        }
      ]
    },
    claude: {
      name: 'Anthropic Claude',
      icon: '🎭',
      models: [
        {
          id: 'claude-3-5-opus',
          name: 'Claude 3.5 Opus',
          badge: 'NEW',
          category: 'premium',
          context: '200K',
          pricing: '$15 / $75',
          description: 'Most powerful model for complex tasks',
          features: ['Deep reasoning', 'Highest quality', 'Research-grade'],
          useCase: 'Research, complex analysis'
        },
        {
          id: 'claude-3-5-sonnet-20241022',
          name: 'Claude 3.5 Sonnet',
          badge: 'LATEST',
          category: 'premium',
          context: '200K',
          pricing: '$3 / $15',
          description: 'Latest with computer use capability',
          features: ['Computer use', 'Vision', 'Best quality'],
          useCase: 'Complex tasks, coding, analysis'
        },
        {
          id: 'claude-3-5-haiku-20241022',
          name: 'Claude 3.5 Haiku',
          badge: 'LATEST',
          category: 'performance',
          context: '200K',
          pricing: '$0.80 / $4.00',
          description: 'Fast with vision support',
          features: ['Fast', 'Vision', 'Affordable'],
          useCase: 'Real-time apps, customer service'
        },
        {
          id: 'claude-3-opus-20240229',
          name: 'Claude 3 Opus',
          category: 'reasoning',
          context: '200K',
          pricing: '$15 / $75',
          description: 'Most capable for complex tasks',
          features: ['Deep reasoning', 'Highest quality', 'Research-grade'],
          useCase: 'Research, complex analysis'
        },
        {
          id: 'claude-3-sonnet-20240229',
          name: 'Claude 3 Sonnet',
          category: 'performance',
          context: '200K',
          pricing: '$3 / $15',
          description: 'Balanced performance and cost',
          features: ['Vision', 'Balanced', 'Reliable'],
          useCase: 'General purpose'
        },
        {
          id: 'claude-3-haiku-20240307',
          name: 'Claude 3 Haiku',
          category: 'budget',
          context: '200K',
          pricing: '$0.25 / $1.25',
          description: 'Fast and cost-effective',
          features: ['Very affordable', 'Fast', 'Good quality'],
          useCase: 'High-volume, simple tasks'
        }
      ]
    },
    cohere: {
      name: 'Cohere',
      icon: '🔷',
      models: [
        {
          id: 'command-r-plus-08-2024',
          name: 'Command R+ (Aug 2024)',
          badge: 'NEW',
          category: 'premium',
          context: '128K',
          pricing: '$2.50 / $10',
          description: 'Latest with enhanced RAG capabilities',
          features: ['Enhanced RAG', 'Multi-language', 'Tool use'],
          useCase: 'Search, RAG, enterprise'
        },
        {
          id: 'command-r-08-2024',
          name: 'Command R (Aug 2024)',
          badge: 'NEW',
          category: 'performance',
          context: '128K',
          pricing: '$0.15 / $0.60',
          description: 'Fast RAG model',
          features: ['Fast RAG', 'Affordable', 'Multi-language'],
          useCase: 'Search, Q&A systems'
        },
        {
          id: 'command-r-plus',
          name: 'Command R+',
          category: 'premium',
          context: '128K',
          pricing: '$3 / $15',
          description: 'Powerful for complex tasks',
          features: ['RAG', 'Complex tasks', 'Tool use'],
          useCase: 'Enterprise, RAG'
        },
        {
          id: 'command-r',
          name: 'Command R',
          category: 'performance',
          context: '128K',
          pricing: '$0.50 / $1.50',
          description: 'Balanced performance',
          features: ['RAG', 'Balanced', 'Multi-language'],
          useCase: 'General RAG tasks'
        }
      ]
    },
    stabilityai: {
      name: 'Stability AI',
      icon: '🎨',
      models: [
        {
          id: 'stable-diffusion-3-5-large',
          name: 'SD 3.5 Large',
          badge: 'NEW',
          category: 'premium',
          pricing: '$0.065',
          description: 'Latest highest quality image generation',
          features: ['Best quality', 'Latest arch', 'Typography'],
          useCase: 'Professional, print-ready'
        },
        {
          id: 'stable-diffusion-3-5-large-turbo',
          name: 'SD 3.5 Large Turbo',
          badge: 'NEW',
          category: 'performance',
          pricing: '$0.040',
          description: 'Fast with great quality',
          features: ['Fast', 'Great quality', 'Cost-effective'],
          useCase: 'Production, rapid iteration'
        },
        {
          id: 'stable-diffusion-3-medium',
          name: 'SD3 Medium',
          badge: 'NEW',
          category: 'performance',
          pricing: '$0.035',
          description: 'Balanced quality and speed',
          features: ['Balanced', 'Affordable', 'Reliable'],
          useCase: 'General use, experimentation'
        },
        {
          id: 'sd3-turbo',
          name: 'SD3 Turbo',
          badge: 'NEW',
          category: 'budget',
          pricing: '$0.040',
          description: 'Ultra-fast generation',
          features: ['Fastest', 'Real-time', 'Single-step'],
          useCase: 'Real-time, previews'
        },
        {
          id: 'stable-diffusion-xl-1024-v1-0',
          name: 'SDXL',
          category: 'performance',
          pricing: '$0.040',
          description: 'Proven SDXL model',
          features: ['Reliable', 'Well-supported', 'Large ecosystem'],
          useCase: 'General purpose'
        }
      ]
    }
  };

  const categories = [
    { id: 'all', label: 'All Models', icon: '🌟' },
    { id: 'premium', label: 'Premium', icon: '👑' },
    { id: 'performance', label: 'Performance', icon: '⚡' },
    { id: 'budget', label: 'Budget', icon: '💰' },
    { id: 'reasoning', label: 'Reasoning', icon: '🧠' },
    { id: 'experimental', label: 'Experimental', icon: '🔬' }
  ];

  const getBadgeColor = (badge) => {
    const colors = {
      'NEW': 'bg-green-500',
      'FREE': 'bg-blue-500',
      'LATEST': 'bg-purple-500',
      'BEST VALUE': 'bg-yellow-500',
      'REASONING': 'bg-indigo-500'
    };
    return colors[badge] || 'bg-gray-500';
  };

  const getCategoryColor = (category) => {
    const colors = {
      'premium': 'text-purple-600',
      'performance': 'text-blue-600',
      'budget': 'text-green-600',
      'reasoning': 'text-indigo-600',
      'experimental': 'text-pink-600'
    };
    return colors[category] || 'text-gray-600';
  };

  const getFilteredModels = () => {
    let allModels = [];

    Object.entries(apiModels).forEach(([providerId, providerData]) => {
      if (currentProvider === 'all' || currentProvider === providerId) {
        providerData.models.forEach(model => {
          allModels.push({ ...model, provider: providerId, providerName: providerData.name });
        });
      }
    });

    if (selectedCategory !== 'all') {
      allModels = allModels.filter(m => m.category === selectedCategory);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      allModels = allModels.filter(m =>
        m.name.toLowerCase().includes(query) ||
        m.description.toLowerCase().includes(query) ||
        m.useCase.toLowerCase().includes(query)
      );
    }

    return allModels;
  };

  const filteredModels = getFilteredModels();

  return (
    <div className="api-models-showcase p-6 bg-white rounded-lg shadow-lg">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Latest API Models (November 2025)
        </h2>
        <p className="text-gray-600">
          Choose from 40+ cutting-edge AI models across 5 providers
        </p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search models by name, description, or use case..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${selectedCategory === cat.id
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
          >
            <span>{cat.icon}</span>
            <span className="font-medium">{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredModels.map(model => (
          <div
            key={`${model.provider}-${model.id}`}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => onSelectModel && onSelectModel(model.id, model.provider)}
          >
            {/* Model Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-gray-900">{model.name}</h3>
                  {model.badge && (
                    <span className={`${getBadgeColor(model.badge)} text-white text-xs px-2 py-0.5 rounded-full font-semibold`}>
                      {model.badge}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">{model.providerName}</p>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-gray-700 mb-3">{model.description}</p>

            {/* Pricing & Context */}
            <div className="flex gap-4 mb-3 text-sm">
              {model.pricing && (
                <div>
                  <span className="text-gray-500">Pricing:</span>
                  <span className="ml-1 font-semibold text-gray-900">{model.pricing}</span>
                </div>
              )}
              {model.context && (
                <div>
                  <span className="text-gray-500">Context:</span>
                  <span className="ml-1 font-semibold text-gray-900">{model.context}</span>
                </div>
              )}
            </div>

            {/* Features */}
            <div className="flex flex-wrap gap-1 mb-3">
              {model.features.map((feature, idx) => (
                <span
                  key={idx}
                  className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded"
                >
                  {feature}
                </span>
              ))}
            </div>

            {/* Use Case */}
            <div className="border-t border-gray-200 pt-2">
              <p className="text-xs text-gray-500">
                <strong>Best for:</strong> {model.useCase}
              </p>
            </div>

            {/* Category Badge */}
            <div className="mt-2">
              <span className={`text-xs font-semibold ${getCategoryColor(model.category)}`}>
                {model.category.toUpperCase()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* No Results */}
      {filteredModels.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No models found matching your criteria</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Footer Info */}
      <div className="mt-8 p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
        <h4 className="font-semibold text-blue-900 mb-2">💡 Need Help Choosing?</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• <strong>Budget:</strong> Gemini 2.5 Flash Lite, GPT-4o Mini, Claude 3 Haiku</li>
          <li>• <strong>Quality:</strong> Gemini 3.0 Pro (Exp), GPT-5, Claude 3.5 Sonnet</li>
          <li>• <strong>Speed:</strong> Gemini 3.0 Flash (Exp), Gemini 2.5 Flash, GPT-4o</li>
          <li>• <strong>Free:</strong> Gemini 2.0 Flash Exp (during preview)</li>
        </ul>
      </div>
    </div>
  );
}

export default APIModelsShowcase;

