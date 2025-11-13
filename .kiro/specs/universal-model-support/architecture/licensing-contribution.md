# Licensing and Contribution Model

## Overview

This document defines the licensing strategy, contribution guidelines, monetization model, and legal framework for PromptForge. The goal is to balance open-source principles with sustainable business development while protecting contributors and users.

---

## OSS License Decision

### License Comparison

| License | Permissiveness | Patent Protection | Copyleft | Commercial Use | Recommended For |
|---------|---------------|-------------------|----------|----------------|-----------------|
| **MIT** | Very High | No | No | Unrestricted | Maximum adoption |
| **Apache 2.0** | High | Yes | No | Unrestricted | Enterprise adoption |
| **GPL-3.0** | Medium | Yes | Strong | Restricted | Community-driven |
| **AGPL-3.0** | Low | Yes | Very Strong | Restricted | SaaS protection |
| **Custom Dual** | Variable | Yes | Optional | Tiered | Monetization |

### Recommended License: Apache 2.0

**Rationale**:
- ✅ **Patent Protection**: Explicit patent grant protects users and contributors
- ✅ **Commercial Friendly**: Allows commercial use without restrictions
- ✅ **Enterprise Adoption**: Preferred by enterprises over GPL
- ✅ **Contributor Protection**: Clear contribution terms
- ✅ **Compatibility**: Compatible with most other licenses
- ✅ **Future Flexibility**: Allows dual licensing if needed

**License Text** (Apache-2.0):
```
Copyright 2024 PromptForge Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

### Alternative: Dual License Model

For future monetization flexibility:

**Community Edition**: Apache 2.0
- Full source code access
- All core features
- Community support
- Self-hosted only

**Enterprise Edition**: Commercial License
- Same codebase
- Additional enterprise features
- Priority support
- SLA guarantees
- Managed hosting options

---

## Model Bundling Policy

### Legal Risk Mitigation

**Challenge**: AI models have varying licenses (CreativeML, GPL, proprietary)

**Strategy**:

1. **No Bundled Models in Core Distribution**
   - Ship application without any AI models
   - Provide model download/installation tools
   - Clear separation between app and models

2. **Model License Database**
   ```json
   {
     "models": [
       {
         "id": "stable-diffusion-v1-5",
         "name": "Stable Diffusion v1.5",
         "license": "CreativeML Open RAIL-M",
         "licenseUrl": "https://huggingface.co/spaces/CompVis/stable-diffusion-license",
         "commercialUse": true,
         "attribution": "Required",
         "restrictions": [
           "Cannot be used to generate illegal content",
           "Cannot be used to harm individuals"
         ],
         "source": "https://huggingface.co/runwayml/stable-diffusion-v1-5"
       }
     ]
   }
   ```

3. **User Consent Flow**
   ```typescript
   class ModelInstaller {
     async installModel(modelId: string): Promise<void> {
       // Get model info
       const modelInfo = await this.getModelInfo(modelId);
       
       // Show license agreement
       const accepted = await this.showLicenseDialog({
         modelName: modelInfo.name,
         license: modelInfo.license,
         licenseText: await this.fetchLicenseText(modelInfo.licenseUrl),
         restrictions: modelInfo.restrictions
       });
       
       if (!accepted) {
         throw new Error('License not accepted');
       }
       
       // Record acceptance
       await this.recordLicenseAcceptance(modelId, modelInfo.license);
       
       // Download model
       await this.downloadModel(modelInfo);
     }
   }
   ```

4. **Clear Disclaimers**
   ```
   IMPORTANT: PromptForge does not include any AI models. Users are responsible
   for ensuring they have the right to use any models they download and install.
   
   By downloading a model, you agree to comply with its license terms and any
   applicable laws and regulations.
   
   PromptForge is not responsible for content generated using third-party models.
   ```

---

## Third-Party Plugin Rules

### Plugin Submission Guidelines

**Requirements for Plugin Marketplace**:

1. **License Compatibility**
   - Must use OSI-approved open source license
   - Must be compatible with Apache 2.0
   - Acceptable licenses: MIT, Apache 2.0, BSD-3-Clause
   - Not acceptable: GPL-3.0, AGPL-3.0 (copyleft conflict)

2. **Code Quality**
   - Must pass automated security scan
   - Must include tests with >70% coverage
   - Must follow code style guidelines
   - Must include documentation

3. **Legal Requirements**
   - Must include LICENSE file
   - Must include NOTICE file with attributions
   - Must not infringe on patents or copyrights
   - Must comply with export control laws

4. **Content Policy**
   - No malicious code
   - No privacy violations
   - No illegal content generation
   - No trademark infringement

### Plugin License Template

```markdown
# Plugin License

