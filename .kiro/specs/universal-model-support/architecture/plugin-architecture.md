# Plugin and Extension Architecture

## Overview

The plugin system enables users and developers to extend PromptForge with custom nodes, workflows, and functionality while maintaining security and stability. The architecture is designed to be ComfyUI-compatible while adding enhanced security, validation, and distribution features.

---

## Node Loading Strategy

### Directory Structure

```
/nodes/                          # Custom nodes directory
  /community/                    # Community-installed nodes
    /comfyui-controlnet-aux/    # Example plugin
      __init__.py
      nodes.py
      requirements.txt
      package.json
  /user/                         # User-created nodes
    my_custom_node.py
  /core/                         # Built-in core nodes
    loaders.py
    conditioning.py
    sampling.py
```

### Loading Mechanism

```python
# Node loader implementation
class NodeLoader:
    def __init__(self, nodes_dir: str):
        self.nodes_dir = Path(nodes_dir)
        self.loaded_nodes = {}
        self.node_registry = NodeRegistry()
        
    def discover_nodes(self) -> List[NodePackage]:
        """Scan nodes directory for valid node packages"""
        packages = []
        
        for category in ['core', 'community', 'user']:
            category_path = self.nodes_dir / category
            if not category_path.exists():
                continue
                
            for item in category_path.iterdir():
                if item.is_dir():
                    package = self.load_package(item)
                    if package:
                        packages.append(package)
                elif item.suffix == '.py':
                    package = self.load_single_file(item)
                    if package:
                        packages.append(package)
        
        return packages
    
    def load_package(self, package_path: Path) -> Optional[NodePackage]:
        """Load a node package from directory"""
        # Check for package.json
        manifest_path = package_path / 'package.json'
        if not manifest_path.exists():
            return None
        
        # Parse manifest
        manifest = json.loads(manifest_path.read_text())
        
        # Validate manifest
        if not self.validate_manifest(manifest):
            return None
        
        # Load nodes
        nodes = self.load_nodes_from_package(package_path, manifest)
        
        return NodePackage(
            id=manifest['name'],
            version=manifest['version'],
            nodes=nodes,
            manifest=manifest,
            path=package_path
        )
    
    def load_nodes_from_package(self, package_path: Path, manifest: dict) -> List[Node]:
        """Load individual nodes from package"""
        nodes = []
        
        # Import Python module
        module_name = manifest.get('main', '__init__.py')
        module_path = package_path / module_name
        
        if not module_path.exists():
            return nodes
        
        # Dynamic import
        spec = importlib.util.spec_from_file_location(
            manifest['name'], 
            module_path
        )
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        
        # Find node classes
        node_mappings = getattr(module, 'NODE_CLASS_MAPPINGS', {})
        
        for node_name, node_class in node_mappings.items():
            # Validate node class
            if self.validate_node_class(node_class):
                nodes.append(Node(
                    name=node_name,
                    class_type=node_class,
                    package=manifest['name']
                ))
        
        return nodes
    
    def register_nodes(self, packages: List[NodePackage]):
        """Register nodes with the node registry"""
        for package in packages:
            for node in package.nodes:
                self.node_registry.register(
                    node.name,
                    node.class_type,
                    package.id
                )
```

### ComfyUI Compatibility

```python
# ComfyUI-compatible node structure
class CustomNode:
    @classmethod
    def INPUT_TYPES(cls):
        """Define input types (ComfyUI standard)"""
        return {
            "required": {
                "image": ("IMAGE",),
                "strength": ("FLOAT", {
                    "default": 1.0,
                    "min": 0.0,
                    "max": 2.0,
                    "step": 0.01
                })
            },
            "optional": {
                "mask": ("MASK",)
            }
        }
    
    RETURN_TYPES = ("IMAGE",)
    RETURN_NAMES = ("processed_image",)
    FUNCTION = "process"
    CATEGORY = "image/processing"
    
    def process(self, image, strength, mask=None):
        """Execute node logic"""
        # Implementation
        return (processed_image,)

# Node registration (ComfyUI standard)
NODE_CLASS_MAPPINGS = {
    "CustomImageProcessor": CustomNode
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "CustomImageProcessor": "Custom Image Processor"
}
```

