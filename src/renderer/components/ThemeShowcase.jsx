import React from 'react';

/**
 * Theme Showcase Component
 * Demonstrates all theme elements and components
 * Use this as a reference for consistent styling
 */
const ThemeShowcase = () => {
  return (
    <div className="p-8 space-y-8 bg-slate-900 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-100 mb-2">
            PromptForge Theme Showcase
          </h1>
          <p className="text-slate-300">
            Dark UI with slate background, orange accents, and Inter font
          </p>
        </div>

        {/* Color Palette */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Color Palette
          </h2>
          
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase mb-2">
                Backgrounds
              </h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <div className="h-20 bg-slate-900 rounded-lg border border-slate-700"></div>
                  <p className="text-xs text-slate-400">Primary #0f172a</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-slate-800 rounded-lg border border-slate-700"></div>
                  <p className="text-xs text-slate-400">Secondary #1e293b</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-slate-700 rounded-lg border border-slate-700"></div>
                  <p className="text-xs text-slate-400">Tertiary #334155</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-slate-600 rounded-lg border border-slate-700"></div>
                  <p className="text-xs text-slate-400">Hover #475569</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase mb-2">
                Accents
              </h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <div className="h-20 bg-orange-600 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Primary #ea580c</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-orange-700 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Hover #c2410c</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-orange-400 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Light #fb923c</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase mb-2">
                Status Colors
              </h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <div className="h-20 bg-green-500 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Success #10b981</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-amber-500 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Warning #f59e0b</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-red-500 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Error #ef4444</p>
                </div>
                <div className="space-y-2">
                  <div className="h-20 bg-blue-500 rounded-lg"></div>
                  <p className="text-xs text-slate-400">Info #3b82f6</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Typography */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Typography
          </h2>
          <div className="space-y-4">
            <div>
              <h1 className="text-4xl font-bold text-slate-100">Heading 1 - Bold</h1>
              <h2 className="text-3xl font-semibold text-slate-100">Heading 2 - Semibold</h2>
              <h3 className="text-2xl font-semibold text-slate-100">Heading 3 - Semibold</h3>
              <h4 className="text-xl font-medium text-slate-100">Heading 4 - Medium</h4>
            </div>
            <div className="space-y-2">
              <p className="text-slate-100">Primary text - Regular weight</p>
              <p className="text-slate-300">Secondary text - Regular weight</p>
              <p className="text-slate-400">Tertiary text - Regular weight</p>
              <p className="text-slate-500">Muted text - Regular weight</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-300">Small text - 0.875rem</p>
              <p className="text-xs text-slate-400">Extra small text - 0.75rem</p>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Buttons
          </h2>
          <div className="space-y-4">
            <div className="flex gap-4 items-center">
              <button className="btn-primary">Primary Button</button>
              <button className="btn-primary" disabled>Disabled Primary</button>
            </div>
            <div className="flex gap-4 items-center">
              <button className="btn-secondary">Secondary Button</button>
              <button className="btn-secondary" disabled>Disabled Secondary</button>
            </div>
            <div className="flex gap-4 items-center">
              <button className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition">
                Success Button
              </button>
              <button className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition">
                Danger Button
              </button>
            </div>
          </div>
        </section>

        {/* Form Elements */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Form Elements
          </h2>
          <div className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Text Input
              </label>
              <input
                type="text"
                placeholder="Enter text..."
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Textarea
              </label>
              <textarea
                placeholder="Enter description..."
                rows="4"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Select
              </label>
              <select className="w-full">
                <option>Option 1</option>
                <option>Option 2</option>
                <option>Option 3</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="check1" className="w-4 h-4" />
              <label htmlFor="check1" className="text-slate-300">
                Checkbox option
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input type="radio" id="radio1" name="radio" className="w-4 h-4" />
              <label htmlFor="radio1" className="text-slate-300">
                Radio option
              </label>
            </div>
          </div>
        </section>

        {/* Cards */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Cards
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card">
              <h3 className="text-lg font-semibold text-slate-100 mb-2">
                Card Title
              </h3>
              <p className="text-slate-300 text-sm">
                This is a standard card with default styling.
              </p>
            </div>
            <div className="card hover:border-orange-600 cursor-pointer">
              <h3 className="text-lg font-semibold text-slate-100 mb-2">
                Hover Card
              </h3>
              <p className="text-slate-300 text-sm">
                This card has hover effects applied.
              </p>
            </div>
            <div className="card border-orange-600">
              <h3 className="text-lg font-semibold text-slate-100 mb-2">
                Active Card
              </h3>
              <p className="text-slate-300 text-sm">
                This card shows an active/selected state.
              </p>
            </div>
          </div>
        </section>

        {/* Badges */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Badges
          </h2>
          <div className="flex gap-3 flex-wrap">
            <span className="badge badge-success">Success</span>
            <span className="badge badge-warning">Warning</span>
            <span className="badge badge-error">Error</span>
            <span className="badge badge-info">Info</span>
          </div>
        </section>

        {/* Alerts */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Alerts
          </h2>
          <div className="space-y-4">
            <div className="alert alert-success">
              <strong>Success!</strong> Your action was completed successfully.
            </div>
            <div className="alert alert-warning">
              <strong>Warning!</strong> Please review this information carefully.
            </div>
            <div className="alert alert-error">
              <strong>Error!</strong> Something went wrong. Please try again.
            </div>
            <div className="alert alert-info">
              <strong>Info:</strong> Here's some helpful information for you.
            </div>
          </div>
        </section>

        {/* Progress Bars */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Progress Bars
          </h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-slate-300 mb-2">
                <span>Progress</span>
                <span>25%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: '25%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm text-slate-300 mb-2">
                <span>Progress</span>
                <span>60%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: '60%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm text-slate-300 mb-2">
                <span>Progress</span>
                <span>100%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>
        </section>

        {/* Loading States */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Loading States
          </h2>
          <div className="flex gap-8 items-center">
            <div className="loader"></div>
            <div className="flex items-center gap-2">
              <div className="loader" style={{ width: '24px', height: '24px', borderWidth: '2px' }}></div>
              <span className="text-slate-300">Loading...</span>
            </div>
          </div>
        </section>

        {/* Navigation Example */}
        <section className="card mb-8">
          <h2 className="text-2xl font-semibold text-slate-100 mb-4">
            Navigation Buttons
          </h2>
          <div className="flex gap-2">
            <button className="nav-section-btn active">
              <span>🎨</span>
              <span>Active Section</span>
            </button>
            <button className="nav-section-btn">
              <span>📝</span>
              <span>Inactive Section</span>
            </button>
            <button className="nav-section-btn">
              <span>🎵</span>
              <span>Another Section</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ThemeShowcase;
