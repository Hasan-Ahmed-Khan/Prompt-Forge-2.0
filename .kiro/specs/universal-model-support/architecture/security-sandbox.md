# Security and Sandbox Model

## Overview

This document defines the comprehensive security architecture for PromptForge, including Python execution isolation, code execution restrictions, cloud GPU security, workflow sandboxing, permission systems, API key management, node validation, audit logging, and secure updates.

---

## Python Execution Isolation

### Separate Process Architecture

```typescript
class PythonExecutor {
  private workers: Map<string, ChildProcess>;
  private maxWorkers: number = 4;
  
  async executeInIsolation(
    code: string,
    permissions: SecurityPermissions
  ): Promise<ExecutionResult> {
    // Create isolated worker process
    const worker = this.createWorker(permissions);
    
    try {
      // Send code to worker
      const result = await this.sendToWorker(worker, {
        type: 'execute',
        code: code,
        permissions: permissions
      });
      
      return result;
    } finally {
      // Cleanup worker
      await this.terminateWorker(worker);
    }
  }
  
  private createWorker(permissions: SecurityPermissions): ChildProcess {
    const worker = spawn('python', [
      '-m', 'promptforge.sandbox',
      '--permissions', JSON.stringify(permissions)
    ], {
      stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
      env: this.buildRestrictedEnv(permissions),
      // Run as restricted user (Unix)
      uid: this.getRestrictedUid(),
      gid: this.getRestrictedGid()
    });
    
    // Set resource limits
    this.setResourceLimits(worker);
    
    return worker;
  }
  
  private buildRestrictedEnv(permissions: SecurityPermissions): NodeJS.ProcessEnv {
    // Start with minimal environment
    const env: NodeJS.ProcessEnv = {
      PATH: '/usr/bin:/bin',
      HOME: '/tmp/promptforge-sandbox',
      PYTHONPATH: this.getSandboxPythonPath()
    };
    
    // Add allowed environment variables
    for (const key of permissions.system.environment) {
      if (process.env[key]) {
        env[key] = process.env[key];
      }
    }
    
    return env;
  }
  
  private setResourceLimits(worker: ChildProcess): void {
    // Memory limit (1GB)
    worker.send({
      type: 'set_limit',
      resource: 'memory',
      value: 1024 * 1024 * 1024
    });
    
    // CPU time limit (60 seconds)
    worker.send({
      type: 'set_limit',
      resource: 'cpu_time',
      value: 60
    });
    
    // File descriptor limit
    worker.send({
      type: 'set_limit',
      resource: 'nofile',
      value: 100
    });
  }
}
```

### Python Sandbox Worker

