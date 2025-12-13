const { exec, spawn } = require('child_process');
const { EventEmitter } = require('events');

/**
 * Media Key codes for Apple keyboards
 * These are the NX_KEYTYPE values from IOKit/hidsystem/ev_keymap.h
 */
const MediaKeyCodes = {
  PLAY_PAUSE: 16,      // NX_KEYTYPE_PLAY
  NEXT: 17,            // NX_KEYTYPE_NEXT / NX_KEYTYPE_FAST
  PREVIOUS: 18,        // NX_KEYTYPE_PREVIOUS / NX_KEYTYPE_REWIND
  VOLUME_UP: 0,        // NX_KEYTYPE_SOUND_UP
  VOLUME_DOWN: 1,      // NX_KEYTYPE_SOUND_DOWN
  MUTE: 7,             // NX_KEYTYPE_MUTE
  BRIGHTNESS_UP: 2,    // NX_KEYTYPE_BRIGHTNESS_UP
  BRIGHTNESS_DOWN: 3,  // NX_KEYTYPE_BRIGHTNESS_DOWN
};

/**
 * Media Key Listener for macOS
 * Uses CGEventTap to intercept media key events
 */
class MediaKeyListener extends EventEmitter {
  constructor() {
    super();
    this.platform = process.platform;
    this.swiftProcess = null;
    this.isListening = false;
  }

  /**
   * Start listening for media key events on macOS
   * Uses a Swift helper to tap into CGEvents
   */
  start() {
    if (this.platform !== 'darwin') {
      console.log('Media key listening is only supported on macOS');
      console.log('On Linux, media keys are handled by the desktop environment');
      this.startLinuxFallback();
      return;
    }

    this.startMacOS();
  }

