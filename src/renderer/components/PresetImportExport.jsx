import React, { useState } from 'react';
import PresetValidator from '../utils/presetValidator';

/**
 * Preset Import/Export Component
 * Handles preset sharing and community integration
 */
function PresetImportExport({ presets, onClose, onImportComplete }) {
  const [activeTab, setActiveTab] = useState('export');
  const [selectedPresets, setSelectedPresets] = useState([]);
  const [importData, setImportData] = useState('');
  const [importFile, setImportFile] = useState(null);
  const [exportFormat, setExportFormat] = useState('json');
  const [validationResults, setValidationResults] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSelectPreset = (presetName) => {
    if (selectedPresets.includes(presetName)) {
      setSelectedPresets(selectedPresets.filter(p => p !== presetName));
    } else {
      setSelectedPresets([...selectedPresets, presetName]);
    }
  };

  const handleSelectAll = () => {
    if (selectedPresets.length === presets.length) {
      setSelectedPresets([]);
    } else {
      setSelectedPresets(presets.map(p => p.name));
    }
  };

  const handleExport = () => {
    const presetsToExport = presets.filter(p => selectedPresets.includes(p.name));
    
    if (presetsToExport.length === 0) {
      alert('Please select at least one preset to export');
      return;
    }

    const exportData = {
      version: '1.0',
      exported: new Date().toISOString(),
      presets: presetsToExport
    };

    let content, filename, mimeType;

    if (exportFormat === 'json') {
      content = JSON.stringify(exportData, null, 2);
      filename = `presets-${Date.now()}.json`;
      mimeType = 'application/json';
    } else {
      // YAML format
      const yaml = require('js-yaml');
      content = yaml.dump(exportData);
      filename = `presets-${Date.now()}.yaml`;
      mimeType = 'text/yaml';
    }

    // Create download
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setImportData(event.target.result);
    };
    reader.readAsText(file);
  };

  const validateImportData = () => {
    try {
      let data;
      
      if (importFile?.name.endsWith('.yaml') || importFile?.name.endsWith('.yml')) {
        const yaml = require('js-yaml');
        data = yaml.load(importData);
      } else {
        data = JSON.parse(importData);
      }

      if (!data.presets || !Array.isArray(data.presets)) {
        throw new Error('Invalid format: missing presets array');
      }

      const results = {
        valid: [],
        invalid: [],
        conflicts: []
      };

      data.presets.forEach(preset => {
        const errors = PresetValidator.validate(preset);
        
        if (errors.length === 0) {
          // Check for conflicts
          const existing = presets.find(p => p.name === preset.name);
          if (existing) {
            results.conflicts.push({ preset, errors: ['Preset with this name already exists'] });
          } else {
            results.valid.push(preset);
          }
        } else {
          results.invalid.push({ preset, errors });
        }
      });

      setValidationResults(results);
      return results;
    } catch (error) {
      alert('Failed to parse import data: ' + error.message);
      return null;
    }
  };

  const handleImport = async () => {
    const results = validateImportData();
    if (!results) return;

    if (results.valid.length === 0) {
      alert('No valid presets to import');
      return;
    }

    setIsProcessing(true);
    try {
      for (const preset of results.valid) {
        if (window.electronAPI?.savePreset) {
          await window.electronAPI.savePreset(preset.name, preset);
        }
      }
      
      alert(`Successfully imported ${results.valid.length} preset(s)`);
      if (onImportComplete) {
        await onImportComplete();
      }
      onClose();
    } catch (error) {
      alert('Failed to import presets: ' + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImportWithOverwrite = async () => {
    const results = validateImportData();
    if (!results) return;

    const allPresets = [...results.valid, ...results.conflicts.map(c => c.preset)];
    
    if (allPresets.length === 0) {
      alert('No presets to import');
      return;
    }

    if (!confirm(`This will overwrite ${results.conflicts.length} existing preset(s). Continue?`)) {
      return;
    }

    setIsProcessing(true);
    try {
      for (const preset of allPresets) {
        if (window.electronAPI?.savePreset) {
          await window.electronAPI.savePreset(preset.name, preset);
        }
      }
      
      alert(`Successfully imported ${allPresets.length} preset(s)`);
      if (onImportComplete) {
        await onImportComplete();
      }
      onClose();
    } catch (error) {
      alert('Failed to import presets: ' + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-1">Import/Export Presets</h2>
              <p className="text-white text-opacity-90">
                Share presets with the community or backup your configurations
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 text-3xl font-bold w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white hover:bg-opacity-20 transition-colors"
            >
              ×
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="flex space-x-1 p-2">
            <button
              onClick={() => setActiveTab('export')}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'export'
                  ? 'bg-white text-purple-600 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              📤 Export
            </button>
            <button
              onClick={() => setActiveTab('import')}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'import'
                  ? 'bg-white text-purple-600 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              📥 Import
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'export' && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Select Presets to Export
                  </h3>
                  <button
                    onClick={handleSelectAll}
                    className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    {selectedPresets.length === presets.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                  {presets.map(preset => (
                    <label
                      key={preset.name}
                      className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPresets.includes(preset.name)}
                        onChange={() => handleSelectPreset(preset.name)}
                        className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{preset.name}</div>
                        <div className="text-sm text-gray-500">{preset.description || 'No description'}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Export Format
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      value="json"
                      checked={exportFormat === 'json'}
                      onChange={(e) => setExportFormat(e.target.value)}
                      className="w-4 h-4 text-purple-600 border-gray-300 focus:ring-purple-500"
                    />
                    <span className="text-sm text-gray-700">JSON</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      value="yaml"
                      checked={exportFormat === 'yaml'}
                      onChange={(e) => setExportFormat(e.target.value)}
                      className="w-4 h-4 text-purple-600 border-gray-300 focus:ring-purple-500"
                    />
                    <span className="text-sm text-gray-700">YAML</span>
                  </label>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-2">📋 Export Info</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Selected: {selectedPresets.length} preset(s)</li>
                  <li>• Format: {exportFormat.toUpperCase()}</li>
                  <li>• Exported files can be shared with other users</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Import from File
                </label>
                <input
                  type="file"
                  accept=".json,.yaml,.yml"
                  onChange={handleFileSelect}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                {importFile && (
                  <p className="text-sm text-gray-600 mt-2">
                    Selected: {importFile.name}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Or Paste JSON/YAML
                </label>
                <textarea
                  value={importData}
                  onChange={(e) => setImportData(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
                  rows="10"
                  placeholder="Paste preset data here..."
                />
              </div>

              {importData && (
                <button
                  onClick={validateImportData}
                  className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  Validate Import Data
                </button>
              )}

              {validationResults && (
                <div className="space-y-4">
                  {validationResults.valid.length > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <h4 className="font-semibold text-green-900 mb-2">
                        ✅ Valid Presets ({validationResults.valid.length})
                      </h4>
                      <ul className="text-sm text-green-800 space-y-1">
                        {validationResults.valid.map((preset, index) => (
                          <li key={index}>• {preset.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {validationResults.conflicts.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <h4 className="font-semibold text-yellow-900 mb-2">
                        ⚠️ Conflicts ({validationResults.conflicts.length})
                      </h4>
                      <ul className="text-sm text-yellow-800 space-y-1">
                        {validationResults.conflicts.map((item, index) => (
                          <li key={index}>• {item.preset.name}: {item.errors.join(', ')}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {validationResults.invalid.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h4 className="font-semibold text-red-900 mb-2">
                        ❌ Invalid Presets ({validationResults.invalid.length})
                      </h4>
                      <ul className="text-sm text-red-800 space-y-2">
                        {validationResults.invalid.map((item, index) => (
                          <li key={index}>
                            <strong>{item.preset.name}:</strong>
                            <ul className="list-disc list-inside ml-4">
                              {item.errors.map((error, i) => (
                                <li key={i}>{error}</li>
                              ))}
                            </ul>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium"
          >
            Close
          </button>
          
          {activeTab === 'export' ? (
            <button
              onClick={handleExport}
              disabled={selectedPresets.length === 0}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Export {selectedPresets.length > 0 && `(${selectedPresets.length})`}
            </button>
          ) : (
            <div className="flex space-x-2">
              {validationResults && validationResults.conflicts.length > 0 && (
                <button
                  onClick={handleImportWithOverwrite}
                  disabled={isProcessing}
                  className="px-6 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? 'Importing...' : 'Import & Overwrite'}
                </button>
              )}
              <button
                onClick={handleImport}
                disabled={!validationResults || validationResults.valid.length === 0 || isProcessing}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Importing...' : `Import (${validationResults?.valid.length || 0})`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PresetImportExport;
