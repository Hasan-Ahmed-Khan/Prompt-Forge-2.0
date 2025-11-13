/**
 * SaveVideo - Save video to disk
 */

const BaseNode = require('../BaseNode');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class SaveVideo extends BaseNode {
  static INPUT_TYPES() {
    return {
      required: {
        video: ['VIDEO'],
      },
      optional: {
        filename_prefix: ['STRING', { default: 'video' }],
      },
    };
  }

  static get RETURN_TYPES() {
    return [];
  }

  static get FUNCTION() {
    return 'save_video';
  }

  static get CATEGORY() {
    return 'video';
  }

  static get OUTPUT_NODE() {
    return true;
  }

  static get DISPLAY_NAME() {
    return 'Save Video';
  }

  static get DESCRIPTION() {
    return 'Save generated video to disk';
  }

  async save_video(video, filename_prefix = 'video') {
    // Get output directory
    const userDataPath = app.getPath('userData');
    const outputDir = path.join(userDataPath, 'output', 'videos');
    
    // Create output directory if it doesn't exist
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Create date-based subdirectory
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0];
    const dateDir = path.join(outputDir, dateStr);
    
    if (!fs.existsSync(dateDir)) {
      fs.mkdirSync(dateDir, { recursive: true });
    }

    // Generate filename
    const timestamp = Date.now();
    const filename = `${filename_prefix}_${timestamp}.mp4`;
    const outputPath = path.join(dateDir, filename);

    // Copy video from temp location to output directory
    if (video.video_path && fs.existsSync(video.video_path)) {
      fs.copyFileSync(video.video_path, outputPath);
      
      // Clean up temp file
      try {
        fs.unlinkSync(video.video_path);
      } catch (err) {
        console.warn('Failed to delete temp video file:', err);
      }
    } else {
      throw new Error('Video file not found');
    }

    console.log(`Video saved to: ${outputPath}`);

    return [];
  }
}

module.exports = SaveVideo;
