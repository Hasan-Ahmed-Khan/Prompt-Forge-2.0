# Fix Vite Cache Issue

## Problem
Vite is showing an error about importing "prop-types" even though the file doesn't have that import anymore. This is a caching issue.

## Solution

### Option 1: Restart Dev Server (Recommended)
```bash
# Stop the current dev server (Ctrl+C)
# Then restart it
npm run dev
```

### Option 2: Clear Vite Cache
```bash
# Stop the dev server first
# Then delete the cache and restart
rm -rf node_modules/.vite
npm run dev
```

### Option 3: Hard Refresh Browser
```
Ctrl + Shift + R (Windows/Linux)
Cmd + Shift + R (Mac)
```

## What Was Fixed

The ContextMenu component had these issues:
1. ❌ Called `onSelect()` without checking if it's a function
2. ❌ Would crash if `onSelect` prop wasn't provided

Now:
1. ✅ Checks if `onSelect` is a function before calling
2. ✅ Falls back to item's `onClick` if available
3. ✅ Won't crash if `onSelect` is missing
4. ✅ No PropTypes dependency

## Verification

The file `src/renderer/components/workflow/ContextMenu.jsx` is now correct:
- ✅ No PropTypes import
- ✅ Proper type checking for `onSelect`
- ✅ Default props for `items`
- ✅ JSDoc documentation

Just restart the dev server to clear the cache!