```python
# promptforge/sandbox/__main__.py
import sys
import json
import resource
import os
from pathlib import Path

class SandboxWorker:
    def __init__(self, permissions: dict):
        self.permissions = permissions
        self.setup_sandbox()
    
    def setup_sandbox(self):
        """Configure sandbox environment"""
        # Set resource limits
        self.set_resource_limits()
        
        # Restrict file system access
        self.setup_filesystem_restrictions()
        
        # Configure import restrictions
        self.setup_import_restrictions()
    
    def set_resource_limits(self):
        """Apply resource limits"""
        # Memory limit
        memory_limit = self.permissions.get('resources', {}).get('maxMemory', 1024)
        memory_bytes = memory_limit * 1024 * 1024
        resource.setrlimit(resource.RLIMIT_AS, (memory_bytes, memory_bytes))
        
        # CPU time limit
        cpu_limit = self.permissions.get('resources', {}).get('maxCPUTime', 60)
        resource.setrlimit(resource.RLIMIT_CPU, (cpu_limit, cpu_limit))
        
        # File size limit
        file_limit = self.permissions.get('resources', {}).get('maxFileSize', 100)
        file_bytes = file_limit * 1024 * 1024
        resource.setrlimit(resource.RLIMIT_FSIZE, (file_bytes, file_bytes))
    
    def setup_filesystem_restrictions(self):
        """Restrict file system access"""
        # Change to sandbox directory
        sandbox_dir = Path('/tmp/promptforge-sandbox')
        sandbox_dir.mkdir(exist_ok=True)
        os.chdir(sandbox_dir)
        
        # On Unix, use chroot for stronger isolation
        if hasattr(os, 'chroot'):
            try:
                os.chroot(str(sandbox_dir))
            except PermissionError:
                pass  # Requires root, skip if not available
    
    def setup_import_restrictions(self):
        """Configure import restrictions"""
        import builtins
        
        # Save original __import__
        original_import = builtins.__import__
        
        # Whitelist of allowed modules
        allowed_modules = {
            'numpy', 'torch', 'PIL', 'cv2', 'scipy',
            'math', 'random', 'json', 'typing', 'collections'
        }
        
        # Add custom allowed modules from permissions
        if 'imports' in self.permissions:
            allowed_modules.update(self.permissions['imports'])
        
        def restricted_import(name, *args, **kwargs):
            # Check if module is allowed
            base_module = name.split('.')[0]
            if base_module not in allowed_modules:
                raise ImportError(f"Import of '{name}' is not allowed in sandbox")
            
            return original_import(name, *args, **kwargs)
        
        # Replace __import__
        builtins.__import__ = restricted_import
    
    def execute(self, code: str) -> dict:
        """Execute code in sandbox"""
        try:
            # Create restricted globals
            restricted_globals = self.create_restricted_globals()
            
            # Execute code
            exec(code, restricted_globals)
            
            return {
                'status': 'success',
                'result': restricted_globals.get('result')
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e),
                'type': type(e).__name__
            }
    
    def create_restricted_globals(self) -> dict:
        """Create restricted global namespace"""
        import builtins
        
        # Start with safe builtins
        safe_builtins = {
            'abs', 'all', 'any', 'bin', 'bool', 'bytes', 'chr',
            'dict', 'enumerate', 'filter', 'float', 'format',
            'int', 'isinstance', 'len', 'list', 'map', 'max',
            'min', 'range', 'repr', 'round', 'set', 'slice',
            'sorted', 'str', 'sum', 'tuple', 'type', 'zip'
        }
        
        restricted_globals = {
            '__builtins__': {
                name: getattr(builtins, name)
                for name in safe_builtins
            }
        }
        
        # Add safe file operations
        restricted_globals['open'] = self.safe_open
        
        return restricted_globals
    
    def safe_open(self, path, mode='r', *args, **kwargs):
        """Restricted file access"""
        path = Path(path).resolve()
        
        # Check read permissions
        if 'r' in mode:
            if not self.check_read_permission(path):
                raise PermissionError(f"Read access denied: {path}")
        
        # Check write permissions
        if any(m in mode for m in ['w', 'a', 'x']):
            if not self.check_write_permission(path):
                raise PermissionError(f"Write access denied: {path}")
        
        return open(path, mode, *args, **kwargs)
    
    def check_read_permission(self, path: Path) -> bool:
        """Check if path is in allowed read locations"""
        allowed_paths = self.permissions.get('filesystem', {}).get('read', [])
        return any(
            path.is_relative_to(Path(p).resolve())
            for p in allowed_paths
        )
    
    def check_write_permission(self, path: Path) -> bool:
        """Check if path is in allowed write locations"""
        allowed_paths = self.permissions.get('filesystem', {}).get('write', [])
        return any(
            path.is_relative_to(Path(p).resolve())
            for p in allowed_paths
        )

if __name__ == '__main__':
    # Read permissions from command line
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--permissions', type=str, required=True)
    args = parser.parse_args()
    
    permissions = json.loads(args.permissions)
    worker = SandboxWorker(permissions)
    
    # Listen for commands
    while True:
        line = sys.stdin.readline()
        if not line:
            break
        
        command = json.loads(line)
        
        if command['type'] == 'execute':
            result = worker.execute(command['code'])
            print(json.dumps(result))
            sys.stdout.flush()
```

---

## Code Execution Restrictions


### Whitelist System