  /**
   * macOS implementation using Swift CGEventTap
   */
  startMacOS() {
    console.log('Starting macOS media key listener...');
    console.log('Note: You may need to grant Accessibility permissions in System Preferences');

    // Create inline Swift program for media key capture
    const swiftCode = `
import Cocoa
import IOKit
import IOKit.hid

// Media key codes
let NX_KEYTYPE_PLAY: UInt32 = 16
let NX_KEYTYPE_NEXT: UInt32 = 17
let NX_KEYTYPE_PREVIOUS: UInt32 = 18
let NX_KEYTYPE_SOUND_UP: UInt32 = 0
let NX_KEYTYPE_SOUND_DOWN: UInt32 = 1
let NX_KEYTYPE_MUTE: UInt32 = 7

func tapCallback(proxy: CGEventTapProxy, type: CGEventType, event: CGEvent, refcon: UnsafeMutableRawPointer?) -> Unmanaged<CGEvent>? {
    if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
        return Unmanaged.passRetained(event)
    }

    guard let nsEvent = NSEvent(cgEvent: event) else {
        return Unmanaged.passRetained(event)
    }

    if nsEvent.type == .systemDefined && nsEvent.subtype.rawValue == 8 {
        let keyCode = ((nsEvent.data1 & 0xFFFF0000) >> 16)
        let keyFlags = (nsEvent.data1 & 0x0000FFFF)
        let keyState = (((keyFlags & 0xFF00) >> 8)) == 0xA

        if keyState { // Key down
            switch UInt32(keyCode) {
            case NX_KEYTYPE_PLAY:
                print("MEDIA_PLAY_PAUSE")
                fflush(stdout)
            case NX_KEYTYPE_NEXT:
                print("MEDIA_NEXT")
                fflush(stdout)
            case NX_KEYTYPE_PREVIOUS:
                print("MEDIA_PREVIOUS")
                fflush(stdout)
            case NX_KEYTYPE_SOUND_UP:
                print("VOLUME_UP")
                fflush(stdout)
            case NX_KEYTYPE_SOUND_DOWN:
                print("VOLUME_DOWN")
                fflush(stdout)
            case NX_KEYTYPE_MUTE:
                print("VOLUME_MUTE")
                fflush(stdout)
            default:
                break
            }
        }

        // Consume the event to prevent default handling
        return nil
    }

    return Unmanaged.passRetained(event)
}

// Create event tap
let eventMask = (1 << CGEventType.systemDefined.rawValue)
guard let eventTap = CGEvent.tapCreate(
    tap: .cgSessionEventTap,
    place: .headInsertEventTap,
    options: .defaultTap,
    eventsOfInterest: CGEventMask(eventMask),
    callback: tapCallback,
    userInfo: nil
) else {
    print("ERROR: Failed to create event tap. Check Accessibility permissions.")
    exit(1)
}

let runLoopSource = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, eventTap, 0)
CFRunLoopAddSource(CFRunLoopGetCurrent(), runLoopSource, .commonModes)
CGEvent.tapEnable(tap: eventTap, enable: true)

print("READY")
fflush(stdout)

CFRunLoopRun()
`;

    // Write Swift code to temp file and compile
    const fs = require('fs');
    const path = require('path');
    const tempDir = require('os').tmpdir();
    const swiftFile = path.join(tempDir, 'media-key-listener.swift');
    const binaryFile = path.join(tempDir, 'media-key-listener');

    fs.writeFileSync(swiftFile, swiftCode);

    // Compile Swift code
    console.log('Compiling media key listener...');
    exec(`swiftc -o "${binaryFile}" "${swiftFile}" -framework Cocoa -framework IOKit 2>&1`, (error, stdout, stderr) => {
      if (error) {
        console.error('Failed to compile Swift listener:', stderr || stdout);
        console.log('Falling back to polling mode...');
        this.startPollingMode();
        return;
      }

      // Run the compiled binary
      this.swiftProcess = spawn(binaryFile, [], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      this.swiftProcess.stdout.on('data', (data) => {
        const lines = data.toString().trim().split('\\n');
        for (const line of lines) {
          if (line === 'READY') {
            console.log('Media key listener ready!');
            this.isListening = true;
            this.emit('ready');
          } else if (line.startsWith('MEDIA_') || line.startsWith('VOLUME_')) {
            this.emit('key', line);
          } else if (line.startsWith('ERROR:')) {
            console.error(line);
          }
        }
      });

      this.swiftProcess.stderr.on('data', (data) => {
        console.error('Listener error:', data.toString());
      });

      this.swiftProcess.on('close', (code) => {
        console.log('Media key listener stopped');
        this.isListening = false;
        this.emit('stopped');
      });
    });
  }

  /**
   * Linux fallback - relies on desktop environment handling
   */
  startLinuxFallback() {
    console.log('On Linux, use your desktop environment\\'s media key settings');
    console.log('to bind media keys to this application\\'s commands.');
    console.log('\\nAvailable commands:');
    console.log('  node src/index.js play-pause');
    console.log('  node src/index.js next');
    console.log('  node src/index.js previous');
    console.log('  node src/index.js volume-up');
    console.log('  node src/index.js volume-down');
    console.log('  node src/index.js mute');
  }

  /**
   * Polling mode fallback when CGEventTap isn't available
   */
  startPollingMode() {
    console.log('Starting in keyboard shortcut mode...');
    console.log('Press Ctrl+C to exit\\n');
    console.log('Available keyboard shortcuts (when terminal is focused):');
    console.log('  Space     - Play/Pause');
    console.log('  N         - Next track');
    console.log('  P         - Previous track');
    console.log('  +/=       - Volume up');
    console.log('  -         - Volume down');
    console.log('  M         - Mute');
    console.log('  Q         - Quit\\n');

    const readline = require('readline');
    readline.emitKeypressEvents(process.stdin);

    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
    }

    process.stdin.on('keypress', (str, key) => {
      if (key.ctrl && key.name === 'c') {
        process.exit();
      }

      switch (key.name || str) {
        case 'space':
          this.emit('key', 'MEDIA_PLAY_PAUSE');
          break;
        case 'n':
          this.emit('key', 'MEDIA_NEXT');
          break;
        case 'p':
          this.emit('key', 'MEDIA_PREVIOUS');
          break;
        case '=':
        case '+':
          this.emit('key', 'VOLUME_UP');
          break;
        case '-':
          this.emit('key', 'VOLUME_DOWN');
          break;
        case 'm':
          this.emit('key', 'VOLUME_MUTE');
          break;
        case 'q':
          process.exit(0);
          break;
      }
    });

    this.isListening = true;
    this.emit('ready');
  }

  /**
   * Stop listening
   */
  stop() {
    if (this.swiftProcess) {
      this.swiftProcess.kill();
      this.swiftProcess = null;
    }
    this.isListening = false;
  }
}

module.exports = MediaKeyListener;
