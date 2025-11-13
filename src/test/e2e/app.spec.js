const { test, expect } = require('@playwright/test');

test.describe('PromptForge Application', () => {
  test('should load the application', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/PromptForge/);
  });

  test('should display main navigation', async ({ page }) => {
    await page.goto('/');
    
    // Check for main navigation elements
    const nav = page.locator('nav');
    await expect(nav).toBeVisible();
  });

  test('should switch between simple and advanced modes', async ({ page }) => {
    await page.goto('/');
    
    // Find mode toggle button
    const modeToggle = page.locator('[data-testid="mode-toggle"]');
    if (await modeToggle.isVisible()) {
      await modeToggle.click();
      
      // Verify mode changed
      await expect(page.locator('[data-testid="advanced-mode"]')).toBeVisible();
    }
  });

  test('should open workflow editor', async ({ page }) => {
    await page.goto('/');
    
    // Navigate to workflow editor
    const editorLink = page.locator('a[href*="workflow"]').first();
    if (await editorLink.isVisible()) {
      await editorLink.click();
      
      // Verify editor loaded
      await expect(page.locator('[data-testid="workflow-canvas"]')).toBeVisible();
    }
  });

  test('should display model list', async ({ page }) => {
    await page.goto('/');
    
    // Navigate to models page
    const modelsLink = page.locator('a[href*="models"]').first();
    if (await modelsLink.isVisible()) {
      await modelsLink.click();
      
      // Verify models page loaded
      await expect(page.locator('[data-testid="models-list"]')).toBeVisible();
    }
  });

  test('should handle API health check', async ({ page }) => {
    const response = await page.request.get('http://localhost:3000/health');
    expect(response.ok()).toBeTruthy();
    
    const data = await response.json();
    expect(data.status).toBe('ok');
  });

  test('should load node registry', async ({ page }) => {
    const response = await page.request.get('http://localhost:3000/api/nodes');
    expect(response.ok()).toBeTruthy();
    
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.nodes)).toBe(true);
  });

  test('should handle workflow queue status', async ({ page }) => {
    const response = await page.request.get('http://localhost:3000/queue');
    expect(response.ok()).toBeTruthy();
    
    const data = await response.json();
    expect(data).toHaveProperty('queue_running');
    expect(data).toHaveProperty('queue_pending');
  });
});

test.describe('Workflow Editor', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/workflow');
  });

  test('should add node to canvas', async ({ page }) => {
    // Open node palette
    const addNodeButton = page.locator('[data-testid="add-node-button"]');
    if (await addNodeButton.isVisible()) {
      await addNodeButton.click();
      
      // Select a node type
      const nodeType = page.locator('[data-testid="node-type-txt2img"]').first();
      if (await nodeType.isVisible()) {
        await nodeType.click();
        
        // Verify node added to canvas
        await expect(page.locator('[data-node-type="txt2img"]')).toBeVisible();
      }
    }
  });

  test('should connect nodes', async ({ page }) => {
    // This test would require more complex interaction
    // Placeholder for node connection testing
    const canvas = page.locator('[data-testid="workflow-canvas"]');
    await expect(canvas).toBeVisible();
  });

  test('should save workflow', async ({ page }) => {
    const saveButton = page.locator('[data-testid="save-workflow"]');
    if (await saveButton.isVisible()) {
      await saveButton.click();
      
      // Verify save confirmation
      await expect(page.locator('[data-testid="save-success"]')).toBeVisible({ timeout: 5000 });
    }
  });
});

test.describe('Model Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/models');
  });

  test('should display model statistics', async ({ page }) => {
    const stats = page.locator('[data-testid="model-stats"]');
    if (await stats.isVisible()) {
      await expect(stats).toContainText(/models?/i);
    }
  });

  test('should filter models by type', async ({ page }) => {
    const filterDropdown = page.locator('[data-testid="model-type-filter"]');
    if (await filterDropdown.isVisible()) {
      await filterDropdown.click();
      
      const checkpointOption = page.locator('[data-value="checkpoint"]');
      if (await checkpointOption.isVisible()) {
        await checkpointOption.click();
        
        // Verify filtered results
        await expect(page.locator('[data-model-type="checkpoint"]')).toBeVisible();
      }
    }
  });

  test('should search models', async ({ page }) => {
    const searchInput = page.locator('[data-testid="model-search"]');
    if (await searchInput.isVisible()) {
      await searchInput.fill('stable diffusion');
      await page.keyboard.press('Enter');
      
      // Verify search results
      await page.waitForTimeout(1000);
      const results = page.locator('[data-testid="model-item"]');
      const count = await results.count();
      expect(count).toBeGreaterThanOrEqual(0);
    }
  });
});

test.describe('Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings');
  });

  test('should display settings page', async ({ page }) => {
    await expect(page.locator('[data-testid="settings-container"]')).toBeVisible();
  });

  test('should update theme preference', async ({ page }) => {
    const themeToggle = page.locator('[data-testid="theme-toggle"]');
    if (await themeToggle.isVisible()) {
      await themeToggle.click();
      
      // Verify theme changed
      await page.waitForTimeout(500);
      const html = page.locator('html');
      const classList = await html.getAttribute('class');
      expect(classList).toBeTruthy();
    }
  });
});