```python
class CodeRestrictions:
    # Allowed imports
    ALLOWED_IMPORTS = {
        # Scientific computing
        'numpy', 'scipy', 'pandas',
        # Machine learning
        'torch', 'tensorflow', 'transformers', 'diffusers',
        # Image processing
        'PIL', 'cv2', 'skimage',
        # Standard library (safe subset)
        'math', 'random', 'json', 'typing', 'collections',
        'itertools', 'functools', 'operator', 'datetime'
    }
    
    # Forbidden functions
    FORBIDDEN_FUNCTIONS = {
        'eval', 'exec', 'compile', '__import__',
        'open', 'input', 'raw_input',
        'execfile', 'reload'
    }
    
    # Forbidden modules
    FORBIDDEN_MODULES = {
        'os', 'sys', 'subprocess', 'socket', 'urllib',
        'requests', 'http', 'ftplib', 'telnetlib',
        'pickle', 'shelve', 'marshal', 'imp'
    }
    
    # Allowed system calls (Unix)
    ALLOWED_SYSCALLS = {
        'read', 'write', 'open', 'close', 'stat',
        'fstat', 'lstat', 'mmap', 'munmap',
        'brk', 'sbrk', 'getpid', 'gettid'
    }
    
    @staticmethod
    def validate_code(code: str) -> ValidationResult:
        """Validate code against restrictions"""
        issues = []
        
        # Check for forbidden functions
        for func in CodeRestrictions.FORBIDDEN_FUNCTIONS:
            if func in code:
                issues.append(f"Forbidden function: {func}")
        
        # Check for forbidden modules
        import ast
        try:
            tree = ast.parse(code)
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        if alias.name in CodeRestrictions.FORBIDDEN_MODULES:
                            issues.append(f"Forbidden module: {alias.name}")
                elif isinstance(node, ast.ImportFrom):
                    if node.module in CodeRestrictions.FORBIDDEN_MODULES:
                        issues.append(f"Forbidden module: {node.module}")
        except SyntaxError as e:
            issues.append(f"Syntax error: {e}")
        
        return ValidationResult(
            valid=len(issues) == 0,
            issues=issues
        )
```

### Syscall Filtering (Linux)

```python
import seccomp

class SyscallFilter:
    """Filter system calls using seccomp"""
    
    @staticmethod
    def apply_filter():
        """Apply syscall filter to current process"""
        # Create filter
        f = seccomp.SyscallFilter(defaction=seccomp.KILL)
        
        # Allow safe syscalls
        safe_syscalls = [
            'read', 'write', 'open', 'close', 'stat', 'fstat',
            'lstat', 'poll', 'lseek', 'mmap', 'mprotect', 'munmap',
            'brk', 'rt_sigaction', 'rt_sigprocmask', 'ioctl',
            'access', 'pipe', 'select', 'sched_yield', 'mremap',
            'dup', 'dup2', 'getpid', 'clone', 'fork', 'vfork',
            'execve', 'exit', 'wait4', 'kill', 'uname', 'fcntl',
            'getcwd', 'chdir', 'rename', 'mkdir', 'rmdir', 'link',
            'unlink', 'readlink', 'chmod', 'fchmod', 'chown',
            'getuid', 'getgid', 'geteuid', 'getegid', 'getppid'
        ]
        
        for syscall in safe_syscalls:
            try:
                f.add_rule(seccomp.ALLOW, syscall)
            except:
                pass  # Syscall not available on this platform
        
        # Load filter
        f.load()
```

---

## Cloud GPU Security

### Encrypted Communication

```typescript
class CloudGPUClient {
  private apiKey: string;
  private encryptionKey: Buffer;
  
  async submitJob(workflow: Workflow): Promise<JobResult> {
    // Encrypt workflow
    const encryptedWorkflow = await this.encrypt(
      JSON.stringify(workflow),
      this.encryptionKey
    );
    
    // Sign request
    const signature = await this.sign(encryptedWorkflow, this.apiKey);
    
    // Submit to cloud
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'X-Signature': signature,
        'Content-Type': 'application/octet-stream'
      },
      body: encryptedWorkflow
    });
    
    // Decrypt response
    const encryptedResult = await response.arrayBuffer();
    const result = await this.decrypt(encryptedResult, this.encryptionKey);
    
    return JSON.parse(result);
  }
  
  private async encrypt(data: string, key: Buffer): Promise<Buffer> {
    const crypto = require('crypto');
    
    // Generate IV
    const iv = crypto.randomBytes(16);
    
    // Create cipher
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    
    // Encrypt
    const encrypted = Buffer.concat([
      cipher.update(data, 'utf8'),
      cipher.final()
    ]);
    
    // Get auth tag
    const authTag = cipher.getAuthTag();
    
    // Combine IV + authTag + encrypted
    return Buffer.concat([iv, authTag, encrypted]);
  }
  
  private async decrypt(data: Buffer, key: Buffer): Promise<string> {
    const crypto = require('crypto');
    
    // Extract components
    const iv = data.slice(0, 16);
    const authTag = data.slice(16, 32);
    const encrypted = data.slice(32);
    
    // Create decipher
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    
    // Decrypt
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);
    
    return decrypted.toString('utf8');
  }
  
  private async sign(data: Buffer, apiKey: string): Promise<string> {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', apiKey);
    hmac.update(data);
    return hmac.digest('hex');
  }
}
```