---

## Plugin API

### Package Manifest (package.json)

```json
{
  "name": "promptforge-custom-nodes",
  "version": "1.0.0",
  "description": "Custom nodes for advanced image processing",
  "author": "Developer Name",
  "license": "MIT",
  "main": "__init__.py",
  "keywords": ["image", "processing", "custom"],
  
  "promptforge": {
    "minVersion": "1.0.0",
    "maxVersion": "2.0.0",
    "category": "image-processing",
    "nodes": [
      {
        "name": "CustomImageProcessor",
        "displayName": "Custom Image Processor",
        "description": "Advanced image processing node",
        "category": "image/processing"
      }
    ]
  },
  
  "dependencies": {
    "numpy": ">=1.20.0",
    "opencv-python": ">=4.5.0"
  },
  
  "permissions": {
    "filesystem": {
      "read": ["/models", "/input"],
      "write": ["/output", "/cache"]
    },
    "network": {
      "allowed": false
    },
    "system": {
      "subprocess": false,
      "environment": ["CUDA_VISIBLE_DEVICES"]
    }
  },
  
  "repository": {
    "type": "git",
    "url": "https://github.com/user/promptforge-custom-nodes"
  }
}
```

### Plugin Lifecycle Hooks

```python
class PluginLifecycle:
    """Plugin lifecycle management"""
    
    def on_install(self):
        """Called when plugin is installed"""
        pass
    
    def on_load(self):
        """Called when plugin is loaded at startup"""
        pass
    
    def on_enable(self):
        """Called when plugin is enabled"""
        pass
    
    def on_disable(self):
        """Called when plugin is disabled"""
        pass
    
    def on_uninstall(self):
        """Called when plugin is uninstalled"""
        pass
    
    def on_update(self, old_version: str, new_version: str):
        """Called when plugin is updated"""
        pass

# Example plugin with lifecycle hooks
class MyCustomPlugin(PluginLifecycle):
    def on_install(self):
        # Download required models
        self.download_models()
    
    def on_load(self):
        # Initialize resources
        self.initialize()
    
    def on_uninstall(self):
        # Cleanup
        self.cleanup()
```

### Extension Points

```typescript
// Frontend extension API
interface PluginAPI {
  // Node registration
  registerNode(definition: NodeDefinition): void;
  unregisterNode(nodeType: string): void;
  
  // UI extensions
  registerPanel(panel: PanelDefinition): void;
  registerMenuItem(item: MenuItemDefinition): void;
  registerContextMenu(menu: ContextMenuDefinition): void;
  
  // Workflow extensions
  registerWorkflowTemplate(template: WorkflowTemplate): void;
  registerPreset(preset: PresetDefinition): void;
  
  // Event hooks
  onWorkflowExecute(callback: WorkflowCallback): void;
  onNodeExecute(callback: NodeCallback): void;
  onModelLoad(callback: ModelCallback): void;
  
  // Utilities
  showNotification(message: string, type: NotificationType): void;
  showDialog(options: DialogOptions): Promise<DialogResult>;
  getConfig(key: string): any;
  setConfig(key: string, value: any): void;
}

// Example plugin usage
class MyPlugin {
  constructor(private api: PluginAPI) {}
  
  activate() {
    // Register custom node
    this.api.registerNode({
      type: 'MyCustomNode',
      category: 'custom',
      inputs: [...],
      outputs: [...]
    });
    
    // Add menu item
    this.api.registerMenuItem({
      id: 'my-plugin-action',
      label: 'My Plugin Action',
      action: () => this.doSomething()
    });
    
    // Hook into workflow execution
    this.api.onWorkflowExecute((workflow) => {
      console.log('Workflow executing:', workflow.id);
    });
  }
}
```

---

## Security Model

### Sandboxed Execution

