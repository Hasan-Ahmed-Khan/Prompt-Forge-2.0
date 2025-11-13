import React, { useState } from 'react';

/**
 * In-App Benchmarking Tool
 * Tests system performance with different models and settings
 */
function BenchmarkTool({ onClose }) {
  const [benchmarkState, setBenchmarkState] = useState('idle'); // idle, running, completed
  const [selectedTests, setSelectedTests] = useState({
    quickTest: true,
    standardTest: false,
    intensiveTest: false,
  });
  const [results, setResults] = useState(null);
  const [progress, setProgress] = useState(0);
  const [currentTest, setCurrentTest] = useState('');

  const benchmarkTests = {
    quickTest: {
      name: 'Quick Test',
      description: 'Fast benchmark with small model (1-2 minutes)',
      duration: '1-2 min',
      tests: [
        { name: 'CPU Performance', weight: 0.3 },
        { name: 'Memory Speed', weight: 0.3 },
        { name: 'GPU Detection', weight: 0.4 },
      ],
    },
    standardTest: {
      name: 'Standard Test',
      description: 'Comprehensive test with medium model (5-10 minutes)',
      duration: '5-10 min',
      tests: [
        { name: 'CPU Performance', weight: 0.2 },
        { name: 'Memory Speed', weight: 0.2 },
        { name: 'GPU Compute', weight: 0.3 },
        { name: 'Model Loading', weight: 0.3 },
      ],
    },
    intensiveTest: {
      name: 'Intensive Test',
      description: 'Full stress test with large model (15-30 minutes)',
      duration: '15-30 min',
      tests: [
        { name: 'CPU Performance', weight: 0.15 },
        { name: 'Memory Speed', weight: 0.15 },
        { name: 'GPU Compute', weight: 0.25 },
        { name: 'Model Loading', weight: 0.2 },
        { name: 'Generation Speed', weight: 0.25 },
      ],
    },
  };

  const runBenchmark = async () => {
    setBenchmarkState('running');
    setProgress(0);
    setResults(null);

    const testsToRun = Object.keys(selectedTests).filter(key => selectedTests[key]);
    const allTests = testsToRun.flatMap(testKey => benchmarkTests[testKey].tests);
    
    const testResults = [];
    
    for (let i = 0; i < allTests.length; i++) {
      const test = allTests[i];
      setCurrentTest(test.name);
      setProgress(((i + 1) / allTests.length) * 100);

      // Simulate test execution
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Mock results
      const score = Math.floor(Math.random() * 40) + 60; // 60-100
      testResults.push({
        name: test.name,
        score,
        status: score >= 80 ? 'excellent' : score >= 60 ? 'good' : 'poor',
      });
    }

    // Calculate overall score
    const overallScore = Math.floor(
      testResults.reduce((sum, result) => sum + result.score, 0) / testResults.length
    );

    // Generate recommendations
    const recommendations = generateRecommendations(testResults, overallScore);

    setResults({
      overallScore,
      tests: testResults,
      recommendations,
      timestamp: new Date().toISOString(),
    });

    setBenchmarkState('completed');
  };

  const generateRecommendations = (testResults, overallScore) => {
    const recommendations = [];

    if (overallScore >= 80) {
      recommendations.push({
        type: 'success',
        title: 'Excellent Performance',
        message: 'Your system can handle most models and workflows efficiently.',
      });
    } else if (overallScore >= 60) {
      recommendations.push({
        type: 'warning',
        title: 'Good Performance',
        message: 'Your system works well but may struggle with very large models.',
      });
    } else {
      recommendations.push({
        type: 'error',
        title: 'Limited Performance',
        message: 'Consider using smaller models or cloud GPU for better results.',
      });
    }

    // Specific recommendations based on test results
    const gpuTest = testResults.find(t => t.name.includes('GPU'));
    if (gpuTest && gpuTest.score < 60) {
      recommendations.push({
        type: 'info',
        title: 'GPU Performance',
        message: 'Consider using CPU mode or cloud GPU for better performance.',
      });
    }

    const memoryTest = testResults.find(t => t.name.includes('Memory'));
    if (memoryTest && memoryTest.score < 60) {
      recommendations.push({
        type: 'info',
        title: 'Memory Speed',
        message: 'Close other applications to free up memory during generation.',
      });
    }

    return recommendations;
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    return 'Poor';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>⚡</span>
            <span>Performance Benchmark</span>
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {benchmarkState === 'idle' && (
            <div>
              <p className="text-gray-400 mb-6">
                Test your system's performance to get recommendations for optimal settings.
              </p>

              <div className="space-y-4 mb-6">
                {Object.entries(benchmarkTests).map(([key, test]) => (
                  <label
                    key={key}
                    className={`
                      flex items-start gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all
                      ${
                        selectedTests[key]
                          ? 'border-blue-500 bg-blue-900 bg-opacity-20'
                          : 'border-gray-700 bg-gray-900 hover:border-gray-600'
                      }
                    `}
                  >
                    <input
                      type="checkbox"
                      checked={selectedTests[key]}
                      onChange={(e) =>
                        setSelectedTests({ ...selectedTests, [key]: e.target.checked })
                      }
                      className="mt-1 w-5 h-5 accent-blue-500"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-white">{test.name}</h3>
                        <span className="text-sm text-gray-400">{test.duration}</span>
                      </div>
                      <p className="text-sm text-gray-400 mb-3">{test.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {test.tests.map((t, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-gray-800 text-gray-300 text-xs rounded"
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              <div className="p-4 bg-blue-900 bg-opacity-20 border border-blue-500 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">ℹ️</span>
                  <div>
                    <h4 className="font-semibold text-white mb-1">Before You Start</h4>
                    <ul className="text-sm text-gray-300 space-y-1">
                      <li>• Close other applications for accurate results</li>
                      <li>• Ensure your device is plugged in (laptops)</li>
                      <li>• The benchmark will use system resources</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {benchmarkState === 'running' && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-32 h-32 mb-6">
                <svg className="animate-spin" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#3a3a3a"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#5a5aff"
                    strokeWidth="8"
                    strokeDasharray={`${progress * 2.83} 283`}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Running Benchmark...</h3>
              <p className="text-gray-400 mb-6">{currentTest}</p>
              <div className="w-full max-w-md">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Progress</span>
                  <span className="text-white font-medium">{Math.floor(progress)}%</span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {benchmarkState === 'completed' && results && (
            <div>
              {/* Overall Score */}
              <div className="text-center mb-8">
                <div className="inline-block p-8 bg-gray-900 rounded-lg border border-gray-700">
                  <div className="text-6xl font-bold mb-2">
                    <span className={getScoreColor(results.overallScore)}>
                      {results.overallScore}
                    </span>
                    <span className="text-gray-600">/100</span>
                  </div>
                  <div className="text-xl text-gray-400">
                    {getScoreLabel(results.overallScore)} Performance
                  </div>
                </div>
              </div>

              {/* Test Results */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-white mb-4">Test Results</h3>
                <div className="space-y-3">
                  {results.tests.map((test, index) => (
                    <div key={index} className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium">{test.name}</span>
                        <span className={`font-bold ${getScoreColor(test.score)}`}>
                          {test.score}/100
                        </span>
                      </div>
                      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            test.score >= 80
                              ? 'bg-green-500'
                              : test.score >= 60
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: `${test.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommendations */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Recommendations</h3>
                <div className="space-y-3">
                  {results.recommendations.map((rec, index) => (
                    <div
                      key={index}
                      className={`p-4 rounded-lg border ${
                        rec.type === 'success'
                          ? 'bg-green-900 bg-opacity-20 border-green-500'
                          : rec.type === 'warning'
                          ? 'bg-yellow-900 bg-opacity-20 border-yellow-500'
                          : rec.type === 'error'
                          ? 'bg-red-900 bg-opacity-20 border-red-500'
                          : 'bg-blue-900 bg-opacity-20 border-blue-500'
                      }`}
                    >
                      <h4 className="font-semibold text-white mb-1">{rec.title}</h4>
                      <p className="text-sm text-gray-300">{rec.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-700 flex justify-between items-center">
          {benchmarkState === 'idle' && (
            <>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={runBenchmark}
                disabled={!Object.values(selectedTests).some(v => v)}
                className={`
                  px-6 py-2 rounded transition-colors font-semibold
                  ${
                    Object.values(selectedTests).some(v => v)
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  }
                `}
              >
                Start Benchmark
              </button>
            </>
          )}

          {benchmarkState === 'running' && (
            <button
              onClick={() => setBenchmarkState('idle')}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
            >
              Cancel Benchmark
            </button>
          )}

          {benchmarkState === 'completed' && (
            <>
              <button
                onClick={() => {
                  setBenchmarkState('idle');
                  setResults(null);
                }}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
              >
                Run Again
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default BenchmarkTool;