### Secure Code Execution Environment

```python
class CloudExecutionEnvironment:
    """Secure execution environment for cloud GPU"""
    
    def __init__(self):
        self.container_runtime = 'docker'  # or 'podman'
        self.base_image = 'promptforge/executor:latest'
    
    async def execute_workflow(
        self,
        workflow: dict,
        user_id: str
    ) -> ExecutionResult:
        # Create isolated container
        container = await self.create_container(user_id)
        
        try:
            # Copy workflow to container
            await self.copy_to_container(container, workflow)
            
            # Execute in container
            result = await self.run_in_container(container, workflow)
            
            # Copy results back
            outputs = await self.copy_from_container(container, result)
            
            return ExecutionResult(
                status='success',
                outputs=outputs
            )
        finally:
            # Cleanup container
            await self.destroy_container(container)
    
    async def create_container(self, user_id: str) -> Container:
        """Create isolated Docker container"""
        return await docker.containers.create(
            image=self.base_image,
            name=f'pf-exec-{user_id}-{uuid.uuid4()}',
            detach=True,
            network_mode='none',  # No network access
            mem_limit='16g',
            cpus=4,
            security_opt=['no-new-privileges'],
            cap_drop=['ALL'],
            read_only=True,
            tmpfs={'/tmp': 'size=1g,mode=1777'}
        )
```

---

## Workflow Sandboxing

### Isolated Execution

```typescript
class WorkflowSandbox {
  async executeWorkflow(
    workflow: Workflow,
    trustLevel: TrustLevel
  ): Promise<ExecutionResult> {
    // Determine sandbox level based on trust
    const sandboxConfig = this.getSandboxConfig(trustLevel);
    
    // Create sandbox
    const sandbox = await this.createSandbox(sandboxConfig);
    
    try {
      // Validate workflow
      await this.validateWorkflow(workflow, sandboxConfig);
      
      // Execute in sandbox
      const result = await sandbox.execute(workflow);
      
      return result;
    } finally {
      // Cleanup sandbox
      await sandbox.destroy();
    }
  }
  
  private getSandboxConfig(trustLevel: TrustLevel): SandboxConfig {
    switch (trustLevel) {
      case 'trusted':
        return {
          resourceLimits: {
            memory: 16 * 1024,  // 16GB
            cpuTime: 600,       // 10 minutes
            fileSize: 1024      // 1GB
          },
          permissions: {
            filesystem: {
              read: ['/models', '/input', '/cache'],
              write: ['/output', '/cache']
            },
            network: { allowed: false },
            system: { subprocess: false }
          }
        };
      
      case 'community':
        return {
          resourceLimits: {
            memory: 8 * 1024,   // 8GB
            cpuTime: 300,       // 5 minutes
            fileSize: 512       // 512MB
          },
          permissions: {
            filesystem: {
              read: ['/models', '/input'],
              write: ['/output']
            },
            network: { allowed: false },
            system: { subprocess: false }
          }
        };
      
      case 'untrusted':
        return {
          resourceLimits: {
            memory: 4 * 1024,   // 4GB
            cpuTime: 120,       // 2 minutes
            fileSize: 256       // 256MB
          },
          permissions: {
            filesystem: {
              read: ['/input'],
              write: ['/output']
            },
            network: { allowed: false },
            system: { subprocess: false }
          }
        };
    }
  }
}
```

### Resource Limits

```typescript
interface ResourceLimits {
  memory: number;      // MB
  cpuTime: number;     // seconds
  fileSize: number;    // MB
  diskSpace: number;   // MB
  processes: number;   // max concurrent processes
  fileDescriptors: number;
}

class ResourceMonitor {
  private limits: ResourceLimits;
  private usage: ResourceUsage;
  
  async monitor(process: ChildProcess): Promise<void> {
    const interval = setInterval(async () => {
      const usage = await this.getUsage(process);
      
      // Check memory limit
      if (usage.memory > this.limits.memory * 1024 * 1024) {
        await this.terminate(process, 'Memory limit exceeded');
      }
      
      // Check CPU time limit
      if (usage.cpuTime > this.limits.cpuTime) {
        await this.terminate(process, 'CPU time limit exceeded');
      }
      
      // Check disk space
      if (usage.diskSpace > this.limits.diskSpace * 1024 * 1024) {
        await this.terminate(process, 'Disk space limit exceeded');
      }
    }, 1000);
    
    process.on('exit', () => clearInterval(interval));
  }
}
```

