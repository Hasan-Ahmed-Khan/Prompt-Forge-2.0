# CI/CD Pipeline Documentation

## Overview

The PromptForge CI/CD pipeline provides automated building, testing, security scanning, and deployment across Windows, macOS, and Linux platforms.

## Workflows

### 1. Build and Test (`build.yml`)

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop` branches

**Jobs:**

#### Test Job
- Runs on: Ubuntu, Windows, macOS
- Node versions: 18.x, 20.x
- Steps:
  1. Checkout code
  2. Setup Node.js with caching
  3. Install dependencies
  4. Run linter
  5. Run unit tests
  6. Upload test coverage to Codecov

#### Build Job
- Runs after tests pass
- Runs on: Ubuntu, Windows, macOS
- Steps:
  1. Checkout code
  2. Setup Node.js
  3. Install dependencies
  4. Build application
  5. Upload build artifacts (retained for 7 days)

#### Security Job
- Runs on: Ubuntu
- Steps:
  1. npm audit for dependency vulnerabilities
  2. Snyk security scan
  3. CodeQL static analysis
  4. Dependency review (PR only)

### 2. Release (`release.yml`)

**Triggers:**
- Push tags matching `v*` (e.g., v1.0.0)

**Jobs:**

#### Create Release
- Creates GitHub release from tag
- Outputs upload URL for artifacts

#### Build and Release
- Matrix build for all platforms
- Builds platform-specific installers:
  - Windows: `.exe` (NSIS installer)
  - macOS: `.dmg` (disk image)
  - Linux: `.AppImage` (portable app)
- Uploads release assets to GitHub

#### Publish to npm
- Publishes package to npm registry
- Requires `NPM_TOKEN` secret

### 3. E2E Tests (`e2e-tests.yml`)

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests
- Daily schedule (midnight UTC)

**Jobs:**
- Runs Playwright E2E tests
- Tests on all major browsers (Chromium, Firefox, WebKit)
- Uploads test results and screenshots
- Retains artifacts for 7 days

### 4. Code Quality (`code-quality.yml`)

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests

**Jobs:**

#### Lint
- ESLint code analysis
- Prettier formatting check

#### Type Check
- TypeScript type checking

#### Complexity Analysis
- Plato complexity metrics
- Uploads complexity report

#### SonarCloud
- Comprehensive code quality analysis
- Test coverage tracking
- Code smell detection
- Security hotspot identification

## Required Secrets

Configure these secrets in GitHub repository settings:

### Required
- `GITHUB_TOKEN` - Automatically provided by GitHub

### Optional (for enhanced features)
- `NPM_TOKEN` - For npm publishing
- `SNYK_TOKEN` - For Snyk security scanning
- `SONAR_TOKEN` - For SonarCloud analysis
- `CODECOV_TOKEN` - For Codecov integration

## Dependabot Configuration

Automated dependency updates via `dependabot.yml`:

- **npm dependencies**: Weekly updates on Mondays
- **GitHub Actions**: Weekly updates on Mondays
- Automatic PR creation with labels
- Ignores major version updates for Electron

## Local Testing

### Run Tests Locally

```bash
# Unit tests
npm test

# Unit tests with coverage
npm run test:coverage

# E2E tests
npm run test:e2e

# E2E tests with UI
npm run test:e2e:ui

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Type check
npm run type-check

# Security audit
npm run security:audit
```

### Build Locally

```bash
# Build for current platform
npm run build

# Build for specific platform
npm run build:win
npm run build:mac
npm run build:linux
```

## Continuous Integration Best Practices

### 1. Fast Feedback
- Tests run in parallel across platforms
- Linting runs before tests
- Failed builds notify immediately

### 2. Security First
- Automated security scanning on every PR
- Dependency vulnerability checks
- CodeQL static analysis

### 3. Quality Gates
- All tests must pass before merge
- Code coverage tracked
- Complexity metrics monitored

### 4. Automated Releases
- Tag-based releases
- Automatic changelog generation
- Multi-platform builds

## Workflow Status Badges

Add these badges to your README.md:

```markdown
![Build Status](https://github.com/your-org/promptforge/workflows/Build%20and%20Test/badge.svg)
![E2E Tests](https://github.com/your-org/promptforge/workflows/E2E%20Tests/badge.svg)
![Code Quality](https://github.com/your-org/promptforge/workflows/Code%20Quality/badge.svg)
[![codecov](https://codecov.io/gh/your-org/promptforge/branch/main/graph/badge.svg)](https://codecov.io/gh/your-org/promptforge)
```

## Troubleshooting

### Build Failures

**Issue**: Build fails on specific platform
- Check platform-specific dependencies
- Review build logs for platform-specific errors
- Test locally on that platform

**Issue**: Tests timeout
- Increase timeout in workflow file
- Check for hanging processes
- Review test logs

### Security Scan Failures

**Issue**: npm audit fails
- Review vulnerability report
- Update vulnerable dependencies
- Use `npm audit fix` for automatic fixes

**Issue**: Snyk scan fails
- Review Snyk dashboard
- Update dependencies
- Add exceptions for false positives

### Release Failures

**Issue**: Release build fails
- Verify version number in package.json
- Check code signing certificates (macOS)
- Review electron-builder configuration

**Issue**: Asset upload fails
- Check file paths in workflow
- Verify release was created
- Check GitHub token permissions

## Performance Optimization

### Caching
- npm dependencies cached per platform
- Node modules cached between runs
- Build artifacts cached

### Parallelization
- Tests run in parallel across platforms
- Multiple Node versions tested simultaneously
- Independent jobs run concurrently

### Resource Management
- Artifacts retained for 7 days only
- Old workflow runs cleaned automatically
- Conditional job execution

## Monitoring and Alerts

### GitHub Actions
- Email notifications on failure
- Slack integration (optional)
- Status checks on PRs

### Code Quality
- SonarCloud quality gate
- Codecov coverage reports
- Dependabot security alerts

## Future Enhancements

Planned improvements:
- [ ] Docker-based builds for consistency
- [ ] Automated performance benchmarking
- [ ] Visual regression testing
- [ ] Automated changelog generation
- [ ] Canary deployments
- [ ] A/B testing infrastructure
- [ ] Automated rollback on failures
- [ ] Integration with cloud storage for artifacts
- [ ] Automated documentation deployment
- [ ] Load testing in CI

## Contributing

When contributing:
1. Ensure all tests pass locally
2. Run linter and fix issues
3. Add tests for new features
4. Update documentation
5. Follow commit message conventions

## Support

For CI/CD issues:
1. Check workflow logs in GitHub Actions
2. Review this documentation
3. Open an issue with workflow run link
4. Contact maintainers for access issues