This plugin is licensed under the MIT License.

## Third-Party Dependencies

This plugin uses the following third-party libraries:

- Library Name (License) - https://example.com
- Another Library (License) - https://example.com

## AI Models

This plugin may download or use the following AI models:

- Model Name (License) - https://example.com
  - Commercial Use: Yes/No
  - Attribution Required: Yes/No
  - Restrictions: [List any restrictions]

## Disclaimer

This plugin is provided "as is" without warranty of any kind.
Users are responsible for ensuring compliance with all applicable
licenses and laws when using this plugin.
```

### Review Process

```typescript
class PluginReviewSystem {
  async submitPlugin(plugin: PluginPackage): Promise<ReviewResult> {
    // Automated checks
    const automated = await this.runAutomatedChecks(plugin);
    if (!automated.passed) {
      return {
        status: 'rejected',
        reason: 'Failed automated checks',
        issues: automated.issues
      };
    }
    
    // License validation
    const license = await this.validateLicense(plugin);
    if (!license.valid) {
      return {
        status: 'rejected',
        reason: 'Invalid or incompatible license',
        issues: license.issues
      };
    }
    
    // Security scan
    const security = await this.securityScan(plugin);
    if (security.riskScore > 50) {
      return {
        status: 'rejected',
        reason: 'Security concerns',
        issues: security.issues
      };
    }
    
    // Manual review queue
    await this.queueForManualReview(plugin);
    
    return {
      status: 'pending',
      message: 'Plugin submitted for manual review'
    };
  }
  
  async validateLicense(plugin: PluginPackage): Promise<LicenseValidation> {
    const acceptableLicenses = [
      'MIT', 'Apache-2.0', 'BSD-3-Clause', 'BSD-2-Clause', 'ISC'
    ];
    
    // Check main license
    if (!acceptableLicenses.includes(plugin.license)) {
      return {
        valid: false,
        issues: [`License '${plugin.license}' is not acceptable`]
      };
    }
    
    // Check dependency licenses
    const depIssues = [];
    for (const dep of plugin.dependencies) {
      if (!this.isCompatibleLicense(dep.license, plugin.license)) {
        depIssues.push(`Dependency '${dep.name}' has incompatible license: ${dep.license}`);
      }
    }
    
    return {
      valid: depIssues.length === 0,
      issues: depIssues
    };
  }
}
```

---

## Contribution Guidelines

### Contributor License Agreement (CLA)

**Individual CLA**:
```markdown
# Individual Contributor License Agreement

Thank you for your interest in contributing to PromptForge.

By submitting a contribution, you agree to the following terms:

1. **Grant of Copyright License**: You grant PromptForge and recipients of
   software distributed by PromptForge a perpetual, worldwide, non-exclusive,
   no-charge, royalty-free, irrevocable copyright license to reproduce,
   prepare derivative works of, publicly display, publicly perform,
   sublicense, and distribute your contributions and such derivative works.

2. **Grant of Patent License**: You grant PromptForge and recipients of
   software distributed by PromptForge a perpetual, worldwide, non-exclusive,
   no-charge, royalty-free, irrevocable patent license to make, have made,
   use, offer to sell, sell, import, and otherwise transfer your contributions.

3. **Original Work**: You represent that your contribution is your original
   work and you have the right to grant the above licenses.

4. **No Warranty**: You provide your contributions "as is" without warranties
   or conditions of any kind.

Signed: ___________________________
Date: _____________________________
GitHub Username: __________________
```

**Corporate CLA**:
```markdown
# Corporate Contributor License Agreement

[Company Name] ("Corporation") agrees to the following terms for contributions
to PromptForge:

1. **Grant of Copyright License**: Corporation grants PromptForge a perpetual,
   worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright
   license for all contributions made by its employees.

2. **Grant of Patent License**: Corporation grants PromptForge a perpetual,
   worldwide, non-exclusive, no-charge, royalty-free, irrevocable patent
   license for all contributions made by its employees.

3. **Authorized Contributors**: Corporation will maintain a list of authorized
   contributors and notify PromptForge of any changes.

4. **Representations**: Corporation represents that it has the authority to
   grant these licenses for contributions made by its employees.

