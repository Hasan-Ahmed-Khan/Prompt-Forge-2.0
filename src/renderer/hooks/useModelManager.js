/**
 * React Hook for ModelManager
 * Provides easy access to ModelManager functionality in React components
 */

import { useState, useEffect, useCallback } from 'react';
const modelManagerAPI = require('../api/modelManagerAPI');

/**
 * Hook for accessing all models
 */
export function useModels(options = {}) {
  const { type = null, autoScan = false } = options;
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadModels = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data;
      if (type) {
        data = await modelManagerAPI.getModelsByType(type);
      } else {
        data = await modelManagerAPI.getAllModels();
      }
      
      setModels(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    loadModels();

    // Listen for scan completion
    const handleScanCompleted = () => {
      loadModels();
    };

    modelManagerAPI.on('scan-completed', handleScanCompleted);

    return () => {
      modelManagerAPI.off('scan-completed', handleScanCompleted);
    };
  }, [loadModels]);

  // Auto-scan on mount if requested
  useEffect(() => {
    if (autoScan) {
      modelManagerAPI.scanModels();
    }
  }, [autoScan]);

  return { models, loading, error, reload: loadModels };
}

/**
 * Hook for model search
 */
export function useModelSearch() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const search = useCallback(async (query, options = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await modelManagerAPI.searchModels(query, options);
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const filter = useCallback(async (criteria) => {
    try {
      setLoading(true);
      setError(null);
      const data = await modelManagerAPI.filterModels(criteria);
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { results, loading, error, search, filter };
}

/**
 * Hook for model downloads
 */
export function useModelDownloads() {
  const [downloads, setDownloads] = useState([]);
  const [statistics, setStatistics] = useState(null);

  const loadDownloads = useCallback(async () => {
    const data = await modelManagerAPI.getActiveDownloads();
    setDownloads(data);
    
    const stats = await modelManagerAPI.getDownloadStatistics();
    setStatistics(stats);
  }, []);

  useEffect(() => {
    loadDownloads();

    // Listen for download events
    const handleDownloadProgress = () => {
      loadDownloads();
    };

    modelManagerAPI.on('download-started', handleDownloadProgress);
    modelManagerAPI.on('download-progress', handleDownloadProgress);
    modelManagerAPI.on('download-completed', handleDownloadProgress);
    modelManagerAPI.on('download-failed', handleDownloadProgress);
    modelManagerAPI.on('download-cancelled', handleDownloadProgress);

    return () => {
      modelManagerAPI.off('download-started', handleDownloadProgress);
      modelManagerAPI.off('download-progress', handleDownloadProgress);
      modelManagerAPI.off('download-completed', handleDownloadProgress);
      modelManagerAPI.off('download-failed', handleDownloadProgress);
      modelManagerAPI.off('download-cancelled', handleDownloadProgress);
    };
  }, [loadDownloads]);

  const downloadModel = useCallback(async (url, options = {}) => {
    return await modelManagerAPI.downloadModel(url, options);
  }, []);

  const cancelDownload = useCallback(async (downloadId) => {
    return await modelManagerAPI.cancelDownload(downloadId);
  }, []);

  const pauseDownload = useCallback(async (downloadId) => {
    return await modelManagerAPI.pauseDownload(downloadId);
  }, []);

  const resumeDownload = useCallback(async (downloadId) => {
    return await modelManagerAPI.resumeDownload(downloadId);
  }, []);

  return {
    downloads,
    statistics,
    downloadModel,
    cancelDownload,
    pauseDownload,
    resumeDownload,
    reload: loadDownloads
  };
}

/**
 * Hook for model statistics
 */
export function useModelStatistics() {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);
      const data = await modelManagerAPI.getStatistics();
      setStatistics(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatistics();

    // Reload on scan completion
    const handleScanCompleted = () => {
      loadStatistics();
    };

    modelManagerAPI.on('scan-completed', handleScanCompleted);

    return () => {
      modelManagerAPI.off('scan-completed', handleScanCompleted);
    };
  }, [loadStatistics]);

  return { statistics, loading, reload: loadStatistics };
}

/**
 * Hook for model tags
 */
export function useModelTags() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTags = useCallback(async () => {
    try {
      setLoading(true);
      const data = await modelManagerAPI.getAllTags();
      setTags(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTags();

    // Reload on tag changes
    const handleTagChanged = () => {
      loadTags();
    };

    modelManagerAPI.on('tag-added', handleTagChanged);
    modelManagerAPI.on('tag-removed', handleTagChanged);

    return () => {
      modelManagerAPI.off('tag-added', handleTagChanged);
      modelManagerAPI.off('tag-removed', handleTagChanged);
    };
  }, [loadTags]);

  const addTag = useCallback(async (modelId, tag) => {
    return await modelManagerAPI.addTag(modelId, tag);
  }, []);

  const removeTag = useCallback(async (modelId, tag) => {
    return await modelManagerAPI.removeTag(modelId, tag);
  }, []);

  return { tags, loading, addTag, removeTag, reload: loadTags };
}

/**
 * Hook for favorites
 */
export function useFavorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = useCallback(async () => {
    try {
      setLoading(true);
      const data = await modelManagerAPI.getFavoriteModels();
      setFavorites(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();

    // Reload on favorite changes
    const handleFavoriteToggled = () => {
      loadFavorites();
    };

    modelManagerAPI.on('favorite-toggled', handleFavoriteToggled);

    return () => {
      modelManagerAPI.off('favorite-toggled', handleFavoriteToggled);
    };
  }, [loadFavorites]);

  const toggleFavorite = useCallback(async (modelId) => {
    return await modelManagerAPI.toggleFavorite(modelId);
  }, []);

  return { favorites, loading, toggleFavorite, reload: loadFavorites };
}

/**
 * Hook for scan status
 */
export function useScanStatus() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      const data = await modelManagerAPI.getScanStatus();
      setStatus(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();

    // Update on scan events
    const handleScanEvent = () => {
      loadStatus();
    };

    modelManagerAPI.on('scan-started', handleScanEvent);
    modelManagerAPI.on('scan-completed', handleScanEvent);
    modelManagerAPI.on('scan-failed', handleScanEvent);

    return () => {
      modelManagerAPI.off('scan-started', handleScanEvent);
      modelManagerAPI.off('scan-completed', handleScanEvent);
      modelManagerAPI.off('scan-failed', handleScanEvent);
    };
  }, [loadStatus]);

  const scanModels = useCallback(async (options = {}) => {
    return await modelManagerAPI.scanModels(options);
  }, []);

  return { status, loading, scanModels, reload: loadStatus };
}
