# Spotify Keyboard Controller

Control Spotify with Apple keyboard media keys and volume controls.

## Features

- **Media Keys**: Play/Pause, Next, Previous track
- **Volume Control**: Volume Up, Volume Down, Mute
- **Track Info**: Display current track information
- **Cross-Platform**: macOS (full support), Linux (CLI mode)

## Installation

```bash
cd spotify-keyboard-control
npm install
```

## Usage

### Interactive Mode (macOS)

Start the media key listener:

```bash
npm start
```

This captures Apple keyboard media keys:
- **F8 / ⏯** - Play/Pause
- **F9 / ⏭** - Next Track
- **F7 / ⏮** - Previous Track
- **F12 / 🔊** - Volume Up
- **F11 / 🔉** - Volume Down
- **F10 / 🔇** - Mute

### Command Mode

Run individual commands:

```bash
node src/index.js play-pause
node src/index.js next
node src/index.js previous
node src/index.js volume-up
node src/index.js volume-down
node src/index.js mute
node src/index.js status
node src/index.js track
```

## macOS Permissions

To capture media keys, you need to grant Accessibility permissions:

1. Go to **System Preferences** > **Security & Privacy** > **Privacy**
2. Select **Accessibility** from the left sidebar
3. Click the lock icon and enter your password
4. Add your terminal app (Terminal, iTerm2, etc.) to the list

## How It Works

### macOS
Uses CGEventTap via a compiled Swift helper to intercept system-wide media key events. Commands are sent to Spotify via AppleScript.

### Linux
Uses D-Bus to communicate with Spotify's MPRIS interface. Media key binding should be configured through your desktop environment.

## API

The SpotifyController class provides these methods:

- `playPause()` - Toggle play/pause
- `play()` - Start playback
- `pause()` - Pause playback
- `nextTrack()` - Skip to next track
- `previousTrack()` - Go to previous track
- `volumeUp(step)` - Increase volume
- `volumeDown(step)` - Decrease volume
- `setVolume(level)` - Set volume (0-100)
- `mute()` - Mute (set volume to 0)
- `getCurrentTrack()` - Get current track info
- `getPlayerState()` - Get player state
- `isRunning()` - Check if Spotify is running
- `launch()` - Launch Spotify

## License

MIT