Company: ___________________________
Authorized Signatory: ______________
Title: _____________________________
Date: ______________________________
```

### Code Contribution Process

**Step 1: Fork and Clone**
```bash
# Fork repository on GitHub
# Clone your fork
git clone https://github.com/YOUR_USERNAME/promptforge.git
cd promptforge

# Add upstream remote
git remote add upstream https://github.com/promptforge/promptforge.git
```

**Step 2: Create Feature Branch**
```bash
# Update main branch
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/my-feature
```

**Step 3: Make Changes**
- Follow code style guidelines
- Write tests for new features
- Update documentation
- Add changelog entry

**Step 4: Commit Changes**
```bash
# Stage changes
git add .

# Commit with conventional commit message
git commit -m "feat: add new feature

Detailed description of changes.

Closes #123"
```

**Conventional Commit Format**:
```
<type>(<scope>): <subject>

<body>

<footer>
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Test changes
- `chore`: Build/tooling changes

**Step 5: Push and Create PR**
```bash
# Push to your fork
git push origin feature/my-feature

# Create pull request on GitHub
```

### Review Standards

**Code Review Checklist**:
- [ ] Code follows style guidelines
- [ ] Tests are included and passing
- [ ] Documentation is updated
- [ ] No breaking changes (or properly documented)
- [ ] Performance impact is acceptable
- [ ] Security implications are considered
- [ ] Accessibility is maintained
- [ ] CLA is signed

**Review Process**:
1. Automated checks run (CI/CD)
2. At least 2 maintainer approvals required
3. All comments must be resolved
4. Final approval from core team member
5. Squash and merge to main

---

## Monetization Strategy

### Tier Structure

**Free/Community Tier**:
- ✅ Full source code access
- ✅ All core features
- ✅ Local model execution
- ✅ Community support (Discord, GitHub)
- ✅ Self-hosted deployment
- ❌ Cloud GPU credits
- ❌ Priority support
- ❌ Enterprise features

**Pro Tier** ($19/month):
- ✅ Everything in Free tier
- ✅ 100 cloud GPU hours/month
- ✅ Priority support (email, 48h response)
- ✅ Advanced analytics
- ✅ Team collaboration (up to 5 users)
- ✅ Cloud workflow sync
- ❌ Enterprise features
- ❌ SLA guarantees

**Enterprise Tier** (Custom pricing):
- ✅ Everything in Pro tier
- ✅ Unlimited cloud GPU hours
- ✅ Dedicated support (24/7, 4h response)
- ✅ SLA guarantees (99.9% uptime)
- ✅ Unlimited team members
- ✅ SSO integration
- ✅ Custom deployment
- ✅ Training and onboarding
- ✅ Custom feature development

### Feature Matrix

| Feature | Community | Pro | Enterprise |
|---------|-----------|-----|------------|
| Local Execution | ✅ | ✅ | ✅ |
| Cloud GPU | ❌ | 100h/mo | Unlimited |
| Workflow Editor | ✅ | ✅ | ✅ |
| Custom Nodes | ✅ | ✅ | ✅ |
| Team Collaboration | ❌ | 5 users | Unlimited |
| Priority Support | ❌ | ✅ | ✅ |
| SLA | ❌ | ❌ | 99.9% |
| SSO | ❌ | ❌ | ✅ |
| Custom Deployment | ❌ | ❌ | ✅ |
| Training | ❌ | ❌ | ✅ |

---

## Cloud Compute Credits

### Pricing Model

**Pay-As-You-Go**:
```
GPU Type          | Cost per Hour | VRAM  | Use Case
------------------|---------------|-------|------------------
RTX 3090          | $0.50        | 24GB  | SD 1.5, SDXL
RTX 4090          | $0.75        | 24GB  | SDXL, Flux
A100 (40GB)       | $1.50        | 40GB  | Large models
A100 (80GB)       | $2.50        | 80GB  | Very large models
H100              | $3.50        | 80GB  | Fastest inference
```

**Credit Packages**:
```
Package           | Credits | Bonus | Effective Cost
------------------|---------|-------|----------------
Starter           | $10     | 0%    | $10
Basic             | $50     | 10%   | $45.45/hr
Pro               | $100    | 20%   | $83.33/hr
Enterprise        | $500    | 30%   | $384.62/hr
```

**Usage Limits**:
- Free tier: 0 hours
- Pro tier: 100 hours included, then pay-as-you-go
- Enterprise: Unlimited (fair use policy)

### Cost Estimation

