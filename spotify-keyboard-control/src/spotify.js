const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

/**
 * Spotify Controller using AppleScript (macOS)
 * Controls Spotify playback and volume via system commands
 */
class SpotifyController {
  constructor() {
    this.platform = process.platform;
  }

  /**
   * Execute AppleScript command (macOS)
   */
  async runAppleScript(script) {
    if (this.platform !== 'darwin') {
      throw new Error('AppleScript only available on macOS');
    }
    try {
      const { stdout } = await execAsync(`osascript -e '${script}'`);
      return stdout.trim();
    } catch (error) {
      console.error('AppleScript error:', error.message);
      throw error;
    }
  }

  /**
   * Execute D-Bus command (Linux)
   */
  async runDBus(method, args = '') {
    if (this.platform !== 'linux') {
      throw new Error('D-Bus only available on Linux');
    }
    try {
      const cmd = `dbus-send --print-reply --dest=org.mpris.MediaPlayer2.spotify /org/mpris/MediaPlayer2 org.mpris.MediaPlayer2.Player.${method} ${args}`;
      const { stdout } = await execAsync(cmd);
      return stdout.trim();
    } catch (error) {
      console.error('D-Bus error:', error.message);
      throw error;
    }
  }

  /**
   * Play/Pause toggle
   */
  async playPause() {
    console.log('>> Play/Pause');
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to playpause');
    } else if (this.platform === 'linux') {
      return this.runDBus('PlayPause');
    }
  }

  /**
   * Play
   */
  async play() {
    console.log('>> Play');
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to play');
    } else if (this.platform === 'linux') {
      return this.runDBus('Play');
    }
  }

  /**
   * Pause
   */
  async pause() {
    console.log('>> Pause');
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to pause');
    } else if (this.platform === 'linux') {
      return this.runDBus('Pause');
    }
  }

  /**
   * Next track
   */
  async nextTrack() {
    console.log('>> Next Track');
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to next track');
    } else if (this.platform === 'linux') {
      return this.runDBus('Next');
    }
  }

  /**
   * Previous track
   */
  async previousTrack() {
    console.log('>> Previous Track');
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to previous track');
    } else if (this.platform === 'linux') {
      return this.runDBus('Previous');
    }
  }

  /**
   * Get current volume (0-100)
   */
  async getVolume() {
    if (this.platform === 'darwin') {
      const volume = await this.runAppleScript('tell application "Spotify" to sound volume');
      return parseInt(volume, 10);
    }
    return 50; // Default for unsupported platforms
  }

  /**
   * Set volume (0-100)
   */
  async setVolume(level) {
    const volume = Math.max(0, Math.min(100, level));
    console.log(`>> Volume: ${volume}%`);
    if (this.platform === 'darwin') {
      return this.runAppleScript(`tell application "Spotify" to set sound volume to ${volume}`);
    }
  }

  /**
   * Increase volume by step
   */
  async volumeUp(step = 10) {
    const current = await this.getVolume();
    return this.setVolume(current + step);
  }

  /**
   * Decrease volume by step
   */
  async volumeDown(step = 10) {
    const current = await this.getVolume();
    return this.setVolume(current - step);
  }

  /**
   * Mute (set volume to 0)
   */
  async mute() {
    console.log('>> Mute');
    return this.setVolume(0);
  }

  /**
   * Get current track info
   */
  async getCurrentTrack() {
    if (this.platform === 'darwin') {
      try {
        const name = await this.runAppleScript('tell application "Spotify" to name of current track');
        const artist = await this.runAppleScript('tell application "Spotify" to artist of current track');
        const album = await this.runAppleScript('tell application "Spotify" to album of current track');
        return { name, artist, album };
      } catch (error) {
        return null;
      }
    }
    return null;
  }

  /**
   * Get player state (playing, paused, stopped)
   */
  async getPlayerState() {
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to player state as string');
    }
    return 'unknown';
  }

  /**
   * Check if Spotify is running
   */
  async isRunning() {
    if (this.platform === 'darwin') {
      const result = await this.runAppleScript(
        'tell application "System Events" to (name of processes) contains "Spotify"'
      );
      return result === 'true';
    } else if (this.platform === 'linux') {
      try {
        await execAsync('pgrep -x spotify');
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * Launch Spotify
   */
  async launch() {
    console.log('>> Launching Spotify');
    if (this.platform === 'darwin') {
      return this.runAppleScript('tell application "Spotify" to activate');
    } else if (this.platform === 'linux') {
      return execAsync('spotify &');
    }
  }
}

module.exports = SpotifyController;
