/**
 * Production Security Hardening
 * Implements security best practices for production deployment
 */

import { app, session, BrowserWindow } from 'electron';
import log from 'electron-log';
import path from 'path';

export class ProductionSecurity {
  constructor() {
    this.securityPolicies = {
      csp: this.getContentSecurityPolicy(),
      permissions: this.getPermissionsPolicy()
    };
  }

  /**
   * Initialize security hardening
   */
  initialize() {
    log.info('Initializing production security');

    // Setup Content Security Policy
    this.setupCSP();

    // Setup permissions policy
    this.setupPermissions();

    // Setup secure session
    this.setupSecureSession();

    // Setup window security
    this.setupWindowSecurity();

    // Setup protocol security
    this.setupProtocolSecurity();

    // Disable insecure features
    this.disableInsecureFeatures();
  }

  /**
   * Get Content Security Policy
   */
  getContentSecurityPolicy() {
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.huggingface.co https://api.openai.com https://api.anthropic.com",
      "media-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests"
    ].join('; ');
  }

  /**
   * Get Permissions Policy
   */
  getPermissionsPolicy() {
    return {
      camera: false,
      microphone: false,
      geolocation: false,
      notifications: true,
      midi: false,
      usb: false,
      serial: false
    };
  }

  /**
   * Setup Content Security Policy
   */
  setupCSP() {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [this.securityPolicies.csp]
        }
      });
    });

    log.info('Content Security Policy configured');
  }

  /**
   * Setup permissions policy
   */
  setupPermissions() {
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
      const allowed = this.securityPolicies.permissions[permission];
      
      if (allowed === undefined) {
        log.warn(`Unknown permission requested: ${permission}`);
        callback(false);
      } else {
        log.info(`Permission ${permission}: ${allowed ? 'granted' : 'denied'}`);
        callback(allowed);
      }
    });

    log.info('Permissions policy configured');
  }

  /**
   * Setup secure session
   */
  setupSecureSession() {
    // Clear cache on startup in production
    if (process.env.NODE_ENV === 'production') {
      session.defaultSession.clearCache();
    }

    // Setup secure cookies
    session.defaultSession.cookies.on('changed', (event, cookie, cause, removed) => {
      if (!removed && !cookie.secure && process.env.NODE_ENV === 'production') {
        log.warn('Insecure cookie detected:', cookie.name);
      }
    });

    // Block insecure content
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      const url = new URL(details.url);
      
      // Block non-HTTPS requests in production (except localhost)
      if (process.env.NODE_ENV === 'production' && 
          url.protocol === 'http:' && 
          !url.hostname.includes('localhost') &&
          !url.hostname.includes('127.0.0.1')) {
        log.warn('Blocked insecure request:', details.url);
        callback({ cancel: true });
      } else {
        callback({ cancel: false });
      }
    });

    log.info('Secure session configured');
  }

  /**
   * Setup window security
   */
  setupWindowSecurity() {
    app.on('web-contents-created', (event, contents) => {
      // Disable navigation to external URLs
      contents.on('will-navigate', (event, navigationUrl) => {
        const parsedUrl = new URL(navigationUrl);
        
        // Only allow navigation within the app
        if (parsedUrl.protocol !== 'file:' && 
            !parsedUrl.hostname.includes('localhost')) {
          log.warn('Blocked navigation to:', navigationUrl);
          event.preventDefault();
        }
      });

      // Disable opening new windows
      contents.setWindowOpenHandler(({ url }) => {
        log.warn('Blocked window.open to:', url);
        return { action: 'deny' };
      });

      // Disable remote module
      contents.on('remote-require', (event) => {
        event.preventDefault();
      });

      // Disable remote getGlobal
      contents.on('remote-get-global', (event) => {
        event.preventDefault();
      });
    });

    log.info('Window security configured');
  }

  /**
   * Setup protocol security
   */
  setupProtocolSecurity() {
    // Only allow specific protocols
    const allowedProtocols = ['file:', 'http:', 'https:', 'data:', 'blob:'];

    app.on('web-contents-created', (event, contents) => {
      contents.on('will-navigate', (event, url) => {
        const protocol = new URL(url).protocol;
        
        if (!allowedProtocols.includes(protocol)) {
          log.warn('Blocked navigation to unsupported protocol:', protocol);
          event.preventDefault();
        }
      });
    });

    log.info('Protocol security configured');
  }

  /**
   * Disable insecure features
   */
  disableInsecureFeatures() {
    // Disable eval
    app.on('web-contents-created', (event, contents) => {
      contents.on('did-finish-load', () => {
        contents.executeJavaScript(`
          delete window.eval;
          delete window.Function;
        `).catch(err => {
          log.error('Failed to disable eval:', err);
        });
      });
    });

    log.info('Insecure features disabled');
  }

  /**
   * Get secure BrowserWindow options
   */
  getSecureWindowOptions() {
    return {
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        experimentalFeatures: false,
        enableBlinkFeatures: '',
        disableBlinkFeatures: 'Auxclick',
        preload: path.join(__dirname, '../preload/preload.js')
      }
    };
  }

  /**
   * Validate IPC message
   */
  validateIPCMessage(channel, data) {
    // Whitelist of allowed IPC channels
    const allowedChannels = [
      'workflow:execute',
      'workflow:save',
      'workflow:load',
      'model:download',
      'model:list',
      'settings:get',
      'settings:set',
      'generation:start',
      'generation:cancel'
    ];

    if (!allowedChannels.includes(channel)) {
      log.warn('Blocked IPC message to unauthorized channel:', channel);
      return false;
    }

    // Validate data structure
    if (data && typeof data === 'object') {
      // Check for prototype pollution
      if (data.__proto__ || data.constructor || data.prototype) {
        log.warn('Blocked potentially malicious IPC data');
        return false;
      }
    }

    return true;
  }

  /**
   * Sanitize file path
   */
  sanitizeFilePath(filePath) {
    // Normalize path
    const normalized = path.normalize(filePath);

    // Check for path traversal
    if (normalized.includes('..')) {
      log.warn('Blocked path traversal attempt:', filePath);
      return null;
    }

    // Ensure path is within allowed directories
    const allowedDirs = [
      app.getPath('userData'),
      app.getPath('temp'),
      path.join(app.getPath('home'), 'PromptForge')
    ];

    const isAllowed = allowedDirs.some(dir => 
      normalized.startsWith(path.normalize(dir))
    );

    if (!isAllowed) {
      log.warn('Blocked access to unauthorized path:', filePath);
      return null;
    }

    return normalized;
  }

  /**
   * Validate API key
   */
  validateAPIKey(key) {
    if (!key || typeof key !== 'string') {
      return false;
    }

    // Check length
    if (key.length < 20 || key.length > 200) {
      return false;
    }

    // Check for suspicious patterns
    const suspiciousPatterns = [
      /<script>/i,
      /javascript:/i,
      /on\w+=/i,
      /../
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(key)) {
        log.warn('API key contains suspicious pattern');
        return false;
      }
    }

    return true;
  }

  /**
   * Generate security report
   */
  generateSecurityReport() {
    return {
      timestamp: new Date().toISOString(),
      version: app.getVersion(),
      platform: process.platform,
      nodeVersion: process.versions.node,
      electronVersion: process.versions.electron,
      security: {
        csp: this.securityPolicies.csp,
        permissions: this.securityPolicies.permissions,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true
      },
      recommendations: this.getSecurityRecommendations()
    };
  }

  /**
   * Get security recommendations
   */
  getSecurityRecommendations() {
    const recommendations = [];

    // Check if running in development mode
    if (process.env.NODE_ENV !== 'production') {
      recommendations.push({
        level: 'warning',
        message: 'Application is running in development mode'
      });
    }

    // Check Electron version
    const electronVersion = parseInt(process.versions.electron.split('.')[0]);
    if (electronVersion < 27) {
      recommendations.push({
        level: 'critical',
        message: 'Electron version is outdated. Update to latest version.'
      });
    }

    return recommendations;
  }
}

export default ProductionSecurity;
