import { useState, useCallback } from 'react';
import apiService from '../services/api';

/**
 * Custom hook for workflow management
 */
export function useWorkflow() {
  const [workflow, setWorkflow] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [results, setResults] = useState([]);

  const executeWorkflow = useCallback(async (workflowData, options = {}) => {
    setIsExecuting(true);
    setError(null);
    setProgress(0);

    try {
      // Listen for progress updates
      const progressHandler = (data) => {
        setProgress(data.progress || 0);
      };
      apiService.on('progress', progressHandler);

      // Execute workflow
      const result = await apiService.executeWorkflow(workflowData, options);
      
      setResults(prev => [...prev, result]);
      setProgress(100);

      // Cleanup listener
      apiService.off('progress', progressHandler);

      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsExecuting(false);
    }
  }, []);

  const clearResults = useCallback(() => {
    setResults([]);
  }, []);

  return {
    workflow,
    setWorkflow,
    isExecuting,
    progress,
    error,
    results,
    executeWorkflow,
    clearResults
  };
}