```typescript
class CostEstimator {
  estimateWorkflowCost(workflow: Workflow): CostEstimate {
    // Analyze workflow
    const analysis = this.analyzeWorkflow(workflow);
    
    // Determine required GPU
    const gpu = this.selectGPU(analysis.vramRequired);
    
    // Estimate execution time
    const estimatedTime = this.estimateExecutionTime(workflow, gpu);
    
    // Calculate cost
    const cost = (estimatedTime / 3600) * gpu.costPerHour;
    
    return {
      gpu: gpu.name,
      estimatedTime: estimatedTime,
      estimatedCost: cost,
      breakdown: {
        vramRequired: analysis.vramRequired,
        computeIntensity: analysis.computeIntensity,
        modelLoadTime: analysis.modelLoadTime,
        inferenceTime: analysis.inferenceTime
      }
    };
  }
}
```

---

## Commercial Use Policy

### Permitted Uses

**Community Edition (Apache 2.0)**:
- ✅ Use for commercial purposes
- ✅ Modify and distribute
- ✅ Use in proprietary software
- ✅ Sell services built on PromptForge
- ✅ Use in SaaS products
- ⚠️ Must include license and copyright notice
- ⚠️ Must include NOTICE file if modified

**Enterprise Edition (Commercial License)**:
- ✅ All Community Edition rights
- ✅ Remove attribution requirements
- ✅ Priority support and SLA
- ✅ Custom feature development
- ✅ White-label options

### Restrictions

**All Editions**:
- ❌ Cannot use PromptForge trademark without permission
- ❌ Cannot claim official endorsement
- ❌ Cannot remove copyright notices
- ❌ Cannot use for illegal purposes
- ❌ Must comply with AI model licenses

### Content Generation Rights

**User-Generated Content**:
- Users own all content they generate
- PromptForge claims no rights to generated content
- Users responsible for ensuring legal use
- Users must comply with AI model licenses

**Disclaimer**:
```
PromptForge is a tool for content generation. Users are solely responsible
for ensuring they have the right to use any models, prompts, or inputs, and
that generated content complies with all applicable laws and regulations.

PromptForge does not claim any ownership of user-generated content and is
not responsible for how users choose to use generated content.
```

---

## Attribution Requirements

### Application Attribution

**Required Attribution** (Apache 2.0):
```
This application uses PromptForge
Copyright 2024 PromptForge Contributors
Licensed under the Apache License, Version 2.0
https://github.com/promptforge/promptforge
```

**Placement**:
- In application "About" dialog
- In documentation
- In source code NOTICE file

### Third-Party Model Attribution

**Model Attribution Template**:
```markdown
## AI Models Used

This application uses the following AI models:

### Stable Diffusion XL
- **License**: CreativeML Open RAIL++-M
- **Source**: https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0
- **Authors**: Stability AI
- **Modifications**: None

### [Model Name]
- **License**: [License Name]
- **Source**: [URL]
- **Authors**: [Authors]
- **Modifications**: [If any]
```

### Plugin Attribution

**Plugin Developers Must**:
- Include LICENSE file
- Include NOTICE file with all attributions
- Credit all dependencies
- Credit all AI models used
- Provide clear license information

---

## Implementation Checklist

### Phase 1: Legal Foundation
- [ ] Finalize license selection (Apache 2.0)
- [ ] Create LICENSE file
- [ ] Create NOTICE file
- [ ] Draft CLA documents
- [ ] Create contribution guidelines

### Phase 2: Model Licensing
- [ ] Build model license database
- [ ] Implement license acceptance flow
- [ ] Create disclaimer text
- [ ] Add license display in UI

### Phase 3: Plugin System
- [ ] Define plugin license requirements
- [ ] Create plugin submission guidelines
- [ ] Build license validation
- [ ] Implement review process

### Phase 4: Monetization
- [ ] Define tier structure
- [ ] Implement billing system
- [ ] Create pricing calculator
- [ ] Build usage tracking

### Phase 5: Attribution
- [ ] Add attribution UI
- [ ] Create attribution templates
- [ ] Implement automatic attribution
- [ ] Build compliance checking

---

## Conclusion

This licensing and contribution model provides:

1. ✅ **Open Source Foundation**: Apache 2.0 for maximum adoption
2. ✅ **Legal Protection**: Clear licensing and CLA requirements
3. ✅ **Sustainable Business**: Tiered monetization strategy
4. ✅ **Community Growth**: Clear contribution guidelines
5. ✅ **Compliance**: Model licensing and attribution framework
6. ✅ **Flexibility**: Dual licensing option for future needs

The model balances open-source principles with business sustainability while protecting all stakeholders and enabling a thriving ecosystem.
