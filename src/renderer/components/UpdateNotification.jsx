/**
 * Update Notification Component
 * Displays update notifications and progress
 */

import React, { useState, useEffect } from 'react';
import updateService from '../services/updateService';

const UpdateNotification = () => {
  const [status, setStatus] = useState({
    isChecking: false,
    isDownloading: false,
    updateAvailable: false,
    updateInfo: null,
    downloadProgress: 0,
    currentVersion: null
  });
  
  const [showNotification, setShowNotification] = useState(false);
  const [notificationType, setNotificationType] = useState('info'); // 'info', 'downloading', 'ready'
  
  useEffect(() => {
    // Load initial status
    loadStatus();
    
    // Set up event listeners
    updateService.on('update-checking', handleUpdateChecking);
    updateService.on('update-available', handleUpdateAvailable);
    updateService.on('update-not-available', handleUpdateNotAvailable);
    updateService.on('update-download-progress', handleDownloadProgress);
    updateService.on('update-downloaded', handleUpdateDownloaded);
    updateService.on('update-error', handleUpdateError);
    
    return () => {
      updateService.off('update-checking', handleUpdateChecking);
      updateService.off('update-available', handleUpdateAvailable);
      updateService.off('update-not-available', handleUpdateNotAvailable);
      updateService.off('update-download-progress', handleDownloadProgress);
      updateService.off('update-downloaded', handleUpdateDownloaded);
      updateService.off('update-error', handleUpdateError);
    };
  }, []);
  
  const loadStatus = async () => {
    try {
      const currentStatus = await updateService.getStatus();
      setStatus(currentStatus);
    } catch (error) {
      console.error('Failed to load update status:', error);
    }
  };
  
  const handleUpdateChecking = () => {
    setStatus(prev => ({ ...prev, isChecking: true }));
  };
  
  const handleUpdateAvailable = (info) => {
    setStatus(prev => ({
      ...prev,
      isChecking: false,
      updateAvailable: true,
      updateInfo: info
    }));
    setNotificationType('info');
    setShowNotification(true);
  };
  
  const handleUpdateNotAvailable = () => {
    setStatus(prev => ({
      ...prev,
      isChecking: false,
      updateAvailable: false
    }));
  };
  
  const handleDownloadProgress = (progressObj) => {
    setStatus(prev => ({
      ...prev,
      isDownloading: true,
      downloadProgress: progressObj.percent
    }));
    setNotificationType('downloading');
    setShowNotification(true);
  };
  
  const handleUpdateDownloaded = (info) => {
    setStatus(prev => ({
      ...prev,
      isDownloading: false,
      downloadProgress: 100
    }));
    setNotificationType('ready');
    setShowNotification(true);
  };
  
  const handleUpdateError = (error) => {
    setStatus(prev => ({
      ...prev,
      isChecking: false,
      isDownloading: false
    }));
    console.error('Update error:', error);
  };
  
  const handleDownload = async () => {
    try {
      await updateService.downloadUpdate();
    } catch (error) {
      console.error('Failed to download update:', error);
    }
  };
  
  const handleInstall = async () => {
    try {
      await updateService.installUpdate();
    } catch (error) {
      console.error('Failed to install update:', error);
    }
  };
  
  const handleDismiss = () => {
    setShowNotification(false);
  };
  
  const handleSkip = async () => {
    if (status.updateInfo) {
      try {
        await updateService.skipVersion(status.updateInfo.version);
        setShowNotification(false);
      } catch (error) {
        console.error('Failed to skip version:', error);
      }
    }
  };
  
  if (!showNotification) {
    return null;
  }
  
  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md">
      <div className="bg-gray-800 rounded-lg shadow-lg border border-gray-700 p-4">
        {/* Update Available */}
        {notificationType === 'info' && (
          <>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <h3 className="text-sm font-medium text-white">
                  Update Available
                </h3>
                <div className="mt-2 text-sm text-gray-300">
                  <p>
                    Version {status.updateInfo?.version} is now available.
                    You have version {status.currentVersion}.
                  </p>
                </div>
                <div className="mt-4 flex space-x-2">
                  <button
                    onClick={handleDownload}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                  >
                    Download
                  </button>
                  <button
                    onClick={handleDismiss}
                    className="px-3 py-1.5 bg-gray-700 text-white text-sm rounded hover:bg-gray-600 transition-colors"
                  >
                    Later
                  </button>
                  <button
                    onClick={handleSkip}
                    className="px-3 py-1.5 bg-gray-700 text-white text-sm rounded hover:bg-gray-600 transition-colors"
                  >
                    Skip
                  </button>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-300"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </>
        )}
        
        {/* Downloading */}
        {notificationType === 'downloading' && (
          <>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <h3 className="text-sm font-medium text-white">
                  Downloading Update
                </h3>
                <div className="mt-2">
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${status.downloadProgress}%` }}
                    ></div>
                  </div>
                  <p className="mt-1 text-xs text-gray-400">
                    {Math.round(status.downloadProgress)}% complete
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
        
        {/* Ready to Install */}
        {notificationType === 'ready' && (
          <>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <h3 className="text-sm font-medium text-white">
                  Update Ready
                </h3>
                <div className="mt-2 text-sm text-gray-300">
                  <p>
                    The update has been downloaded and is ready to install.
                  </p>
                </div>
                <div className="mt-4 flex space-x-2">
                  <button
                    onClick={handleInstall}
                    className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                  >
                    Restart & Install
                  </button>
                  <button
                    onClick={handleDismiss}
                    className="px-3 py-1.5 bg-gray-700 text-white text-sm rounded hover:bg-gray-600 transition-colors"
                  >
                    Later
                  </button>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-300"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default UpdateNotification;