---

## Permission System

### Granular Permissions

```typescript
interface SecurityPermissions {
  filesystem: {
    read: string[];      // Allowed read paths
    write: string[];     // Allowed write paths
    execute: string[];   // Allowed execute paths
  };
  
  network: {
    allowed: boolean;
    domains?: string[];  // Whitelist
    ports?: number[];    // Allowed ports
  };
  
  system: {
    subprocess: boolean;
    environment: string[];  // Allowed env vars
    nativeModules: boolean;
  };
  
  resources: {
    maxMemory: number;
    maxCPUTime: number;
    maxFileSize: number;
    maxDiskSpace: number;
  };
  
  capabilities: {
    modelLoading: boolean;
    imageGeneration: boolean;
    videoGeneration: boolean;
    audioGeneration: boolean;
    textGeneration: boolean;
  };
}

class PermissionManager {
  async checkPermission(
    userId: string,
    resource: string,
    action: string
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    return this.hasPermission(permissions, resource, action);
  }
  
  async requestPermission(
    userId: string,
    resource: string,
    action: string,
    reason: string
  ): Promise<boolean> {
    // Show permission dialog
    const granted = await this.showPermissionDialog({
      user: userId,
      resource: resource,
      action: action,
      reason: reason
    });
    
    if (granted) {
      await this.grantPermission(userId, resource, action);
    }
    
    return granted;
  }
  
  private hasPermission(
    permissions: SecurityPermissions,
    resource: string,
    action: string
  ): boolean {
    // Check filesystem permissions
    if (resource.startsWith('/')) {
      const path = Path.resolve(resource);
      
      if (action === 'read') {
        return permissions.filesystem.read.some(p =>
          path.startsWith(Path.resolve(p))
        );
      }
      
      if (action === 'write') {
        return permissions.filesystem.write.some(p =>
          path.startsWith(Path.resolve(p))
        );
      }
    }
    
    // Check network permissions
    if (resource === 'network') {
      return permissions.network.allowed;
    }
    
    // Check capability permissions
    if (resource in permissions.capabilities) {
      return permissions.capabilities[resource];
    }
    
    return false;
  }
}
```

---

## API Key Management

### Encrypted Storage

```typescript
class APIKeyManager {
  private keychain: Keychain;
  
  async storeAPIKey(
    service: string,
    apiKey: string
  ): Promise<void> {
    // Use OS keychain
    await this.keychain.setPassword(
      'PromptForge',
      service,
      apiKey
    );
  }
  
  async getAPIKey(service: string): Promise<string | null> {
    return await this.keychain.getPassword('PromptForge', service);
  }
  
  async deleteAPIKey(service: string): Promise<void> {
    await this.keychain.deletePassword('PromptForge', service);
  }
  
  async rotateAPIKey(
    service: string,
    newKey: string
  ): Promise<void> {
    // Store old key temporarily
    const oldKey = await this.getAPIKey(service);
    
    // Store new key
    await this.storeAPIKey(service, newKey);
    
    // Verify new key works
    const verified = await this.verifyAPIKey(service, newKey);
    
    if (!verified) {
      // Rollback to old key
      if (oldKey) {
        await this.storeAPIKey(service, oldKey);
      }
      throw new Error('New API key verification failed');
    }
  }
}

// Platform-specific keychain implementations
class WindowsKeychain implements Keychain {
  async setPassword(service: string, account: string, password: string): Promise<void> {
    // Use Windows Credential Manager
    const { execSync } = require('child_process');
    execSync(`cmdkey /generic:"${service}:${account}" /user:"${account}" /pass:"${password}"`);
  }
  
  async getPassword(service: string, account: string): Promise<string | null> {
    // Query Windows Credential Manager
    // Implementation details...
  }
}

class MacOSKeychain implements Keychain {
  async setPassword(service: string, account: string, password: string): Promise<void> {
    // Use macOS Keychain
    const { execSync } = require('child_process');
    execSync(`security add-generic-password -s "${service}" -a "${account}" -w "${password}" -U`);
  }
  
  async getPassword(service: string, account: string): Promise<string | null> {
    // Query macOS Keychain
    // Implementation details...
  }
}

class LinuxKeychain implements Keychain {
  async setPassword(service: string, account: string, password: string): Promise<void> {
    // Use Secret Service API (libsecret)
    const keytar = require('keytar');
    await keytar.setPassword(service, account, password);
  }
  
  async getPassword(service: string, account: string): Promise<string | null> {
    const keytar = require('keytar');
    return await keytar.getPassword(service, account);
  }
}
```

