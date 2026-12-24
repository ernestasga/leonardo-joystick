## Install the app
| System | File | How |
|---|---|---|
| Windows | `Adaptive-Controller-…-win-x64.exe` | Run it. Windows may say the publisher is unknown: choose More info, then Run anyway. |
| Mac with Apple chip | `Adaptive-Controller-…-mac-arm64.dmg` | Open it and drag the app to Applications. The first time, right-click the app and choose Open. |
| Mac with Intel chip | `Adaptive-Controller-…-mac-x64.dmg` | The same. |
| Linux | `Adaptive-Controller-…-linux-x86_64.AppImage` | Make it executable (`chmod +x`), then run it. Your user needs access to serial ports, usually the `dialout` group. |

The app is not signed with a paid developer certificate, which is why Windows and macOS ask before opening it.
There is no version for iPhone, iPad or Android: those systems do not let an app open this board's USB serial port in the same way.

## Put the firmware on the board
`Adaptive-Controller-firmware-….hex` is the firmware for an Arduino Leonardo. With [arduino-cli](https://arduino.github.io/arduino-cli/) installed and the board connected:

    arduino-cli upload --fqbn arduino:avr:leonardo -p <port> -i Adaptive-Controller-firmware-….hex

Or clone the repository and run `./flash.sh`.

## Not tested yet
The radio outputs (PPM and CRSF) have passed calculation tests only, not a test with a real radio or transmitter module. The Windows and Linux builds are made automatically and have not been tried on a real computer.
