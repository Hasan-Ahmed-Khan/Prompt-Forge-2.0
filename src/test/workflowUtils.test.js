import { describe, it, expect } from 'vitest';
import { validateWorkflow, generateSimpleWorkflow } from '../renderer/utils/workflowUtils';

describe('workflowUtils', () => {
  describe('validateWorkflow', () => {
    it('should validate a correct workflow', () => {
      const workflow = {
        "1": {
          "class_type": "CheckpointLoaderSimple",
          "inputs": {
            "ckpt_name": "model.safetensors"
          }
        }
      };

      const result = validateWorkflow(workflow);
      expect(result.valid).toBe(true);
    });

    it('should reject invalid workflow', () => {
      const workflow = {
        "1": {
          "inputs": {}
        }
      };

      const result = validateWorkflow(workflow);
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });

  describe('generateSimpleWorkflow', () => {
    it('should generate a valid workflow from prompt', () => {
      const prompt = "a beautiful landscape";
      const workflow = generateSimpleWorkflow(prompt);

      expect(workflow).toBeDefined();
      expect(workflow["1"].class_type).toBe("CheckpointLoaderSimple");
      expect(workflow["2"].inputs.text).toBe(prompt);
      expect(workflow["7"].class_type).toBe("SaveImage");
    });

    it('should accept custom options', () => {
      const prompt = "test prompt";
      const options = {
        steps: 50,
        cfg: 8.5,
        width: 512,
        height: 512
      };

      const workflow = generateSimpleWorkflow(prompt, options);

      expect(workflow["5"].inputs.steps).toBe(50);
      expect(workflow["5"].inputs.cfg).toBe(8.5);
      expect(workflow["4"].inputs.width).toBe(512);
      expect(workflow["4"].inputs.height).toBe(512);
    });
  });
});