```python
class NodeSandbox:
    """Secure execution environment for untrusted nodes"""
    
    def __init__(self, permissions: dict):
        self.permissions = permissions
        self.allowed_imports = self.build_import_whitelist()
        self.allowed_syscalls = self.build_syscall_whitelist()
        
    def build_import_whitelist(self) -> Set[str]:
        """Build whitelist of allowed imports"""
        base_imports = {
            'numpy', 'torch', 'PIL', 'cv2', 'scipy',
            'math', 'random', 'json', 'typing'
        }
        
        # Add package-specific imports from manifest
        if 'imports' in self.permissions:
            base_imports.update(self.permissions['imports'])
        
        return base_imports
    
    def execute_node(self, node_class, inputs: dict) -> any:
        """Execute node in sandboxed environment"""
        # Create restricted globals
        restricted_globals = self.create_restricted_globals()
        
        # Wrap dangerous functions
        restricted_globals['open'] = self.safe_open
        restricted_globals['__import__'] = self.safe_import
        
        # Execute with restrictions
        try:
            with self.resource_limits():
                instance = node_class()
                result = instance.FUNCTION(**inputs)
                return result
        except Exception as e:
            raise SandboxViolation(f"Node execution failed: {e}")
    
    def safe_import(self, name, *args, **kwargs):
        """Restricted import function"""
        if name not in self.allowed_imports:
            raise ImportError(f"Import '{name}' not allowed")
        return __import__(name, *args, **kwargs)
    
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
        return any(path.is_relative_to(p) for p in allowed_paths)
    
    def check_write_permission(self, path: Path) -> bool:
        """Check if path is in allowed write locations"""
        allowed_paths = self.permissions.get('filesystem', {}).get('write', [])
        return any(path.is_relative_to(p) for p in allowed_paths)
    
    @contextmanager
    def resource_limits(self):
        """Apply resource limits during execution"""
        import resource
        
        # Set memory limit (1GB)
        resource.setrlimit(resource.RLIMIT_AS, (1024 * 1024 * 1024, -1))
        
        # Set CPU time limit (60 seconds)
        resource.setrlimit(resource.RLIMIT_CPU, (60, -1))
        
        try:
            yield
        finally:
            # Reset limits
            resource.setrlimit(resource.RLIMIT_AS, (-1, -1))
            resource.setrlimit(resource.RLIMIT_CPU, (-1, -1))
```

### Permission System

```typescript
interface PluginPermissions {
  // File system access
  filesystem: {
    read: string[];      // Allowed read paths
    write: string[];     // Allowed write paths
  };
  
  // Network access
  network: {
    allowed: boolean;
    domains?: string[];  // Whitelist of allowed domains
  };
  
  // System access
  system: {
    subprocess: boolean;           // Can spawn subprocesses
    environment: string[];         // Allowed env variables
    nativeModules: boolean;        // Can load native modules
  };
  
  // Resource limits
  resources: {
    maxMemory: number;    // MB
    maxCPUTime: number;   // seconds
    maxFileSize: number;  // MB
  };
}

// Permission request flow
class PermissionManager {
  async requestPermission(
    pluginId: string,
    permission: string,
    reason: string
  ): Promise<boolean> {
    // Show permission dialog to user
    const result = await this.showPermissionDialog({
      plugin: pluginId,
      permission: permission,
      reason: reason
    });
    
    if (result.granted) {
      // Store permission
      await this.storePermission(pluginId, permission);
      return true;
    }
    
    return false;
  }
  
  checkPermission(pluginId: string, permission: string): boolean {
    const permissions = this.getPluginPermissions(pluginId);
    return this.hasPermission(permissions, permission);
  }
}
```

---

## Validation System

### Automatic Testing

