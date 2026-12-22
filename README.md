# Adaptive Controller
A modular controller for people who need their own mix of wheels, pedals, sticks and switches. It is built on an Arduino Leonardo and works as a normal USB joystick on Windows, Mac and Linux, or as a radio control (PPM and CRSF).

| Box | Inside | App | Calibration |
|:-:|:-:|:-:|:-:|
| ![Closed box](images/box.png) | ![Open box](images/box-open.png) | ![Control app](images/app.png) | ![Guided calibration](images/app-calibration.png) |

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
| Spare | A2 | A3 | D5 button | D6 button |
| Wheel | A4 | A5 steering | D7 button | D8 button |

Red is +5V and black is GND in every socket. The pedals are hall-sensor thumb throttles. Steering is axis X, throttle Z, brake Rz.

### 3.5 mm jacks
| Jack | Pin | As a switch | As a radio output |
|---|---|---|---|
| 1 | D9 | Assistive switch between tip and sleeve | PPM, 8 channels |
| 2 | D1 | Assistive switch between tip and sleeve | CRSF, 16 channels, 400000 baud |

Wire the tip to the pin through a 1 kΩ resistor and the sleeve to GND. The resistor protects the pin if a switch is plugged in while the jack is an output. Choose what each jack does in the app: pin D9 or D1, "Does". D1 does nothing until it is set.

Radio channels 1-6 are X, Y, Z, Rx, Ry, Rz, and the rest are the buttons. A pedal that comes loose sends zero. **The radio outputs have passed calculation tests only, not a test with a real radio or transmitter module.** They are 5 V signals, so check what your module accepts. Test with propellers off or wheels off the ground.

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
- **Control box** (new, not printed yet): Leonardo, three 6-pin sockets, two 3.5 mm jacks and USB. `Box.stl`, `Lid.stl` and `Adaptive Controller.step`, which opens in Fusion, are in `3D/outputs/control_box`. Needs 4x M3 screws for the lid and 4x M2.5 for the board. Sizes are at the top of `3D/src/control_box.py`; measure your sockets and jacks first.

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

## Assembly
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
Double-click `app/Adaptive Controller.command` (Mac, needs Chrome) or `app/Adaptive Controller.bat` (Windows, uses Edge), then press Connect. Nothing to install.
It shows every pin live, what the board sends and what the computer receives. Changes work at once; "Save to board" keeps them after unplugging. Games do not need the app.

- **Calibrate controls** finds the wheel, throttle and brake by itself while you move them, then saves. Skip any that are already right.
- **Wheel centre** works out the exact middle from the two edges and shows how far to turn, so the wheel can be mounted straight.

**Adding a device:** wire it (buttons between a pin and GND, sticks and sliders between GND and +5V with the middle wire on A0-A5, D4, D6, D8, D9, D10 or D12), then set that pin in the app. No code change.

## Development
| File | What it does |
|---|---|
| `code/main/logic.h` | Input maths, pin rules, PPM and CRSF values. No Arduino calls, so it is tested on a computer |
| `code/main/main.ino` | Reads pins, sends USB joystick, keyboard, mouse and radio, stores settings |
| `app/index.html` | The whole app |
| `3D/src/control_box.py` | The box |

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