### Secure Key Derivation

```typescript
class KeyDerivation {
  async deriveKey(
    password: string,
    salt: Buffer
  ): Promise<Buffer> {
    const crypto = require('crypto');
    
    return new Promise((resolve, reject) => {
      crypto.pbkdf2(
        password,
        salt,
        100000,  // iterations
        32,      // key length
        'sha256',
        (err, key) => {
          if (err) reject(err);
          else resolve(key);
        }
      );
    });
  }
  
  generateSalt(): Buffer {
    const crypto = require('crypto');
    return crypto.randomBytes(32);
  }
}
```

---

## Node Validation

### Automatic Security Scanning

```python
class SecurityScanner:
    """Scan nodes for security vulnerabilities"""
    
    def scan(self, node_path: Path) -> ScanResult:
        """Perform comprehensive security scan"""
        issues = []
        
        # Static analysis
        issues.extend(self.static_analysis(node_path))
        
        # Dependency scanning
        issues.extend(self.scan_dependencies(node_path))
        
        # Code pattern analysis
        issues.extend(self.analyze_patterns(node_path))
        
        # Calculate risk score
        risk_score = self.calculate_risk(issues)
        
        return ScanResult(
            path=node_path,
            issues=issues,
            risk_score=risk_score,
            passed=risk_score < 50
        )
    
    def static_analysis(self, node_path: Path) -> List[SecurityIssue]:
        """Perform static code analysis"""
        import ast
        
        issues = []
        source = node_path.read_text()
        
        try:
            tree = ast.parse(source)
            
            for node in ast.walk(tree):
                # Check for dangerous calls
                if isinstance(node, ast.Call):
                    if isinstance(node.func, ast.Name):
                        if node.func.id in ['eval', 'exec', 'compile']:
                            issues.append(SecurityIssue(
                                severity='critical',
                                type='dangerous_function',
                                message=f'Dangerous function: {node.func.id}',
                                line=node.lineno
                            ))
                
                # Check for subprocess usage
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        if alias.name == 'subprocess':
                            issues.append(SecurityIssue(
                                severity='high',
                                type='subprocess_import',
                                message='Subprocess module imported',
                                line=node.lineno
                            ))
        
        except SyntaxError as e:
            issues.append(SecurityIssue(
                severity='high',
                type='syntax_error',
                message=str(e)
            ))
        
        return issues
    
    def scan_dependencies(self, node_path: Path) -> List[SecurityIssue]:
        """Scan dependencies for known vulnerabilities"""
        issues = []
        
        # Read requirements.txt
        req_file = node_path.parent / 'requirements.txt'
        if req_file.exists():
            requirements = req_file.read_text().splitlines()
            
            for req in requirements:
                # Check against vulnerability database
                vulns = self.check_vulnerabilities(req)
                issues.extend(vulns)
        
        return issues
```

---

## Audit Logging

### Comprehensive Logging System