```python
class NodeValidator:
    """Automatic validation for custom nodes"""
    
    def validate_node(self, node_class) -> ValidationResult:
        """Run comprehensive validation on node"""
        results = []
        
        # Check required methods
        results.append(self.check_required_methods(node_class))
        
        # Validate INPUT_TYPES
        results.append(self.validate_input_types(node_class))
        
        # Validate RETURN_TYPES
        results.append(self.validate_return_types(node_class))
        
        # Test execution
        results.append(self.test_execution(node_class))
        
        # Check for common issues
        results.append(self.check_common_issues(node_class))
        
        return ValidationResult(results)
    
    def check_required_methods(self, node_class) -> ValidationCheck:
        """Ensure node has required methods"""
        required = ['INPUT_TYPES', 'RETURN_TYPES', 'FUNCTION']
        missing = []
        
        for attr in required:
            if not hasattr(node_class, attr):
                missing.append(attr)
        
        return ValidationCheck(
            name='Required Methods',
            passed=len(missing) == 0,
            message=f"Missing: {missing}" if missing else "All required methods present"
        )
    
    def validate_input_types(self, node_class) -> ValidationCheck:
        """Validate INPUT_TYPES structure"""
        try:
            input_types = node_class.INPUT_TYPES()
            
            # Check structure
            if not isinstance(input_types, dict):
                return ValidationCheck(
                    name='INPUT_TYPES',
                    passed=False,
                    message='INPUT_TYPES must return a dict'
                )
            
            # Check required/optional keys
            valid_keys = {'required', 'optional', 'hidden'}
            invalid_keys = set(input_types.keys()) - valid_keys
            
            if invalid_keys:
                return ValidationCheck(
                    name='INPUT_TYPES',
                    passed=False,
                    message=f'Invalid keys: {invalid_keys}'
                )
            
            return ValidationCheck(
                name='INPUT_TYPES',
                passed=True,
                message='Valid structure'
            )
        except Exception as e:
            return ValidationCheck(
                name='INPUT_TYPES',
                passed=False,
                message=f'Error: {e}'
            )
    
    def test_execution(self, node_class) -> ValidationCheck:
        """Test node execution with sample inputs"""
        try:
            # Generate sample inputs
            inputs = self.generate_sample_inputs(node_class)
            
            # Execute node
            instance = node_class()
            func = getattr(instance, node_class.FUNCTION)
            result = func(**inputs)
            
            # Validate output
            if not isinstance(result, tuple):
                return ValidationCheck(
                    name='Execution',
                    passed=False,
                    message='Node must return tuple'
                )
            
            if len(result) != len(node_class.RETURN_TYPES):
                return ValidationCheck(
                    name='Execution',
                    passed=False,
                    message='Output count mismatch'
                )
            
            return ValidationCheck(
                name='Execution',
                passed=True,
                message='Execution successful'
            )
        except Exception as e:
            return ValidationCheck(
                name='Execution',
                passed=False,
                message=f'Execution failed: {e}'
            )
```

### Security Scanning

```python
class SecurityScanner:
    """Scan nodes for security issues"""
    
    def scan_node(self, node_path: Path) -> SecurityReport:
        """Perform security scan on node code"""
        issues = []
        
        # Read source code
        source = node_path.read_text()
        
        # Check for dangerous patterns
        issues.extend(self.check_dangerous_imports(source))
        issues.extend(self.check_dangerous_functions(source))
        issues.extend(self.check_code_injection(source))
        issues.extend(self.check_file_operations(source))
        
        # Static analysis
        issues.extend(self.static_analysis(source))
        
        return SecurityReport(
            path=node_path,
            issues=issues,
            risk_level=self.calculate_risk_level(issues)
        )
    
    def check_dangerous_imports(self, source: str) -> List[SecurityIssue]:
        """Check for dangerous imports"""
        dangerous = ['os.system', 'subprocess', 'eval', 'exec', '__import__']
        issues = []
        
        for pattern in dangerous:
            if pattern in source:
                issues.append(SecurityIssue(
                    severity='high',
                    type='dangerous_import',
                    message=f'Dangerous pattern detected: {pattern}',
                    line=self.find_line_number(source, pattern)
                ))
        
        return issues
    
    def check_code_injection(self, source: str) -> List[SecurityIssue]:
        """Check for code injection vulnerabilities"""
        issues = []
        
        # Check for eval/exec with user input
        if re.search(r'eval\s*\(.*input', source):
            issues.append(SecurityIssue(
                severity='critical',
                type='code_injection',
                message='Potential code injection via eval()'
            ))
        
        return issues
```

---

## Package Management

### npm-Style Package System

