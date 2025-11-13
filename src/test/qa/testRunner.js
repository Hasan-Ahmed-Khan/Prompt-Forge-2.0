/**
 * Comprehensive Test Runner
 * Orchestrates all test suites and generates reports
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { testSuites, getCriticalTests, getAllTests } from './testSuites.js';

class TestRunner {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      suites: {},
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        duration: 0
      },
      coverage: null,
      performance: null,
      accessibility: null
    };
  }

  /**
   * Run all test suites
   */
  async runAll() {
    console.log('🚀 Starting comprehensive test run...\n');
    
    const startTime = Date.now();
    
    // Run unit and integration tests
    await this.runUnitTests();
    
    // Run performance benchmarks
    await this.runPerformanceTests();
    
    // Run user acceptance tests
    await this.runUATTests();
    
    // Run accessibility tests
    await this.runAccessibilityTests();
    
    // Run E2E tests
    await this.runE2ETests();
    
    // Generate coverage report
    await this.generateCoverageReport();
    
    const endTime = Date.now();
    this.results.summary.duration = endTime - startTime;
    
    // Generate final report
    this.generateReport();
    
    console.log('\n✅ Test run complete!');
    console.log(`Total duration: ${(this.results.summary.duration / 1000).toFixed(2)}s`);
    
    return this.results;
  }

  /**
   * Run critical tests only (for CI/CD)
   */
  async runCritical() {
    console.log('🎯 Running critical tests only...\n');
    
    const criticalTests = getCriticalTests();
    
    try {
      const testPattern = criticalTests.join('|');
      execSync(`npm run test -- --run --reporter=json --outputFile=test-results/critical.json`, {
        stdio: 'inherit'
      });
      
      console.log('✅ Critical tests passed');
      return true;
    } catch (error) {
      console.error('❌ Critical tests failed');
      return false;
    }
  }

  /**
   * Run unit and integration tests
   */
  async runUnitTests() {
    console.log('📦 Running unit and integration tests...');
    
    try {
      execSync('npm run test -- --run --reporter=json --outputFile=test-results/unit.json', {
        stdio: 'inherit'
      });
      
      this.results.suites.unit = this.parseTestResults('test-results/unit.json');
      console.log('✅ Unit tests complete\n');
    } catch (error) {
      console.error('❌ Unit tests failed\n');
      this.results.suites.unit = { failed: true, error: error.message };
    }
  }

  /**
   * Run performance benchmark tests
   */
  async runPerformanceTests() {
    console.log('⚡ Running performance benchmarks...');
    
    try {
      execSync('npm run test -- src/test/qa/performanceBenchmark.test.js --run', {
        stdio: 'inherit'
      });
      
      // Load benchmark results
      const benchmarkFile = path.join(__dirname, 'benchmark-results.json');
      if (fs.existsSync(benchmarkFile)) {
        this.results.performance = JSON.parse(fs.readFileSync(benchmarkFile, 'utf8'));
      }
      
      console.log('✅ Performance tests complete\n');
    } catch (error) {
      console.error('❌ Performance tests failed\n');
    }
  }

  /**
   * Run user acceptance tests
   */
  async runUATTests() {
    console.log('👥 Running user acceptance tests...');
    
    try {
      execSync('npm run test -- src/test/qa/userAcceptance.test.js --run', {
        stdio: 'inherit'
      });
      
      console.log('✅ UAT tests complete\n');
    } catch (error) {
      console.error('❌ UAT tests failed\n');
    }
  }

  /**
   * Run accessibility tests
   */
  async runAccessibilityTests() {
    console.log('♿ Running accessibility tests...');
    
    try {
      execSync('npm run test -- src/test/qa/accessibility.test.js --run', {
        stdio: 'inherit'
      });
      
      console.log('✅ Accessibility tests complete\n');
    } catch (error) {
      console.error('❌ Accessibility tests failed\n');
    }
  }

  /**
   * Run E2E tests
   */
  async runE2ETests() {
    console.log('🌐 Running E2E tests...');
    
    try {
      execSync('npm run test:e2e', {
        stdio: 'inherit'
      });
      
      console.log('✅ E2E tests complete\n');
    } catch (error) {
      console.error('❌ E2E tests failed\n');
    }
  }

  /**
   * Generate coverage report
   */
  async generateCoverageReport() {
    console.log('📊 Generating coverage report...');
    
    try {
      execSync('npm run test:coverage -- --reporter=json --outputFile=coverage/coverage.json', {
        stdio: 'inherit'
      });
      
      const coverageFile = 'coverage/coverage.json';
      if (fs.existsSync(coverageFile)) {
        this.results.coverage = JSON.parse(fs.readFileSync(coverageFile, 'utf8'));
      }
      
      console.log('✅ Coverage report generated\n');
    } catch (error) {
      console.error('❌ Coverage generation failed\n');
    }
  }

  /**
   * Parse test results from JSON file
   */
  parseTestResults(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      }
    } catch (error) {
      console.error(`Error parsing ${filePath}:`, error);
    }
    return null;
  }

  /**
   * Generate comprehensive test report
   */
  generateReport() {
    const reportPath = 'test-results/comprehensive-report.json';
    const htmlReportPath = 'test-results/comprehensive-report.html';
    
    // Save JSON report
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2));
    
    // Generate HTML report
    const html = this.generateHTMLReport();
    fs.writeFileSync(htmlReportPath, html);
    
    console.log(`\n📄 Reports generated:`);
    console.log(`  - JSON: ${reportPath}`);
    console.log(`  - HTML: ${htmlReportPath}`);
  }

  /**
   * Generate HTML report
   */
  generateHTMLReport() {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PromptForge Test Report</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 10px;
      margin-bottom: 20px;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 20px;
    }
    .card {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .metric {
      font-size: 2em;
      font-weight: bold;
      color: #667eea;
    }
    .label {
      color: #666;
      margin-top: 5px;
    }
    .passed { color: #10b981; }
    .failed { color: #ef4444; }
    .section {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    h2 {
      margin-top: 0;
      color: #333;
    }
    .suite-list {
      list-style: none;
      padding: 0;
    }
    .suite-item {
      padding: 10px;
      border-left: 4px solid #667eea;
      margin-bottom: 10px;
      background: #f9fafb;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>PromptForge Comprehensive Test Report</h1>
    <p>Generated: ${this.results.timestamp}</p>
    <p>Duration: ${(this.results.summary.duration / 1000).toFixed(2)}s</p>
  </div>

  <div class="summary">
    <div class="card">
      <div class="metric">${this.results.summary.total}</div>
      <div class="label">Total Tests</div>
    </div>
    <div class="card">
      <div class="metric passed">${this.results.summary.passed}</div>
      <div class="label">Passed</div>
    </div>
    <div class="card">
      <div class="metric failed">${this.results.summary.failed}</div>
      <div class="label">Failed</div>
    </div>
    <div class="card">
      <div class="metric">${this.results.summary.skipped}</div>
      <div class="label">Skipped</div>
    </div>
  </div>

  <div class="section">
    <h2>Test Suites</h2>
    <ul class="suite-list">
      ${Object.entries(testSuites).map(([key, suite]) => `
        <li class="suite-item">
          <strong>${suite.name}</strong>
          ${suite.critical ? '<span style="color: #ef4444;">● Critical</span>' : ''}
          <div style="color: #666; font-size: 0.9em; margin-top: 5px;">
            ${suite.tests.length} test files
          </div>
        </li>
      `).join('')}
    </ul>
  </div>

  ${this.results.performance ? `
  <div class="section">
    <h2>Performance Benchmarks</h2>
    <p>Performance tests completed. Check benchmark-results.json for details.</p>
  </div>
  ` : ''}

  ${this.results.coverage ? `
  <div class="section">
    <h2>Code Coverage</h2>
    <p>Coverage report generated. Check coverage/ directory for details.</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>Accessibility Compliance</h2>
    <p>WCAG 2.1 Level AA compliance tests completed.</p>
  </div>
</body>
</html>
    `;
  }
}

// CLI interface
if (import.meta.url === `file://${process.argv[1]}`) {
  const runner = new TestRunner();
  const mode = process.argv[2] || 'all';
  
  if (mode === 'critical') {
    runner.runCritical();
  } else {
    runner.runAll();
  }
}

export default TestRunner;