```typescript
class AuditLogger {
  private logStream: WriteStream;
  
  async logSecurityEvent(event: SecurityEvent): Promise<void> {
    const logEntry = {
      timestamp: new Date().toISOString(),
      type: 'security',
      event: event.type,
      user: event.userId,
      resource: event.resource,
      action: event.action,
      result: event.result,
      ip: event.ipAddress,
      details: event.details
    };
    
    await this.writeLog(logEntry);
    
    // Alert on critical events
    if (event.severity === 'critical') {
      await this.sendAlert(logEntry);
    }
  }
  
  async logPermissionRequest(request: PermissionRequest): Promise<void> {
    await this.logSecurityEvent({
      type: 'permission_request',
      userId: request.userId,
      resource: request.resource,
      action: request.action,
      result: request.granted ? 'granted' : 'denied',
      severity: 'info',
      details: { reason: request.reason }
    });
  }
  
  async logAPIKeyAccess(service: string, userId: string): Promise<void> {
    await this.logSecurityEvent({
      type: 'api_key_access',
      userId: userId,
      resource: service,
      action: 'read',
      result: 'success',
      severity: 'info'
    });
  }
  
  async logSandboxViolation(violation: SandboxViolation): Promise<void> {
    await this.logSecurityEvent({
      type: 'sandbox_violation',
      userId: violation.userId,
      resource: violation.resource,
      action: violation.action,
      result: 'blocked',
      severity: 'high',
      details: violation.details
    });
  }
}
```

---

## Update Security

### Secure Update Mechanism

```typescript
class UpdateManager {
  private publicKey: string;
  
  async checkForUpdates(): Promise<UpdateInfo | null> {
    const response = await fetch('https://updates.promptforge.ai/latest');
    const updateInfo = await response.json();
    
    // Verify signature
    const verified = await this.verifySignature(
      updateInfo,
      updateInfo.signature,
      this.publicKey
    );
    
    if (!verified) {
      throw new Error('Update signature verification failed');
    }
    
    return updateInfo;
  }
  
  async downloadUpdate(updateInfo: UpdateInfo): Promise<string> {
    // Download update
    const response = await fetch(updateInfo.downloadUrl);
    const buffer = await response.arrayBuffer();
    
    // Verify checksum
    const checksum = await this.calculateChecksum(buffer);
    if (checksum !== updateInfo.checksum) {
      throw new Error('Update checksum mismatch');
    }
    
    // Save to temp file
    const tempPath = path.join(os.tmpdir(), 'promptforge-update.zip');
    await fs.writeFile(tempPath, Buffer.from(buffer));
    
    return tempPath;
  }
  
  async installUpdate(updatePath: string): Promise<void> {
    // Backup current installation
    await this.backupCurrentVersion();
    
    try {
      // Extract update
      await this.extractUpdate(updatePath);
      
      // Verify installation
      await this.verifyInstallation();
      
      // Restart application
      await this.restartApplication();
    } catch (error) {
      // Rollback on failure
      await this.rollbackUpdate();
      throw error;
    }
  }
  
  private async verifySignature(
    data: any,
    signature: string,
    publicKey: string
  ): Promise<boolean> {
    const crypto = require('crypto');
    const verify = crypto.createVerify('SHA256');
    verify.update(JSON.stringify(data));
    return verify.verify(publicKey, signature, 'hex');
  }
}
```

---

## Implementation Checklist

### Phase 1: Core Security
- [ ] Implement Python process isolation
- [ ] Create sandbox worker
- [ ] Build code restrictions
- [ ] Add resource limits

### Phase 2: Permissions
- [ ] Implement permission system
- [ ] Create permission UI
- [ ] Build permission storage
- [ ] Add permission auditing

### Phase 3: API Security
- [ ] Implement keychain integration
- [ ] Create key derivation
- [ ] Build key rotation
- [ ] Add key verification

### Phase 4: Cloud Security
- [ ] Implement encrypted communication
- [ ] Create secure execution environment
- [ ] Build container isolation
- [ ] Add audit logging

### Phase 5: Validation
- [ ] Implement security scanner
- [ ] Create vulnerability database
- [ ] Build automated scanning
- [ ] Add reporting system

### Phase 6: Updates
- [ ] Implement signature verification
- [ ] Create update mechanism
- [ ] Build rollback system
- [ ] Add update notifications

---

## Conclusion

This security architecture provides:

1. ✅ **Process Isolation**: Separate Python processes with restricted permissions
2. ✅ **Code Restrictions**: Whitelist-based import and syscall filtering
3. ✅ **Cloud Security**: Encrypted communication and container isolation
4. ✅ **Permission System**: Granular permissions with user consent
5. ✅ **API Key Management**: OS keychain integration with encryption
6. ✅ **Node Validation**: Automatic security scanning
7. ✅ **Audit Logging**: Comprehensive security event logging
8. ✅ **Secure Updates**: Signature verification and rollback

The system provides defense-in-depth with multiple layers of security, protecting users from malicious code while enabling extensibility through plugins and custom nodes.
