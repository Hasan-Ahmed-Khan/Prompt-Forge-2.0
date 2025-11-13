/**
 * Electron Builder Configuration
 * Cross-platform installer configuration for Windows, macOS, and Linux
 */

const path = require('path');

module.exports = {
  appId: 'com.promptforge.app',
  productName: 'PromptForge',
  copyright: 'Copyright © 2024 PromptForge Team',
  
  directories: {
    output: 'dist',
    buildResources: 'build-resources'
  },
  
  files: [
    'src/main/**/*',
    'build/**/*',
    'node_modules/**/*',
    'package.json',
    '!node_modules/*/{CHANGELOG.md,README.md,README,readme.md,readme}',
    '!node_modules/*/{test,__tests__,tests,powered-test,example,examples}',
    '!node_modules/*.d.ts',
    '!node_modules/.bin',
    '!**/*.{iml,o,hprof,orig,pyc,pyo,rbc,swp,csproj,sln,xproj}',
    '!.editorconfig',
    '!**/._*',
    '!**/{.DS_Store,.git,.hg,.svn,CVS,RCS,SCCS,.gitignore,.gitattributes}',
    '!**/{__pycache__,thumbs.db,.flowconfig,.idea,.vs,.nyc_output}',
    '!**/{appveyor.yml,.travis.yml,circle.yml}',
    '!**/{npm-debug.log,yarn.lock,.yarn-integrity,.yarn-metadata.json}'
  ],
  
  extraResources: [
    {
      from: 'python-env',
      to: 'python-env',
      filter: ['**/*']
    },
    {
      from: 'models',
      to: 'models',
      filter: ['**/*']
    }
  ],
  
  // Windows Configuration
  win: {
    target: [
      {
        target: 'nsis',
        arch: ['x64', 'arm64']
      },
      {
        target: 'portable',
        arch: ['x64']
      }
    ],
    icon: 'build-resources/icon.ico',
    artifactName: '${productName}-${version}-${arch}-Setup.${ext}',
    publisherName: 'PromptForge Team',
    verifyUpdateCodeSignature: false,
    requestedExecutionLevel: 'asInvoker',
    signAndEditExecutable: true,
    signDlls: false
  },
  
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    allowElevation: true,
    installerIcon: 'build-resources/icon.ico',
    uninstallerIcon: 'build-resources/icon.ico',
    installerHeaderIcon: 'build-resources/icon.ico',
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'PromptForge',
    include: 'build-config/installer.nsh',
    perMachine: false,
    deleteAppDataOnUninstall: false,
    runAfterFinish: true,
    menuCategory: true,
    artifactName: '${productName}-${version}-${arch}-Setup.${ext}',
    license: 'LICENSE',
    warningsAsErrors: false
  },
  
  portable: {
    artifactName: '${productName}-${version}-${arch}-Portable.${ext}'
  },
  
  // macOS Configuration
  mac: {
    target: [
      {
        target: 'dmg',
        arch: ['x64', 'arm64', 'universal']
      },
      {
        target: 'zip',
        arch: ['x64', 'arm64', 'universal']
      }
    ],
    icon: 'build-resources/icon.icns',
    category: 'public.app-category.graphics-design',
    artifactName: '${productName}-${version}-${arch}.${ext}',
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build-config/entitlements.mac.plist',
    entitlementsInherit: 'build-config/entitlements.mac.plist',
    provisioningProfile: 'build-config/embedded.provisionprofile',
    type: 'distribution',
    minimumSystemVersion: '10.15.0',
    darkModeSupport: true,
    extendInfo: {
      NSCameraUsageDescription: 'PromptForge needs camera access for image input features.',
      NSMicrophoneUsageDescription: 'PromptForge needs microphone access for audio generation features.',
      NSDocumentsFolderUsageDescription: 'PromptForge needs access to save generated content.',
      NSDownloadsFolderUsageDescription: 'PromptForge needs access to save downloaded models.'
    }
  },
  
  dmg: {
    contents: [
      {
        x: 130,
        y: 220
      },
      {
        x: 410,
        y: 220,
        type: 'link',
        path: '/Applications'
      }
    ],
    title: '${productName} ${version}',
    icon: 'build-resources/icon.icns',
    iconSize: 128,
    window: {
      width: 540,
      height: 380
    },
    backgroundColor: '#1a1a1a',
    artifactName: '${productName}-${version}-${arch}.${ext}'
  },
  
  // Linux Configuration
  linux: {
    target: [
      {
        target: 'AppImage',
        arch: ['x64', 'arm64']
      },
      {
        target: 'deb',
        arch: ['x64', 'arm64']
      },
      {
        target: 'rpm',
        arch: ['x64', 'arm64']
      },
      {
        target: 'snap',
        arch: ['x64']
      }
    ],
    icon: 'build-resources/icons',
    category: 'Graphics',
    artifactName: '${productName}-${version}-${arch}.${ext}',
    synopsis: 'Comprehensive AI content generation application',
    description: 'PromptForge is a comprehensive AI content generation application with ComfyUI-compatible workflow editor, supporting image, video, text, and audio generation.',
    desktop: {
      Name: 'PromptForge',
      Comment: 'AI Content Generation',
      GenericName: 'AI Content Generator',
      Keywords: 'AI;StableDiffusion;ComfyUI;ImageGeneration;VideoGeneration',
      Categories: 'Graphics;Photography;AudioVideo',
      StartupWMClass: 'PromptForge',
      MimeType: 'application/x-promptforge-workflow;application/json'
    },
    executableArgs: ['--no-sandbox']
  },
  
  appImage: {
    artifactName: '${productName}-${version}-${arch}.${ext}',
    license: 'LICENSE'
  },
  
  deb: {
    depends: [
      'gconf2',
      'gconf-service',
      'libnotify4',
      'libappindicator1',
      'libxtst6',
      'libnss3',
      'python3',
      'python3-pip',
      'python3-venv'
    ],
    recommends: [
      'nvidia-cuda-toolkit',
      'nvidia-driver'
    ],
    artifactName: '${productName}-${version}-${arch}.${ext}',
    priority: 'optional',
    afterInstall: 'build-config/linux-after-install.sh',
    afterRemove: 'build-config/linux-after-remove.sh'
  },
  
  rpm: {
    depends: [
      'libnotify',
      'libappindicator',
      'libXtst',
      'nss',
      'python3',
      'python3-pip'
    ],
    artifactName: '${productName}-${version}-${arch}.${ext}',
    license: 'MIT',
    afterInstall: 'build-config/linux-after-install.sh',
    afterRemove: 'build-config/linux-after-remove.sh'
  },
  
  snap: {
    confinement: 'classic',
    grade: 'stable',
    summary: 'AI Content Generation Application',
    artifactName: '${productName}-${version}-${arch}.${ext}',
    plugs: [
      'home',
      'network',
      'network-bind',
      'removable-media',
      'desktop',
      'desktop-legacy',
      'x11',
      'unity7',
      'browser-support',
      'pulseaudio',
      'opengl',
      'camera'
    ]
  },
  
  // Publish Configuration
  publish: {
    provider: 'github',
    owner: 'promptforge',
    repo: 'promptforge',
    releaseType: 'release'
  },
  
  // Compression
  compression: 'maximum',
  
  // Asar Configuration
  asar: true,
  asarUnpack: [
    '**/node_modules/better-sqlite3/**/*',
    '**/node_modules/keytar/**/*',
    '**/python-env/**/*'
  ],
  
  // Protocol
  protocols: [
    {
      name: 'PromptForge Protocol',
      schemes: ['promptforge']
    }
  ]
};
