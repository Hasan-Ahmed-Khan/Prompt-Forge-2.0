# PromptForge

Comprehensive AI content generation application with ComfyUI-compatible workflow editor.

## Features

- **Dual-Mode Interface**: Simple mode for casual users, Advanced workflow editor for power users
- **ComfyUI Compatible**: Full support for ComfyUI-style workflows and nodes
- **Universal Model Support**: Works with any model format (.ckpt, .safetensors, .gguf, .pt)
- **Python Bridge**: Seamless integration between Electron/Node.js and Python ML runtime
- **Real-time Updates**: WebSocket-based progress tracking and live previews

## Project Structure

```
promptforge/
├── src/
│   ├── main/                 # Electron main process
│   │   ├── main.js          # Main entry point
│   │   ├── pythonBridge.js  # Python process manager
│   │   └── preload.js       # IPC preload script
│   ├── python/              # Python ML runtime
│   │   └── runtime.py       # Python execution engine
│   └── renderer/            # React frontend
│       ├── components/      # React components
│       ├── services/        # API services
│       ├── utils/           # Utility functions
│       ├── styles/          # CSS styles
│       ├── App.jsx          # Main app component
│       ├── main.jsx         # React entry point
│       └── index.html       # HTML template
├── package.json             # Node dependencies
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind CSS config
└── README.md               # This file
```

## Installation

1. Install Node.js dependencies:
```bash
npm install
```

2. Install Python dependencies:
```bash
pip install torch diffusers transformers
```

## Development

Start the development server:
```bash
npm run dev
```

This will start:
- Vite dev server on port 5173
- Electron app with hot reload
- Express backend on port 3000
- WebSocket server on port 3001

## Building

Build for your platform:
```bash
npm run build        # Build for current platform
npm run build:win    # Build for Windows
npm run build:mac    # Build for macOS
npm run build:linux  # Build for Linux
```

## Architecture

### Electron Main Process
- Manages application lifecycle
- Spawns Python processes for ML workloads
- Hosts Express server for API endpoints
- Manages WebSocket connections for real-time updates

### Python Runtime
- Handles model loading and inference
- Executes ComfyUI-compatible workflows
- Communicates with Node.js via JSON over stdin/stdout

### React Frontend
- Simple Mode: Midjourney-style prompt interface
- Advanced Mode: ReactFlow-based workflow editor
- Real-time progress updates via WebSocket

## Requirements

- Node.js 18+
- Python 3.10+
- CUDA-capable GPU (recommended)
- 8GB+ RAM
- 10GB+ disk space for models

## License

MIT
