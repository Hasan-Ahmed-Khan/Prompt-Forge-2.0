# Implementation Checklist - Codebase Fixes

## Quick Start

Run these commands in order:

```bash
# 1. Review the analysis
cat CODEBASE_ANALYSIS_REPORT.md

# 2. Run automated cleanup
node scripts/cleanup-redundant-code.js

# 3. Review refactoring guide
cat scripts/refactor-main-js.md

# 4. Apply fixes (manual)
# Follow the refactoring guide step by step

# 5. Test
npm test
npm run lint
```

## Automated Fixes (Already Applied) ✅

- [x] Created `ApiClientFactory.js` - Singleton API client manager
- [x] Created `OllamaFallbackHandler.js` - Extracted Ollama logic
- [x] Fixed variable name bug in `modelManagementHandlers.js`
- [x] Created cleanup script
- [x] Created comprehensive documentation

## Manual Fixes Required (Follow Refactoring Guide) 🔄

### High Priority

- [ ] **Phase 1**: Add new imports to main.js
  - Import ApiClientFactory
  - Import OllamaFallbackHandler
  - Move axios to top-level

- [ ] **Phase 2**: Initialize new services
  - Initialize apiClientFactory with securityService
  - Initialize ollamaFallbackHandler

- [ ] **Phase 3**: Remove duplicate IPC handlers
  - Remove `scan-models` handler
  - Remove `get-all-models` handler
  - Remove `get-models-by-type` handler
  - Remove `get-model-by-id` handler
  - Remove `search-models` handler

- [ ] **Phase 4**: Refactor text generation endpoint
  - Replace API client creation with factory
  - Reduce from ~200 lines to ~80 lines

- [ ] **Phase 5**: Refactor chat endpoint
  - Use OllamaFallbackHandler for Ollama
  - Use ApiClientFactory for other providers
  - Reduce from ~300 lines to ~70 lines

- [ ] **Phase 6**: Consolidate model management
  - Remove ModelManagementHandlers initialization
  - Keep only ModelManagerHandlers
  - Add await to initialization

### Medium Priority

- [ ] **Phase 7**: Update frontend IPC calls
  - Update `src/renderer/services/api.js`
  - Change IPC channel names to `modelManager:*`
  - Update any components using model IPC

- [ ] **Phase 8**: Run tests
  - Test app startup
  - Test model scanning
  - Test text generation (all providers)
  - Test chat (all providers)
  - Test Ollama fallback
  - Verify no duplicate models

### Low Priority

- [ ] **Phase 9**: Final cleanup
  - Delete `modelManagementHandlers.js`
  - Run `node scripts/cleanup-redundant-code.js`
  - Update any imports referencing removed directories
  - Run linter
  - Run full test suite

## Verification Steps

### 1. Code Quality
```bash
npm run lint
npm run format:check
```

### 2. Functionality Tests
```bash
# Run all tests
npm test

# Run specific test suites
npm run test:watch
npm run test:e2e
```

### 3. Manual Testing

Start the app and verify:

- [ ] App starts without errors
- [ ] Model management dashboard loads
- [ ] Can scan for models
- [ ] No duplicate model entries
- [ ] Text generation works
  - [ ] Ollama models
  - [ ] OpenAI models
  - [ ] Gemini models
  - [ ] Claude models
- [ ] Chat works
  - [ ] Ollama with fallback
  - [ ] API-based models
- [ ] Error messages are clear
- [ ] No console errors

### 4. Performance Verification

Monitor these metrics:

- [ ] Memory usage reduced (~30-40% for model management)
- [ ] Faster startup time
- [ ] No memory leaks
- [ ] API connections reused

## Files Modified Summary

### Created ✅
- `src/main/api/ApiClientFactory.js`
- `src/main/llm/OllamaFallbackHandler.js`
- `scripts/cleanup-redundant-code.js`
- `scripts/refactor-main-js.md`
- `CODEBASE_ANALYSIS_REPORT.md`
- `FIXES_APPLIED_SUMMARY.md`
- `IMPLEMENTATION_CHECKLIST.md` (this file)

### To Modify 🔄
- `src/main/main.js` - Major refactoring
- `src/renderer/services/api.js` - Update IPC channels
- Frontend components - Update IPC channel names

### To Delete 🗑️
- `src/main/ipc/modelManagementHandlers.js` - After consolidation
- Redundant workflow/nodes directories - Via cleanup script
- `src/main/nodes/image_processing/` - Via cleanup script
- Root test files - Moved by cleanup script

## Rollback Instructions

If issues occur:

### Quick Rollback
```bash
git reset --hard HEAD
```

### Selective Rollback
```bash
# Restore specific file
git checkout HEAD -- src/main/main.js

# Restore from backup
cp src/main/main.js.backup src/main/main.js
```

### Gradual Rollback
1. Revert Phase 9 changes
2. Revert Phase 7-8 changes
3. Revert Phase 4-6 changes
4. Revert Phase 1-3 changes

## Success Criteria

All these should be true:

- ✅ No duplicate IPC handlers
- ✅ Single model management system
- ✅ API clients reused via factory
- ✅ Ollama logic extracted and testable
- ✅ All tests passing
- ✅ No linting errors
- ✅ Memory usage reduced
- ✅ Code is more maintainable
- ✅ No functionality regressions

## Timeline Estimate

- **Automated fixes**: 5 minutes (already done)
- **Manual refactoring**: 2-3 hours
- **Testing**: 1-2 hours
- **Cleanup**: 30 minutes
- **Total**: 4-6 hours

## Support Resources

- **Analysis Report**: `CODEBASE_ANALYSIS_REPORT.md`
- **Fixes Summary**: `FIXES_APPLIED_SUMMARY.md`
- **Refactoring Guide**: `scripts/refactor-main-js.md`
- **This Checklist**: `IMPLEMENTATION_CHECKLIST.md`

## Notes

- Take backups before major changes
- Test incrementally after each phase
- Commit after each successful phase
- Don't rush - quality over speed
- Ask for help if stuck

## Final Steps

After completing all phases:

1. Run full test suite
2. Test in development mode
3. Build production version
4. Test production build
5. Update documentation
6. Create pull request
7. Code review
8. Merge to main

---

**Status**: Ready for manual implementation
**Last Updated**: [Current Date]
**Estimated Completion**: 4-6 hours of focused work
