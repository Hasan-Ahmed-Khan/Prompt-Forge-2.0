# PromptForge Project Structure

## Overview
This document describes the enhanced project structure for the dual-mode architecture with Electron + React + Python integration.

## Directory Structure

```
promptforge/
├── .kiro/                          # Kiro specs and configuration
│   └── specs/
│       └── universal-model-support/
├── src/
│   ├── main/                       # Electron Main Process
│   │   ├── main.js                # Application entry point
│   │   ├── pythonBridge.js        # Python process manager
│   │   ├── preload.js             # IPC preload script
│   │   └── config.js              # Application configuration
│   │
│   ├── python/                     # Python ML Runtime
│   │   ├── runtime.py             # Python execution engine
│   │   └── requirements.txt       # Python dependencies
│   │
│   ├── renderer/                   # React Frontend
│   │   ├── components/            # React components
│   │   │   ├── SimpleInterface.jsx
│   │   │   └── WorkflowEditor.jsx
│   │   ├── hooks/                 # Custom React hooks
│   │   │   └── useWorkflow.js
│   │   ├── services/              # API services
│   │   │   └── api.js
│   │   ├── styles/                # CSS styles
│   │   │   └── index.css
│   │   ├── utils/                 # Utility functions
│   │   │   └── workflowUtils.js
│   │   ├── App.jsx                # Main app component
│   │   ├── main.jsx               # React entry point
│   │   └── index.html             # HTML template
│   │
│   └── test/                       # Test files
│       ├── setup.js               # Test setup
│       └── workflowUtils.test.js  # Unit tests
│
├── .env.example                    # Environment variables template
├── .eslintrc.json                 # ESLint configuration
├── .gitignore                     # Git ignore rules
├── package.json                   # Node.js dependencies
├── postcss.config.js              # PostCSS configuration
├── README.md                      # Project documentation
├── tailwind.config.js             # Tailwind CSS configuration
├── vite.config.js                 # Vite build configuration
└── vitest.config.js               # Vitest test configuration
```

## Key Components

### Electron Main Process (`src/main/`)
- **main.js**: Initializes Electron app, Express server, WebSocket server, and Python bridge
- **pythonBridge.js**: Manages Python child processes and IPC communication
- **preload.js**: Secure bridge between main and renderer processes
- **config.js**: Centralized configuration for paths, ports, and defaults

### Python Runtime (`src/python/`)
- **runtime.py**: Python ML execution engine that handles workflow execution
- **requirements.txt**: Python package dependencies (PyTorch, Diffusers, etc.)

### React Frontend (`src/renderer/`)
- **App.jsx**: Main application component with mode switching
- **components/**: UI components for Simple and Advanced modes
- **hooks/**: Custom React hooks for workflow management
- **services/**: API service layer for backend communication
- **utils/**: Utility functions for workflow conversion and validation

## Communication Flow

```
React Frontend (Renderer)
    ↕ (IPC via preload.js)
Electron Main Process
    ↕ (Express API + WebSocket)
Node.js Backend
    ↕ (JSON over stdin/stdout)
Python Runtime
```

## Build System

- **Vite**: Fast development server and production builds for React
- **Electron Builder**: Cross-platform application packaging
- **Tailwind CSS**: Utility-first CSS framework
- **Vitest**: Fast unit testing framework

## Configuration Files

- **vite.config.js**: React build configuration with path aliases
- **tailwind.config.js**: Tailwind CSS theme and content paths
- **postcss.config.js**: PostCSS plugins (Tailwind + Autoprefixer)
- **vitest.config.js**: Test environment configuration
- **.eslintrc.json**: Code linting rules

## Development Workflow

1. Install dependencies: `npm install`
2. Start development: `npm run dev`
   - Vite dev server: http://localhost:5173
   - Express API: http://localhost:3000
   - WebSocket: ws://localhost:3001
3. Run tests: `npm test`
4. Build application: `npm run build`

## Next Steps

After setting up the structure, the following tasks should be implemented:
1. Core model management system (Task 2)
2. ComfyUI-compatible workflow engine (Task 3)
3. Prompt-to-workflow translation system (Task 4)
4. Enhanced UI components (Tasks 5-6)
5. Resource management and optimization (Task 7)
