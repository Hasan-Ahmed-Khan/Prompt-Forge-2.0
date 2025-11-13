import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

/**
 * Custom hook for managing generation progress and queue
 * Requirements: 8.3, 3.3, 3.4
 */
export function useProgress() {
  const [queue, setQueue] = useState([]);
  const [currentTask, setCurrentTask] = useState(null);
  const [progressData, setProgressData] = useState({});
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connect to WebSocket
    api.connectWebSocket();
    setIsConnected(true);

    // Progress event handler
    const handleProgress = (data) => {
      setProgressData(prev => ({
        ...prev,
        [data.taskId]: {
          progress: data.progress,
          currentNode: data.currentNode,
          preview: data.preview,
          eta: data.eta,
          timestamp: Date.now()
        }
      }));
    };

    // Task started handler
    const handleTaskStarted = (data) => {
      setCurrentTask(data.task);
      setQueue(prev => prev.filter(t => t.id !== data.task.id));
    };

    // Task completed handler
    const handleTaskCompleted = (data) => {
      setCurrentTask(null);
      setProgressData(prev => {
        const newData = { ...prev };
        delete newData[data.taskId];
        return newData;
      });
    };

    // Task failed handler
    const handleTaskFailed = (data) => {
      setQueue(prev => prev.map(t => 
        t.id === data.taskId 
          ? { ...t, status: 'failed', error: data.error }
          : t
      ));
      
      if (currentTask?.id === data.taskId) {
        setCurrentTask(null);
      }
    };

    // Queue updated handler
    const handleQueueUpdated = (data) => {
      setQueue(data.queue);
    };

    // Register event listeners
    api.on('progress', handleProgress);
    api.on('task_started', handleTaskStarted);
    api.on('task_completed', handleTaskCompleted);
    api.on('task_failed', handleTaskFailed);
    api.on('queue_updated', handleQueueUpdated);

    // Cleanup
    return () => {
      api.off('progress', handleProgress);
      api.off('task_started', handleTaskStarted);
      api.off('task_completed', handleTaskCompleted);
      api.off('task_failed', handleTaskFailed);
      api.off('queue_updated', handleQueueUpdated);
    };
  }, []);

  // Add task to queue
  const addTask = useCallback((task) => {
    setQueue(prev => [...prev, task]);
  }, []);

  // Remove task from queue
  const removeTask = useCallback((taskId) => {
    setQueue(prev => prev.filter(t => t.id !== taskId));
  }, []);

  // Clear queue
  const clearQueue = useCallback(() => {
    setQueue([]);
  }, []);

  // Get progress for specific task
  const getTaskProgress = useCallback((taskId) => {
    return progressData[taskId] || null;
  }, [progressData]);

  // Get total active tasks
  const getActiveTaskCount = useCallback(() => {
    return queue.length + (currentTask ? 1 : 0);
  }, [queue, currentTask]);

  return {
    queue,
    currentTask,
    progressData,
    isConnected,
    addTask,
    removeTask,
    clearQueue,
    getTaskProgress,
    getActiveTaskCount
  };
}

export default useProgress;