```typescript
class PackageManager {
  private registry: PackageRegistry;
  private installer: PackageInstaller;
  
  async install(packageName: string, version?: string): Promise<void> {
    // Resolve package
    const packageInfo = await this.registry.resolve(packageName, version);
    
    // Check dependencies
    const dependencies = await this.resolveDependencies(packageInfo);
    
    // Install dependencies first
    for (const dep of dependencies) {
      await this.installPackage(dep);
    }
    
    // Install main package
    await this.installPackage(packageInfo);
    
    // Run post-install hooks
    await this.runPostInstall(packageInfo);
  }
  
  async uninstall(packageName: string): Promise<void> {
    // Check if other packages depend on this
    const dependents = await this.findDependents(packageName);
    
    if (dependents.length > 0) {
      throw new Error(
        `Cannot uninstall ${packageName}: required by ${dependents.join(', ')}`
      );
    }
    
    // Run pre-uninstall hooks
    await this.runPreUninstall(packageName);
    
    // Remove package
    await this.removePackage(packageName);
  }
  
  async update(packageName: string): Promise<void> {
    // Check for updates
    const current = await this.getInstalledVersion(packageName);
    const latest = await this.registry.getLatestVersion(packageName);
    
    if (semver.gt(latest.version, current.version)) {
      // Backup current version
      await this.backupPackage(packageName);
      
      try {
        // Install new version
        await this.install(packageName, latest.version);
      } catch (error) {
        // Rollback on failure
        await this.rollbackPackage(packageName);
        throw error;
      }
    }
  }
  
  private async resolveDependencies(
    packageInfo: PackageInfo
  ): Promise<PackageInfo[]> {
    const resolved: PackageInfo[] = [];
    const queue = [packageInfo];
    const seen = new Set<string>();
    
    while (queue.length > 0) {
      const pkg = queue.shift()!;
      
      for (const [depName, depVersion] of Object.entries(pkg.dependencies)) {
        const depKey = `${depName}@${depVersion}`;
        
        if (seen.has(depKey)) continue;
        seen.add(depKey);
        
        const depInfo = await this.registry.resolve(depName, depVersion);
        resolved.push(depInfo);
        queue.push(depInfo);
      }
    }
    
    return resolved;
  }
}
```

### Version Management

```typescript
interface PackageVersion {
  name: string;
  version: string;
  dependencies: Record<string, string>;
  peerDependencies?: Record<string, string>;
  engines: {
    promptforge: string;  // e.g., ">=1.0.0 <2.0.0"
  };
}

class VersionResolver {
  resolveVersion(
    packageName: string,
    versionRange: string,
    availableVersions: string[]
  ): string {
    // Use semver to find best match
    const satisfying = availableVersions.filter(v =>
      semver.satisfies(v, versionRange)
    );
    
    if (satisfying.length === 0) {
      throw new Error(
        `No version of ${packageName} satisfies ${versionRange}`
      );
    }
    
    // Return highest satisfying version
    return satisfying.sort(semver.rcompare)[0];
  }
  
  checkCompatibility(
    packageVersion: PackageVersion,
    appVersion: string
  ): boolean {
    return semver.satisfies(appVersion, packageVersion.engines.promptforge);
  }
}
```

---

## Community Integration

### Plugin Marketplace

```typescript
interface MarketplaceAPI {
  // Search and discovery
  search(query: string, filters: SearchFilters): Promise<PackageInfo[]>;
  getFeatured(): Promise<PackageInfo[]>;
  getPopular(): Promise<PackageInfo[]>;
  getRecent(): Promise<PackageInfo[]>;
  
  // Package details
  getPackage(packageName: string): Promise<PackageDetails>;
  getVersions(packageName: string): Promise<VersionInfo[]>;
  getReadme(packageName: string): Promise<string>;
  
  // Ratings and reviews
  getRatings(packageName: string): Promise<Rating[]>;
  submitRating(packageName: string, rating: Rating): Promise<void>;
  
  // Publishing
  publish(package: PackageBundle): Promise<PublishResult>;
  unpublish(packageName: string, version: string): Promise<void>;
}

interface PackageDetails {
  name: string;
  version: string;
  description: string;
  author: string;
  license: string;
  repository: string;
  homepage: string;
  keywords: string[];
  
  stats: {
    downloads: number;
    stars: number;
    rating: number;
    reviews: number;
  };
  
  nodes: NodeInfo[];
  screenshots: string[];
  readme: string;
}
```

