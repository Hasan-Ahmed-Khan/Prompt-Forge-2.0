# Testing Checklist ✅

## Quick Verification Tests

Run these tests to verify all features work after consolidation.

---

## 1. Workflow Editor Tests

### Basic Operations
- [ ] Open Workflow section
- [ ] Click "New" to create new workflow
- [ ] Open node palette (Space key)
- [ ] Drag a node onto canvas
- [ ] Add another node
- [ ] Connect two nodes
- [ ] Move a node
- [ ] Select a node
- [ ] View node properties panel

### Advanced Operations
- [ ] **Undo** (Ctrl+Z) - Verify last action undone
- [ ] **Redo** (Ctrl+Shift+Z) - Verify action redone
- [ ] **Copy node** (Ctrl+C)
- [ ] **Paste node** (Ctrl+V)
- [ ] **Duplicate node** (Ctrl+D)
- [ ] **Delete node** (Delete key)
- [ ] **Select all** (Ctrl+A)
- [ ] **Deselect** (Escape)

### File Operations
- [ ] **Save workflow** (Ctrl+S)
- [ ] **Load workflow** (Ctrl+O)
- [ ] Verify workflow loads correctly

### UI Features
- [ ] Open search dialog (Ctrl+F)
- [ ] Search for a node
- [ ] Open keyboard shortcuts (? key)
- [ ] View shortcuts list
- [ ] Zoom in/out (Ctrl+/Ctrl-)
- [ ] Fit view (Ctrl+0)

**Expected Result:** All workflow features work, no errors

---

## 2. Model Management Tests

### Opening Model Manager
- [ ] Press Ctrl+M or click Settings icon
- [ ] Navigate to "Local Models" tab
- [ ] Verify UniversalModelManager loads

### Hardware Tab
- [ ] View GPU information
- [ ] View CPU information
- [ ] View RAM information
- [ ] Verify all metrics display correctly

### Ollama Tab
- [ ] View recommended Ollama models
- [ ] Search for a model (e.g., "llama")
- [ ] Click "Install" on a small model (e.g., gemma2:2b)
- [ ] Verify progress bar appears
- [ ] Wait for installation to complete
- [ ] Verify model appears in installed list
- [ ] Click "Uninstall" on the model
- [ ] Verify model removed

### HuggingFace Tab
- [ ] View recommended HuggingFace models
- [ ] Search for a model
- [ ] View model details (downloads, likes, tags)
- [ ] Click download (optional - large files)

### CivitAI Tab
- [ ] View recommended CivitAI models
- [ ] Search for a model
- [ ] View model details
- [ ] Check version selector

**Expected Result:** All model management features work, no duplicate interfaces

---

## 3. Help System Tests

### Opening Help Chatbot
- [ ] Press Ctrl+H or F1
- [ ] Verify HelpChatbot opens
- [ ] Verify welcome message appears

### Model Selection
- [ ] Click model dropdown
- [ ] Verify **single grouped dropdown** (not two dropdowns)
- [ ] Verify "Local Models" group
- [ ] Verify "API Models" group
- [ ] Select a model
- [ ] Verify model changes

### No Models Configured
- [ ] If no local models installed:
  - [ ] Verify "Setup" button appears
  - [ ] Click "Setup" button
  - [ ] Verify Settings opens to Local Models tab

### Chat Features
- [ ] Type a question
- [ ] Press Enter
- [ ] Verify response appears
- [ ] Verify loading indicator shows
- [ ] Check message timestamp

### Export Features
- [ ] Click export button
- [ ] Select "markdown" format
- [ ] Verify file downloads
- [ ] Open file and verify content

### Clear Conversation
- [ ] Click clear button
- [ ] Verify conversation clears
- [ ] Verify welcome message reappears

**Expected Result:** Help chatbot works, no duplicate Ollama loading, single model selector

---

## 4. Preset Management Tests

### Opening Preset Manager
- [ ] Open Image Generation section
- [ ] Click "Presets" or similar button
- [ ] Verify PresetManager opens

### Gallery View
- [ ] Verify presets display in grid
- [ ] Click list view button
- [ ] Verify presets display in list
- [ ] Switch back to grid view

### Filtering
- [ ] Click "Anime" category
- [ ] Verify only anime presets show
- [ ] Click "All Presets"
- [ ] Verify all presets show
- [ ] Click a tag
- [ ] Verify filtered by tag

### Search
- [ ] Type in search box
- [ ] Verify presets filter in real-time
- [ ] Clear search
- [ ] Verify all presets return

### Preset Operations
- [ ] Click "Create New Preset"
- [ ] Fill in preset details
- [ ] Click "Save"
- [ ] Verify preset appears in list
- [ ] Click "Edit" on preset
- [ ] Modify preset
- [ ] Save changes
- [ ] Click "Duplicate" on preset
- [ ] Verify duplicate created
- [ ] Click "Delete" on duplicate
- [ ] Confirm deletion
- [ ] Verify preset removed

### Import/Export
- [ ] Click "Import/Export"
- [ ] Export presets
- [ ] Verify file downloads
- [ ] Import presets (optional)

**Expected Result:** All preset features work in single component

---

## 5. Workflow Gallery Tests

### Opening Gallery
- [ ] Open Image Generation section
- [ ] Click "Workflows" or gallery button
- [ ] Verify WorkflowGallery opens

### Browsing
- [ ] View example workflows
- [ ] View user workflows (if any)
- [ ] Click on a workflow
- [ ] Verify preview shows
- [ ] Click "Load"
- [ ] Verify workflow loads into editor

