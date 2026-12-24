# Adaptive Controller
A modular controller for people who need their own mix of wheels, pedals, sticks and switches. It is built on an Arduino Leonardo and works as a normal USB joystick on Windows, Mac and Linux, or as a radio control (PPM and CRSF).

| Box | Inside | App | Radio |
|:-:|:-:|:-:|:-:|
| ![Closed box](images/box.png) | ![Open box](images/box-open.png) | ![Control app](images/app.png) | ![Radio page](images/app-radio.png) |

The box pictures are computer renders of the new design, which has not been printed yet. The app pictures show example values. Photos of the first version, with sticks and sliders:

| | | |
|:-:|:-:|:-:|
| ![First version, photo 1](images/1.jpg) | ![First version, photo 2](images/2.jpg) | ![First version, photo 3](images/3.jpg) |
| ![First version, photo 4](images/4.jpg) | ![First version, photo 5](images/5.jpg) | ![First version, photo 6](images/6.jpg) |

## Overview
Built with accessibility and modularity in mind: every pin can be a joystick button or axis, a keyboard key or a mouse control, and is set in the app without changing code.

### Wheel and pedals setup
| Socket | Orange | White | Yellow | Green |
|---|---|---|---|---|
| Pedals | A0 throttle | A1 brake | D2 button | D3 button |
| Spare 1 | A2 | A3 | D5 button | D6 button |
| Wheel | A4 | A5 steering | D7 button | D8 button |
| Spare 2 | D4 | D12 | D10 button | D11 button |

Red is +5V and black is GND in every socket. The pedals are hall-sensor thumb throttles. Steering is axis X, throttle Z, brake Rz. For Spare 2, set D4 and D12 to axis and D11 to button in the app first.

### 3.5 mm jacks
| Jack | Pin | As a switch | As a radio output |
|---|---|---|---|
| 1 | D9 | Assistive switch between tip and sleeve | PPM, 8 channels |
| 2 | D1 | Assistive switch between tip and sleeve | CRSF, 16 channels, 400000 baud |

Wire the tip to the pin through a 1 kΩ resistor and the sleeve to GND. The resistor protects the pin if a switch is plugged in while the jack is an output. Switch the outputs on in the app. As a switch, jack 1 is button 8. Jack 2 does nothing until pin D1 is set.

**Radio channels** are chosen on the app's Radio page: any axis, any button (held, or press on and press off), throttle and brake in one, or a fixed value, each reversible. New profiles use the usual drone order: roll 1, pitch 2, throttle 3, yaw 4, arming 5. A pedal that comes loose sends zero, and nothing is armed after power-on or a change of settings. Do not save or change profile while flying: the signal pauses for a moment.

**The radio outputs have passed calculation tests only, not a test with a real radio or transmitter module.** They are 5 V signals, so check what your module accepts. Test with propellers off or wheels off the ground.

