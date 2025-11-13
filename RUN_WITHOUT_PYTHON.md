# Run Without Python - Quick Fix

## The Problem
The app is crashing because Python is not available or not configured properly.

## The Solution
Run the app without Python! The workflow editor will still work for designing workflows.

## How to Run

### Option 1: Use the New Script (Recommended)
```bash
npm run start:no-python
```

This will start the app with Python bridge disabled.

### Option 2: Set Environment Variable
```bash
# Windows (CMD)
set SKIP_PYTHON=true && npm start

# Windows (PowerShell)
$env:SKIP_PYTHON="true"; npm start

# Mac/Linux
SKIP_PYTHON=true npm start
```

### Option 3: For Development
```bash
npm run dev:no-python
```

## What Works Without Python

### ✅ Full Workflow Editor
- Node library with all nodes
- Visual workflow creation
- Drag and drop nodes
- Create connections
- Edit properties
- Save/load workflows
- Workflow validation
- Canvas pan/zoom
- Minimap
- Queue management

### ⚠️ Limited Execution
- Workflows validate structure only
- No actual AI model execution
- No image generation
- No video processing

## What You Can Do

1. **Design Workflows**
   - Create complex AI pipelines
   - Test node connections
   - Validate workflow structure
   - Save workflow templates

2. **Learn the System**
   - Understand node types
   - Learn connection patterns
   - Explore available nodes
   - Plan your AI workflows

3. **Prepare for Production**
   - Design workflows now
   - Set up Python later
   - Execute when ready

## Setting Up Python (Optional)

If you want full execution later:

### 1. Install Python 3.8+
```bash
python --version
```

### 2. Install Dependencies
```bash
cd ComfyUI-master
pip install -r requirements.txt
```

### 3. Run Normally
```bash
npm start
```

Python will initialize automatically if available.

## Troubleshooting

### App Still Crashes?
1. Make sure you're using the new script:
   ```bash
   npm run start:no-python
   ```

2. Check environment variable is set:
   ```bash
   # Windows CMD
   echo %SKIP_PYTHON%
   
   # Windows PowerShell
   echo $env:SKIP_PYTHON
   
   # Mac/Linux
   echo $SKIP_PYTHON
   ```

3. Restart your terminal and try again

### Want to Enable Python Later?
Just run normally:
```bash
npm start
```

If Python is available, it will initialize automatically.

## Quick Start

### Right Now (No Python)
```bash
npm run start:no-python
```

### Later (With Python)
```bash
# Install Python and dependencies first
npm start
```

## Summary

- ✅ **New script added**: `npm run start:no-python`
- ✅ **Environment variable**: `SKIP_PYTHON=true`
- ✅ **Workflow editor works**: Full UI without Python
- ✅ **No crashes**: Graceful handling
- ⚠️ **Execution limited**: Validation only without Python

**Try it now:**
```bash
npm run start:no-python
```

Your app should start successfully! 🎉