### Rating System

```typescript
interface Rating {
  user: string;
  score: number;  // 1-5
  review: string;
  date: Date;
  helpful: number;
}

class RatingSystem {
  calculateOverallRating(ratings: Rating[]): number {
    if (ratings.length === 0) return 0;
    
    const sum = ratings.reduce((acc, r) => acc + r.score, 0);
    return sum / ratings.length;
  }
  
  getTopReviews(ratings: Rating[], count: number): Rating[] {
    return ratings
      .sort((a, b) => b.helpful - a.helpful)
      .slice(0, count);
  }
}
```

---

## Hot Reloading

### Development Mode

```python
class HotReloader:
    """Hot reload nodes during development"""
    
    def __init__(self, nodes_dir: Path):
        self.nodes_dir = nodes_dir
        self.watchers = {}
        self.loaded_modules = {}
        
    def watch(self, package_path: Path):
        """Watch package for changes"""
        from watchdog.observers import Observer
        from watchdog.events import FileSystemEventHandler
        
        class NodeChangeHandler(FileSystemEventHandler):
            def __init__(self, reloader):
                self.reloader = reloader
            
            def on_modified(self, event):
                if event.src_path.endswith('.py'):
                    self.reloader.reload_package(package_path)
        
        handler = NodeChangeHandler(self)
        observer = Observer()
        observer.schedule(handler, str(package_path), recursive=True)
        observer.start()
        
        self.watchers[package_path] = observer
    
    def reload_package(self, package_path: Path):
        """Reload package and update node registry"""
        try:
            # Unload old nodes
            self.unload_package(package_path)
            
            # Reload module
            module = self.load_module(package_path)
            
            # Re-register nodes
            self.register_nodes(module)
            
            # Notify UI
            self.emit_reload_event(package_path)
            
            print(f"✓ Reloaded: {package_path.name}")
        except Exception as e:
            print(f"✗ Reload failed: {e}")
    
    def unload_package(self, package_path: Path):
        """Unload package from registry"""
        if package_path in self.loaded_modules:
            module = self.loaded_modules[package_path]
            
            # Unregister nodes
            if hasattr(module, 'NODE_CLASS_MAPPINGS'):
                for node_name in module.NODE_CLASS_MAPPINGS.keys():
                    self.node_registry.unregister(node_name)
            
            # Remove from sys.modules
            if module.__name__ in sys.modules:
                del sys.modules[module.__name__]
            
            del self.loaded_modules[package_path]
```

---

## Implementation Checklist

### Phase 1: Core Infrastructure
- [ ] Implement NodeLoader with directory scanning
- [ ] Create NodeRegistry for node management
- [ ] Build package.json manifest parser
- [ ] Implement ComfyUI-compatible node loading

### Phase 2: Security
- [ ] Implement NodeSandbox with restricted execution
- [ ] Create permission system
- [ ] Build security scanner
- [ ] Add resource limits

### Phase 3: Validation
- [ ] Implement NodeValidator
- [ ] Create automated testing system
- [ ] Build validation UI
- [ ] Add error reporting

### Phase 4: Package Management
- [ ] Implement PackageManager
- [ ] Create dependency resolver
- [ ] Build version management
- [ ] Add install/uninstall functionality

### Phase 5: Community
- [ ] Build marketplace API
- [ ] Implement rating system
- [ ] Create package publishing
- [ ] Add discovery features

### Phase 6: Development Tools
- [ ] Implement hot reloading
- [ ] Create plugin development CLI
- [ ] Build testing framework
- [ ] Add debugging tools

---

## Conclusion

This plugin architecture provides:

1. ✅ **ComfyUI Compatibility**: Full support for existing ComfyUI nodes
2. ✅ **Security**: Sandboxed execution with granular permissions
3. ✅ **Validation**: Automatic testing and security scanning
4. ✅ **Package Management**: npm-style dependency resolution
5. ✅ **Community**: Marketplace with ratings and discovery
6. ✅ **Developer Experience**: Hot reloading and development tools

The system balances openness and extensibility with security and stability, enabling a thriving plugin ecosystem while protecting users from malicious or buggy code.