## Parts
- [Arduino Leonardo](https://store.arduino.cc/products/arduino-leonardo-without-headers)
- 2x [2-axis potentiometers](https://www.aliexpress.com/item/1005005203342038.html)
- 2x [slider potentiometers](https://www.aliexpress.com/item/1005005434366252.html)
- 6x [tactile arduino buttons with caps](https://www.aliexpress.com/item/1005005708818336.html)
- 1x [mini toggle switch](https://www.aliexpress.com/item/1005004692981776.html)
- [6 core cable](https://www.aliexpress.com/item/4000570401041.html) (for connecting the joystick and buttons, ~5M)
- [2 core cable](https://www.aliexpress.com/item/4000570401041.html) (for connecting the external buttons, ~5M)
- 5x [6-pin connectors](https://www.aliexpress.com/item/1005004615687476.html)
- 2x [2-pin connectors](https://www.aliexpress.com/item/1005004615687476.html)
- 16x M3 screws (12x for button plates, 4x for joystick raisers)
- 4x M3 nuts (for securing joystick raisers)
- Some super glue

## 3D Printed Parts
- **Control box** (new, not printed yet): see [Control box](#control-box).

- **Stick hub** (new, not printed yet): see [Stick hub](#stick-hub).

- **Main case**: Contains the controller board, a joystick and 3 buttons. There are also 2 additional ports for extra joysticks and 2 ports for external buttons.
    * Main Case.stl
    * Top Cover.stl
    * Buttons Plate.stl (Print in ABS. Screw threads don't work well in PLA)
    * Joystick Raiser.stl
    * 4x Arduino Pin Cap.stl (For pushing down the Arduino board)

- **Secondary case**: Contains a joystick and 2 buttons. Connected with one of 6-pin ports on main case.
    * Secondary Case.stl
    * Top Cover.stl
    * Buttons Plate.stl (Print in ABS. Screw threads don't work well in PLA)
    * Joystick Raiser.stl

- **Slider case**: Contains 2 slider potentiometers and 2 buttons. Connected with one of 6-pin ports on main case.
    * Slider Case.stl
    * Top Cover.stl
    * Buttons Plate.stl (Recommended to print in ABS)

## Control box
92 x 100 x 38 mm. Holds the Leonardo and two 3.5 mm jacks at the front. Four white 6-pin connectors lie in a row inside, so none stick out. Their cables leave through three 8 mm round holes at the back, numbered 1, 2 and 3. Use them for anything. Only the cable fits through, so pass it in first and attach its connector afterwards. The size is `CableHole` in Fusion. USB is below them. Files are in `3D/outputs/control_box`:

| File | Print | Notes |
|---|---|---|
| `Shell.stl` | 1 | Already turned upside down, flat top on the bed |
| `Base.stl` | 1 | Or `Base with ears.stl`, with two holes for screwing it to a table or tray |
| `Adaptive Controller Box.f3d`, `.step` | - | Editable design. Hole sizes are under Modify > Change Parameters in Fusion |

**Suggested print settings:** PETG or PLA, 0.2 mm layers, 4 walls, 25% infill. No supports should be needed.

**Hardware:** 4x M3x12 screws straight into the plastic (no inserts or nuts), 4x M2.5x6 self-tapping screws for the board, 4x stick-on feet up to 11 mm.

**Measure before printing:** the design assumes 6-pin connectors up to 18 mm wide and 15.5 mm high with the latch, 48 mm long when plugged together, and 3.5 mm jacks with a 7.5 mm thread and a body up to 11 mm wide and 22 mm long.

**Assembly:** fit the jacks, screw the Leonardo to the base with USB towards the back, wire it, and cover every bare +5V contact with heat-shrink. Mark each connector, lay them in a row above the board, put a cable tie on each cable just inside its hole so a pull cannot reach the solder joints, then close the base. Tighten the base screws gently.

## Stick hub
80 x 128 x 50 mm. One box for the Leonardo, a FrSky M9 hall gimbal and two push buttons. **Not printed yet, and drawn from the maker's drawing and a 3D model of the gimbal, not from a measured part.**

![Stick hub](images/stick-hub.png)

The walls are 3 mm and the base screws into square corner blocks, like the earlier hub case. Seen from your seat: the two buttons, A and B, are nearest, over a compartment for the white 6-pin connectors, and the stick is at the far end with the Leonardo underneath it. The far wall has USB at the bottom and, above it, a 3.5 mm jack at each end, each either a switch input or a radio output (SW1 or PPM, SW2 or CRSF) with two 10 mm holes between them, one for each group of thin cables (the stick is already connected inside). Only the cables fit through a hole, so pass them in first and attach the connector afterwards. Files are in `3D/outputs/stick_hub`:

| File | Print | Notes |
|---|---|---|
| `Shell.stl` | 1 | Already turned upside down, flat top on the bed. Needs supports only under the square pocket: set them to build plate only |
| `Base.stl` | 1 | Or `Base with ears.stl`, with two holes for screwing it to a table or tray. It carries the Leonardo |
| `Regulator clamp.stl` | 1 | Holds the 3.3 V regulator board in its pocket |
| `Axis lock.stl` | 1 | Optional plate that drops into the square pocket and limits the stick to one axis. Takes four 5 x 2 mm magnets |
| `Print this - Stick hub - Bambu X2D.3mf` | - | All four parts, sliced for a Bambu X2D in ASA |
| `Stick Hub.f3d`, `.step` | - | Editable design. Hole sizes are under Modify > Change Parameters in Fusion |

**Hardware:** 4x M3x10 countersunk steel screws and nuts for the gimbal, 4x M3 heat-set inserts (4 mm hole, `InsertD`) and 4x M3x8 screws for the base, 1x M3x6 for the clamp straight into the plastic, 4x M2.5x6 self-tapping screws for the board, two 12 mm push buttons, two 3.5 mm jacks, 4x stick-on feet up to 11 mm.

**Measure before printing:** gimbal bezel 48 mm (`BezelHole` is 48.6), its mounting holes on a 54 x 54 mm square that take an M3 screw, plate up to 63.1 x 62 mm, corner bosses 2 mm above the plate, no more than 24.3 mm from the plate top down to the lowest part, and room for an M3 nut under each corner. Regulator board no wider than 13 mm. USB socket sticking out 1.2 mm past the board edge, and no bigger than 7.8 x 2.9 mm. Wires and glue on the Leonardo no higher than 8 mm above the board. Each group of thin cables no thicker than 10 mm together (`CableHole`).

**Assembly:** put the regulator board in its pocket under the top, behind the buttons, and screw the clamp over it. Fit the buttons and the jacks. Hold the gimbal under the top with its wires towards the right wall, drop the four countersunk screws in from above and tighten the nuts under its plate. Screw the Leonardo to the base with USB towards the far wall; its edge slides up into a recess in that wall, so the USB socket ends 0.6 mm behind the outside and the opening is only as big as the socket. Plug the white connectors together in the compartment under the buttons, then close the base. The axis lock's magnets hold on to the heads of the gimbal screws, so use ordinary steel screws there.

**Wiring of the stick:** each of the two sensors has three wires: supply, ground and signal. Feed both from the 3.3 V regulator (VIN from the socket's red +5V, GND to black, OUT to the sensors) and take the two signals to the orange and white wires of one socket. Then set those pins to axis in the app and calibrate. **Not checked yet: which gimbal wire is which.** No source gives the colours, so find them with a multimeter before connecting: a swapped supply and ground can damage the sensors.

### Stick unit
80 x 115 x 40.5 mm. A second, smaller box for another M9 gimbal and two buttons (X and Y), without the Leonardo, for the other hand. **Not printed yet.** It is built like the stick hub and uses the same regulator clamp and axis lock. The far wall has a 3.5 mm jack at each end (SW1, SW2) and one 10 mm cable hole between them.

![Stick unit](images/stick-unit.png)

Files are in `3D/outputs/stick_unit`: `Shell.stl` (already upside down, supports under the square pocket only), `Base.stl` or `Base with ears.stl`, `Regulator clamp.stl`, `Axis lock.stl`, `Print this - Stick unit - Bambu X2D.3mf` and the editable `Stick Unit.f3d` and `.step`. Hardware and the measuring list are the same as for the stick hub, without the board screws.

The cable to the hub needs up to eight wires: supply, ground, two stick signals, two buttons and two jacks. One 6-pin socket carries only the first six, so the two jacks need a second cable or socket.

An older box for the gimbal and two buttons is in `3D/outputs/m9_unit` (`Body.stl`, `Lid.stl`, `Axis lock.stl`).

## Assembly of the first version
1. Solder the wires to the Arduino Leonardo board. Wiring rules are in the `Arduino Leonardo Wiring.pdf` file.
2. Connect other ends of wires to 6-pin and 2-pin connectors on the main case. Lookup `Connector Color Coding.png` for the color coding.
3. Insert the Arduino Leonardo board into the main case. Use 4x Arduino Pin Caps to push the board down.
4. Prepare joystick raisers:
    1. Insert M3 nuts into the inside of the joystick raisers. Use super glue to secure them.
    2. Screw the joystick raisers to the main case.
5. Insert the joystick into and connect it to the ardunio board. When lined up with top cover, super guide the joystick raiser.
6. Connect the 6-pin connectors to the secondary and slider cases. (Optional) Connect the 2-pin connectors to the external buttons.

For secondary case and slider case, you can use the same steps as for the main case. The only difference is that you don't need to insert the Arduino board into the case and there are much less wires to connect.

## Flashing the Arduino
On a Mac with [arduino-cli](https://arduino.github.io/arduino-cli/) (`brew install arduino-cli`):

1. Once: `arduino-cli core install arduino:avr && arduino-cli lib install Keyboard Mouse`, and put the [Joystick library](https://github.com/MHeironimus/ArduinoJoystickLibrary/releases/) in `~/Documents/Arduino/libraries/`.
2. Connect the board and run `./flash.sh`.

Or open `code/main/main.ino` in the Arduino IDE, install the same libraries, choose "Arduino Leonardo" and the port, and press Upload.
To go back to a saved firmware: `./flash.sh backup/<name>-flash.hex`.

## Adaptive Controller app
Download the program for Windows, Mac or Linux from the [releases page](https://github.com/ernestasga/leonardo-joystick/releases), open it and press Connect. The installers are built automatically and are new: the Windows and Linux ones have not been tried on a real computer yet.

| Windows | macOS | Linux |
|:-:|:-:|:-:|
| ![The app on Windows](images/app-windows.png) | ![The app on macOS](images/app-macos.png) | ![The app on Linux](images/app-linux.png) |

The pictures show the desktop program with a pretend board, taken automatically on each system.

Without installing: double-click `app/Adaptive Controller.command` (Mac, needs Chrome) or `app/Adaptive Controller.bat` (Windows, uses Edge), then press Connect.
It shows every pin live, what the board sends and what the computer receives. Changes work at once; "Save to board" keeps them after unplugging. Games do not need the app.

- **Channels:** the Controls page shows each socket as a channel with ADC 1, ADC 2, Button 1 and Button 2. No input has a fixed role. Say what is plugged into a channel (stick with two buttons, wheel, two pedals, one pedal, nothing) and follow the steps, or pick any axis or button for each input from its menu, with Reverse and Calibrate beside it. Channel 1 is A0, A1, D2, D3; channel 2 is A2, A3, D5, D6; channel 3 is A4, A5, D7, D8; channel 4 is D4, D12, D10, D11.
- **Find a control by moving it** works for anything on any socket: move the stick, wheel or pedal, say which axis it is and whether it is a stick, a wheel or a pedal, and show where it rests. The Controls page lists all six axes with their pin, a Reverse switch and a Calibrate button.
- **Calibrate wheel and pedals** finds the wheel, throttle and brake by itself while you move them, then saves. Skip any that are already right.
- **Jacks:** on the Radio page choose what each 3.5 mm jack does: nothing, a switch input that presses the joystick button you pick, or a radio output (PPM on jack 1, CRSF on jack 2).
- **Stick pads:** two pads draw any two axes against each other. Pick the axes under each pad.
- **Try without a board** opens the app with a pretend board, to look around before the real one is connected.
- **Profiles:** four, stored on the board, so they work on any computer. Each has its own pins, calibration, radio channels and name. A new one starts as a copy.
- **Wheel centre** works out the exact middle from the two edges and shows how far to turn, so the wheel can be mounted straight.

**Adding a device:** wire it (buttons between a pin and GND, sticks and sliders between GND and +5V with the middle wire on A0-A5, D4, D6, D8, D9, D10 or D12), then set that pin in the app. No code change.

## Command line
For scripts, or when there is no screen. Needs [Node.js](https://nodejs.org). It has been tested against a pretend board only, not yet with a real one.

    cd cli && npm install
    node adaptive-controller.mjs info                 # version, profiles, what every pin does
    node adaptive-controller.mjs watch                # live values
    node adaptive-controller.mjs export setup.json    # the same file the app saves and loads
    node adaptive-controller.mjs import setup.json
    node adaptive-controller.mjs save

Run it without arguments for the full list.

## Development
| File | What it does |
|---|---|
| `code/main/logic.h` | Input maths, pin rules, PPM and CRSF values. No Arduino calls, so it is tested on a computer |
| `code/main/main.ino` | Reads pins, sends USB joystick, keyboard, mouse and radio, stores settings |
| `app/index.html` | The whole app |
| `cli/` | The command line. `board.mjs` holds the talk with the board, `test.mjs` checks it against a pretend board |
| `app/demo.js` | The pretend board behind "Try without a board", also used by the app test and for the pictures |
| `desktop/` | Wraps the app as a desktop program (Electron). `npm install`, then `npm start` to run it or `npm run dist` to build an installer |
| `.github/workflows/release.yml` | On a tag like `v2.2.0`: tests, builds the firmware file and the installers, publishes a release |
| `3D/src/fusion_box.py` | Builds the control box in Fusion |
| `3D/src/fusion_stick_hub.py` | Builds the stick hub in Fusion, with the drawing tools of `fusion_box.py` |
| `3D/src/fusion_stick_unit.py` | Builds the smaller stick unit the same way |

`tests/run.sh` checks the maths and compiles the firmware. `node tests/app.mjs` checks the app against a pretend board (needs Chrome and playwright-core).
Serial commands, 115200 baud, one per line: `?` version and settings, `S 1` / `S 0` live data on or off, `P pin mode target flags deadzone low centre high` set a pin, `W` save, `R` reload, `D` standard setup. Modes and flags are in `code/main/logic.h`.

## Customization
### 3D Models
You can modify the 3D models by opening the `3D/src/Joystick.3df` file in Autodesk [Fusion 360](https://www.autodesk.com/products/fusion-360/overview) or `3D/src/Joystick.step` file in any other 3D modeling software.

Specifically, you may want to modify case engravings. They can be found at the end of each component' timeline. SVG files for engravings can be found in the `3D/src/svg` folder.

## Usage
It is recognized as a standard USB joystick. On Windows check it with Win+R, `joy.cpl`. It works in games that let you assign any controller. Games that accept only known wheels, such as Forza Horizon, may need one of the helper programs below.

Here is a list of complimentary software that can be used with the joystick for accessibility purposes:
- [Xpadder](https://www.xpadder.com/) - Allows you to map keyboard keys and mouse button actions to your game controller buttons.
- [x360ce](https://www.x360ce.com/) - Allows you to emulate an Xbox controller with any controller.
- [JoyToKey](https://joytokey.net/en/) - Allows you to map keyboard keys and mouse button actions to your game controller buttons.
