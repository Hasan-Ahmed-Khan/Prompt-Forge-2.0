/**
 * Help Panel Component
 * Displays contextual help, documentation, and tutorials
 */

import React, { useState, useEffect } from 'react';
import helpService from '../services/helpService';

const HelpPanel = ({ section, onClose }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [helpContent, setHelpContent] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [videoTutorials, setVideoTutorials] = useState([]);
  const [faq, setFAQ] = useState([]);
  const [expandedFAQ, setExpandedFAQ] = useState(new Set());
  
  useEffect(() => {
    loadHelpContent();
    setVideoTutorials(helpService.getVideoTutorials());
    setFAQ(helpService.getFAQ());
  }, [section]);
  
  const loadHelpContent = () => {
    const content = helpService.getHelpContent(section);
    setHelpContent(content);
  };
  
  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query.trim()) {
      const results = helpService.searchHelp(query);
      setSearchResults(results);
      setActiveTab('search');
    } else {
      setSearchResults([]);
    }
  };
  
  const toggleFAQ = (index) => {
    const newExpanded = new Set(expandedFAQ);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedFAQ(newExpanded);
  };
  
  const communityLinks = helpService.getCommunityLinks();
  
  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-gray-900 border-l border-gray-700 shadow-xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h2 className="text-lg font-semibold text-white">Help & Documentation</h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      {/* Search */}
      <div className="p-4 border-b border-gray-700">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search help..."
            className="w-full px-4 py-2 pl-10 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
          />
          <svg
            className="absolute left-3 top-2.5 w-5 h-5 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'overview'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('tutorials')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'tutorials'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Tutorials
        </button>
        <button
          onClick={() => setActiveTab('faq')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'faq'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          FAQ
        </button>
        <button
          onClick={() => setActiveTab('community')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'community'
              ? 'text-blue-400 border-b-2 border-blue-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Community
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Overview Tab */}
        {activeTab === 'overview' && helpContent && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {helpContent.title}
              </h3>
              <p className="text-gray-300">{helpContent.description}</p>
            </div>
            
            {helpContent.sections && helpContent.sections.map((section, index) => (
              <div key={index} className="bg-gray-800 rounded-lg p-4">
                <h4 className="text-lg font-medium text-white mb-2">
                  {section.title}
                </h4>
                <p className="text-gray-300 text-sm">{section.content}</p>
              </div>
            ))}
            
            {helpContent.shortcuts && (
              <div className="bg-gray-800 rounded-lg p-4">
                <h4 className="text-lg font-medium text-white mb-3">
                  Keyboard Shortcuts
                </h4>
                <div className="space-y-2">
                  {helpContent.shortcuts.map((shortcut, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">{shortcut.action}</span>
                      <kbd className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-300">
                        {shortcut.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {helpContent.examples && (
              <div className="bg-gray-800 rounded-lg p-4">
                <h4 className="text-lg font-medium text-white mb-3">
                  Example Prompts
                </h4>
                <div className="space-y-2">
                  {helpContent.examples.map((example, index) => (
                    <div key={index} className="text-gray-300 text-sm italic">
                      "{example}"
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Search Results Tab */}
        {activeTab === 'search' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">
              Search Results ({searchResults.length})
            </h3>
            {searchResults.length === 0 ? (
              <p className="text-gray-400">No results found for "{searchQuery}"</p>
            ) : (
              <div className="space-y-3">
                {searchResults.map((result, index) => (
                  <div key={index} className="bg-gray-800 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-1">
                      {result.content.title || result.section}
                    </h4>
                    <p className="text-gray-300 text-sm">
                      {result.content.content || result.content.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        
        {/* Tutorials Tab */}
        {activeTab === 'tutorials' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white mb-4">
              Video Tutorials
            </h3>
            <div className="space-y-4">
              {videoTutorials.map((tutorial) => (
                <a
                  key={tutorial.id}
                  href={tutorial.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-gray-800 rounded-lg overflow-hidden hover:bg-gray-750 transition-colors"
                >
                  <div className="aspect-video bg-gray-700 flex items-center justify-center">
                    <svg className="w-16 h-16 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                    </svg>
                  </div>
                  <div className="p-4">
                    <h4 className="text-white font-medium mb-1">{tutorial.title}</h4>
                    <p className="text-gray-400 text-sm mb-2">{tutorial.description}</p>
                    <span className="text-blue-400 text-xs">{tutorial.duration}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
        
        {/* FAQ Tab */}
        {activeTab === 'faq' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white mb-4">
              Frequently Asked Questions
            </h3>
            <div className="space-y-2">
              {faq.map((item, index) => (
                <div key={index} className="bg-gray-800 rounded-lg overflow-hidden">
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-gray-750 transition-colors"
                  >
                    <span className="text-white font-medium">{item.question}</span>
                    <svg
                      className={`w-5 h-5 text-gray-400 transition-transform ${
                        expandedFAQ.has(index) ? 'transform rotate-180' : ''
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {expandedFAQ.has(index) && (
                    <div className="px-4 pb-3">
                      <p className="text-gray-300 text-sm">{item.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Community Tab */}
        {activeTab === 'community' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white mb-4">
              Community & Support
            </h3>
            <div className="space-y-3">
              <a
                href={communityLinks.discord}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center p-4 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors"
              >
                <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-medium">Discord Community</h4>
                  <p className="text-gray-400 text-sm">Chat with other users</p>
                </div>
              </a>
              
              <a
                href={communityLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center p-4 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors"
              >
                <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 0C4.477 0 0 4.484 0 10.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0110 4.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.942.359.31.678.921.678 1.856 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0020 10.017C20 4.484 15.522 0 10 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-medium">GitHub Repository</h4>
                  <p className="text-gray-400 text-sm">Report issues & contribute</p>
                </div>
              </a>
              
              <a
                href={communityLinks.documentation}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center p-4 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors"
              >
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-medium">Documentation</h4>
                  <p className="text-gray-400 text-sm">Complete guides & API docs</p>
                </div>
              </a>
              
              <a
                href={communityLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center p-4 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors"
              >
                <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-medium">YouTube Channel</h4>
                  <p className="text-gray-400 text-sm">Video tutorials & updates</p>
                </div>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HelpPanel;
