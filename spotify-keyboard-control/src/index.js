#!/usr/bin/env node

/**
 * Spotify Keyboard Controller
 *
 * Captures Apple keyboard media keys and volume controls
 * and sends corresponding commands to Spotify.
 *
 * Works on:
 * - macOS: Full media key capture via CGEventTap
 * - Linux: Command-line interface for desktop environment integration
 *
 * Usage:
 *   npm start                 # Start media key listener
 *   node src/index.js [cmd]   # Run single command
 *
 * Commands:
 *   play-pause, play, pause, next, previous
 *   volume-up, volume-down, mute
 *   status, track
 */

const SpotifyController = require('./spotify');
const MediaKeyListener = require('./media-keys');

const spotify = new SpotifyController();

/**
 * Handle a single command
 */
async function handleCommand(command) {
  switch (command) {
    case 'play-pause':
    case 'MEDIA_PLAY_PAUSE':
      await spotify.playPause();
      break;
    case 'play':
      await spotify.play();
      break;
    case 'pause':
      await spotify.pause();
      break;
    case 'next':
    case 'MEDIA_NEXT':
      await spotify.nextTrack();
      break;
    case 'previous':
    case 'prev':
    case 'MEDIA_PREVIOUS':
      await spotify.previousTrack();
      break;
    case 'volume-up':
    case 'vol-up':
    case 'VOLUME_UP':
      await spotify.volumeUp();
      break;
    case 'volume-down':
    case 'vol-down':
    case 'VOLUME_DOWN':
      await spotify.volumeDown();
      break;
    case 'mute':
    case 'VOLUME_MUTE':
      await spotify.mute();
      break;
    case 'status':
      const state = await spotify.getPlayerState();
      const volume = await spotify.getVolume();
      console.log(`State: ${state}`);
      console.log(`Volume: ${volume}%`);
      break;
    case 'track':
      const track = await spotify.getCurrentTrack();
      if (track) {
        console.log(`Now playing: ${track.name}`);
        console.log(`Artist: ${track.artist}`);
        console.log(`Album: ${track.album}`);
      } else {
        console.log('No track playing');
      }
      break;
    case 'launch':
      await spotify.launch();
      break;
    default:
      console.log(`Unknown command: ${command}`);
      showHelp();
  }
}

/**
 * Show help message
 */
function showHelp() {
  console.log(`
Spotify Keyboard Controller
===========================

Usage:
  npm start              Start media key listener (macOS)
  node src/index.js CMD  Run a single command

Commands:
  play-pause    Toggle play/pause
  play          Start playing
  pause         Pause playback
  next          Skip to next track
  previous      Go to previous track
  volume-up     Increase volume by 10%
  volume-down   Decrease volume by 10%
  mute          Mute (set volume to 0)
  status        Show player state and volume
  track         Show current track info
  launch        Open Spotify

Media Key Listener:
  On macOS, this will capture Apple keyboard media keys:
  - Play/Pause (F8 or ⏯)
  - Next Track (F9 or ⏭)
  - Previous Track (F7 or ⏮)
  - Volume Up (F12 or 🔊)
  - Volume Down (F11 or 🔉)
  - Mute (F10 or 🔇)

Note: macOS requires Accessibility permissions.
      Go to System Preferences > Security & Privacy > Accessibility
      and add Terminal (or your terminal app) to the allowed list.
`);
}

/**
 * Main entry point
 */
async function main() {
  const args = process.argv.slice(2);

  // Check if Spotify is running
  const running = await spotify.isRunning();
  if (!running) {
    console.log('Spotify is not running. Launching...');
    await spotify.launch();
    // Wait a moment for Spotify to start
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Single command mode
  if (args.length > 0) {
    const command = args[0].toLowerCase();
    if (command === '--help' || command === '-h' || command === 'help') {
      showHelp();
      return;
    }
    await handleCommand(command);
    return;
  }

  // Interactive media key listener mode
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Spotify Keyboard Controller          ║');
  console.log('║   Listening for Apple media keys...    ║');
  console.log('╚════════════════════════════════════════╝');
  console.log('');

  // Show current track
  const track = await spotify.getCurrentTrack();
  if (track) {
    console.log(`Now playing: ${track.name} - ${track.artist}`);
    console.log('');
  }

  const listener = new MediaKeyListener();

  listener.on('ready', () => {
    console.log('Press media keys to control Spotify...');
    console.log('Press Ctrl+C to exit\n');
  });

  listener.on('key', async (key) => {
    try {
      await handleCommand(key);

      // Show track info after navigation
      if (key === 'MEDIA_NEXT' || key === 'MEDIA_PREVIOUS') {
        await new Promise(resolve => setTimeout(resolve, 500));
        const track = await spotify.getCurrentTrack();
        if (track) {
          console.log(`   ${track.name} - ${track.artist}`);
        }
      }
    } catch (error) {
      console.error('Error:', error.message);
    }
  });

  listener.on('stopped', () => {
    console.log('Listener stopped');
    process.exit(0);
  });

  // Handle shutdown
  process.on('SIGINT', () => {
    console.log('\nShutting down...');
    listener.stop();
    process.exit(0);
  });

  // Start listening
  listener.start();
}

// Run
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
