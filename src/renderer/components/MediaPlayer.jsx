import React, { useRef, useState, useEffect } from 'react';
import '../styles/MediaPlayer.css';

/**
 * Universal Media Player Component
 * Supports video, audio, and image viewing
 */
function MediaPlayer({ type, src, alt, onClose }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const mediaRef = type === 'video' ? videoRef : audioRef;

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;

    const updateTime = () => setCurrentTime(media.currentTime);
    const updateDuration = () => setDuration(media.duration);
    const handleEnded = () => setIsPlaying(false);

    media.addEventListener('timeupdate', updateTime);
    media.addEventListener('loadedmetadata', updateDuration);
    media.addEventListener('ended', handleEnded);

    return () => {
      media.removeEventListener('timeupdate', updateTime);
      media.removeEventListener('loadedmetadata', updateDuration);
      media.removeEventListener('ended', handleEnded);
    };
  }, [type]);

  const togglePlay = () => {
    const media = mediaRef.current;
    if (!media) return;

    if (isPlaying) {
      media.pause();
    } else {
      media.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e) => {
    const media = mediaRef.current;
    if (!media) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    media.currentTime = pos * duration;
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (mediaRef.current) {
      mediaRef.current.volume = newVolume;
    }
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const media = mediaRef.current;
    if (!media) return;

    if (isMuted) {
      media.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      media.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (type === 'image') {
    return (
      <div className="media-player image-viewer">
        <div className="media-header">
          <span className="media-title">{alt || 'Image'}</span>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="image-container">
          <img src={src} alt={alt} />
        </div>
        <div className="image-actions">
          <button className="action-btn" title="Download">💾 Download</button>
          <button className="action-btn" title="Copy">📋 Copy</button>
          <button className="action-btn" title="Share">🔗 Share</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`media-player ${type}-player`}>
      <div className="media-header">
        <span className="media-title">{type === 'video' ? '🎬 Video' : '🎵 Audio'}</span>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      <div className="media-content">
        {type === 'video' ? (
          <video ref={videoRef} src={src} />
        ) : (
          <>
            <audio ref={audioRef} src={src} />
            <div className="audio-visualizer">
              <div className="waveform">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="waveform-bar"
                    style={{
                      height: `${isPlaying ? Math.random() * 100 : 30}%`,
                      animationDelay: `${i * 0.05}s`
                    }}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="media-controls">
        <button className="control-btn play-btn" onClick={togglePlay}>
          {isPlaying ? '⏸️' : '▶️'}
        </button>

        <div className="time-display">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>

        <div className="progress-bar" onClick={handleSeek}>
          <div
            className="progress-fill"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          />
        </div>

        <button className="control-btn volume-btn" onClick={toggleMute}>
          {isMuted ? '🔇' : volume > 0.5 ? '🔊' : '🔉'}
        </button>

        <input
          type="range"
          className="volume-slider"
          min="0"
          max="1"
          step="0.01"
          value={isMuted ? 0 : volume}
          onChange={handleVolumeChange}
        />

        <button className="control-btn" title="Download">💾</button>
      </div>
    </div>
  );
}

export default MediaPlayer;