**Expected Result:** Single unified gallery, no duplicate

---

## 6. Resource Monitoring Tests

### Opening Monitor
- [ ] Press Ctrl+R
- [ ] Verify ResourceMonitoringDashboard opens

### Metrics
- [ ] View GPU metrics
- [ ] View CPU metrics
- [ ] View RAM metrics
- [ ] Verify real-time updates

### Debug Features (Integrated)
- [ ] Look for debug/logs section
- [ ] Verify debug info available
- [ ] Check system information

**Expected Result:** Monitoring works with integrated debug features

---

## 7. Settings Tests

### Opening Settings
- [ ] Press Ctrl+,
- [ ] Verify SettingsPage opens

### Tabs
- [ ] Click "General" tab
- [ ] Click "Appearance" tab
- [ ] Click "API Keys" tab
- [ ] Click "API Models" tab
- [ ] Click "Local Models" tab
- [ ] Click "Privacy" tab
- [ ] Click "Advanced" tab

### Local Models Tab
- [ ] Verify this is where Ollama models are managed
- [ ] Verify no duplicate model loading elsewhere
- [ ] Install a model from here
- [ ] Verify it appears in HelpChatbot selector

**Expected Result:** Settings work, Local Models is the only place for model configuration

---

## 8. Integration Tests

### Workflow → Model Manager
- [ ] Open workflow editor
- [ ] Try to add a model node
- [ ] If model needed, click to open model manager
- [ ] Install model
- [ ] Return to workflow
- [ ] Verify model available

### Help → Settings
- [ ] Open help chatbot
- [ ] No models configured
- [ ] Click "Setup" button
- [ ] Verify Settings opens
- [ ] Configure a model
- [ ] Return to chatbot
- [ ] Verify model appears in selector

### Preset → Workflow
- [ ] Open preset manager
- [ ] Select a preset
- [ ] Apply preset
- [ ] Verify settings applied

**Expected Result:** All components integrate smoothly

---

## 9. Keyboard Shortcuts Tests

### Global Shortcuts
- [ ] Ctrl+H - Open help chatbot
- [ ] F1 - Open help chatbot
- [ ] Ctrl+, - Open settings
- [ ] Ctrl+M - Open model manager
- [ ] Ctrl+R - Open resource monitor
- [ ] Ctrl+1 - Switch to text section
- [ ] Ctrl+2 - Switch to image section
- [ ] Ctrl+3 - Switch to video section
- [ ] Ctrl+4 - Switch to audio section

### Workflow Shortcuts
- [ ] Ctrl+Z - Undo
- [ ] Ctrl+Shift+Z - Redo
- [ ] Ctrl+C - Copy
- [ ] Ctrl+X - Cut
- [ ] Ctrl+V - Paste
- [ ] Ctrl+D - Duplicate
- [ ] Ctrl+A - Select all
- [ ] Delete - Delete selected
- [ ] Ctrl+S - Save workflow
- [ ] Ctrl+O - Load workflow
- [ ] Ctrl+F - Search
- [ ] Space - Toggle node palette

**Expected Result:** All shortcuts work as expected

---

## 10. Error Handling Tests

### No Models Configured
- [ ] Open help chatbot with no models
- [ ] Verify helpful message
- [ ] Verify "Setup" button present
- [ ] Click Setup
- [ ] Verify redirects to Settings

### Network Errors
- [ ] Disconnect internet
- [ ] Try to search HuggingFace models
- [ ] Verify error message
- [ ] Verify fallback to recommended models

### File Errors
- [ ] Try to load invalid workflow file
- [ ] Verify error message
- [ ] Verify app doesn't crash

**Expected Result:** Graceful error handling, no crashes

---

## 11. Performance Tests

### Load Time
- [ ] Close and reopen app
- [ ] Time how long to load
- [ ] Should be faster than before (fewer components)

### Memory Usage
- [ ] Open Task Manager/Activity Monitor
- [ ] Check memory usage
- [ ] Should be lower than before

### Responsiveness
- [ ] Open multiple components
- [ ] Switch between sections
- [ ] Verify smooth transitions
- [ ] No lag or freezing

**Expected Result:** Better performance than before

---

## 12. Regression Tests

### Features That Should Still Work
- [ ] Text generation
- [ ] Image generation
- [ ] Video generation
- [ ] Audio generation
- [ ] Navigation between sections
- [ ] Theme switching
- [ ] All existing features

**Expected Result:** No regressions, everything works

---

## Summary Checklist

### Critical Tests (Must Pass)
- [ ] Workflow editor works with undo/redo
- [ ] Model manager works (no duplicates)
- [ ] Help chatbot works (single model selector)
- [ ] Preset manager works (gallery + management)
- [ ] No Ollama loading in chatbot
- [ ] All keyboard shortcuts work
- [ ] No console errors
- [ ] No broken imports

### Nice to Have Tests
- [ ] Performance improved
- [ ] Memory usage reduced
- [ ] Load time faster
- [ ] UI feels cleaner

---

## If Any Test Fails

1. Check console for errors
2. Verify file imports are correct
3. Check if component exists
4. Review CONSOLIDATION_COMPLETE.md for details
5. Check FEATURE_VERIFICATION.md for feature mapping

---

## Sign-Off

- [ ] All critical tests passed
- [ ] No regressions found
- [ ] Performance acceptable
- [ ] Ready for production

**Tester:** _______________
**Date:** _______________
**Status:** _______________

---

**Note:** This consolidation removed 10 duplicate components while preserving 100% of features. All tests should pass with improved UX and performance.
