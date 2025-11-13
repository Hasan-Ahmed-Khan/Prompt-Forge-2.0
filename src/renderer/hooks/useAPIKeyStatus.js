import { useState, useEffect } from 'react';

/**
 * Hook to check API key availability
 * Returns which providers have API keys configured
 */
function useAPIKeyStatus() {
  const [apiKeyStatus, setApiKeyStatus] = useState({
    openai: false,
    gemini: false,
    anthropic: false,
    cohere: false,
    stabilityai: false,
    loading: true
  });

  useEffect(() => {
    checkAPIKeys();
  }, []);

  const checkAPIKeys = async () => {
    try {
      if (!window.electron?.ipcRenderer?.invoke) {
        setApiKeyStatus(prev => ({ ...prev, loading: false }));
        return;
      }

      const apiConfig = await window.electron.ipcRenderer.invoke('get-api-config');
      
      setApiKeyStatus({
        openai: !!(apiConfig?.openai?.apiKey),
        gemini: !!(apiConfig?.gemini?.apiKey),
        anthropic: !!(apiConfig?.anthropic?.apiKey),
        cohere: !!(apiConfig?.cohere?.apiKey),
        stabilityai: !!(apiConfig?.stabilityAI?.apiKey || apiConfig?.stabilityai?.apiKey),
        loading: false
      });
    } catch (error) {
      console.error('Failed to check API keys:', error);
      setApiKeyStatus(prev => ({ ...prev, loading: false }));
    }
  };

  const hasAnyAPIKey = () => {
    return apiKeyStatus.openai || 
           apiKeyStatus.gemini || 
           apiKeyStatus.anthropic || 
           apiKeyStatus.cohere || 
           apiKeyStatus.stabilityai;
  };

  const getMissingProviders = () => {
    const missing = [];
    if (!apiKeyStatus.openai) missing.push('OpenAI');
    if (!apiKeyStatus.gemini) missing.push('Google Gemini');
    if (!apiKeyStatus.anthropic) missing.push('Anthropic Claude');
    if (!apiKeyStatus.cohere) missing.push('Cohere');
    if (!apiKeyStatus.stabilityai) missing.push('Stability AI');
    return missing;
  };

  const getConfiguredProviders = () => {
    const configured = [];
    if (apiKeyStatus.openai) configured.push('OpenAI');
    if (apiKeyStatus.gemini) configured.push('Google Gemini');
    if (apiKeyStatus.anthropic) configured.push('Anthropic Claude');
    if (apiKeyStatus.cohere) configured.push('Cohere');
    if (apiKeyStatus.stabilityai) configured.push('Stability AI');
    return configured;
  };

  return {
    ...apiKeyStatus,
    hasAnyAPIKey: hasAnyAPIKey(),
    missingProviders: getMissingProviders(),
    configuredProviders: getConfiguredProviders(),
    refresh: checkAPIKeys
  };
}

export default useAPIKeyStatus;

