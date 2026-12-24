// Input maths and settings. No Arduino calls here, so tests/logic_test.cpp can check it on any computer.
#pragma once
#include <stdint.h>
#include <stdlib.h>

const uint8_t PIN_COUNT = 20;   // D0-D13, then A0-A5 as 14-19
const uint8_t AXIS_COUNT = 6;   // X Y Z Rx Ry Rz
const uint8_t BUTTON_COUNT = 16;
const int CENTRE = 512, TOP = 1023;

enum Mode : uint8_t { OFF, BUTTON, KEY, MOUSE_BUTTON, AXIS, MOUSE_MOVE, PPM_OUT, CRSF_OUT, MODE_COUNT };
enum Flag : uint8_t { INVERT = 1, SLIDER = 2 };   // SLIDER: runs end to end, has no resting centre

struct PinConfig {
  uint8_t mode, target, flags, deadzone;   // deadzone: raw steps around the centre that count as "not moved"
  int16_t low, centre, high;               // calibration, raw 0-1023
};

const uint8_t PPM_PIN = 9, CRSF_PIN = 1;   // fixed: PPM needs timer 1's own pin, CRSF the serial port's

inline bool isOutputMode(uint8_t mode) { return mode == PPM_OUT || mode == CRSF_OUT; }
inline bool isAnalogMode(uint8_t mode) { return mode == AXIS || mode == MOUSE_MOVE; }

// D4, D6, D8, D9, D10 and D12 can also read analog on a Leonardo (A6-A11).
inline bool canReadAnalog(uint8_t pin) {
  return (pin >= 14 && pin < PIN_COUNT) || pin == 4 || pin == 6 || pin == 8 || pin == 9 || pin == 10 || pin == 12;
}

inline bool isValid(uint8_t pin, const PinConfig &c) {
  if (pin >= PIN_COUNT || c.mode >= MODE_COUNT || c.flags > 3) return false;
  if (c.low < 0 || c.high > TOP || c.low >= c.centre || c.centre >= c.high) return false;
  if (c.centre - c.low <= c.deadzone || c.high - c.centre <= c.deadzone) return false;
  switch (c.mode) {
    case BUTTON: return c.target < BUTTON_COUNT;
    case KEY: return c.target > 0;
    case MOUSE_BUTTON: return c.target == 1 || c.target == 2 || c.target == 4;
    case AXIS: return canReadAnalog(pin) && c.target < AXIS_COUNT;
    case MOUSE_MOVE: return canReadAnalog(pin) && c.target < 3;
    case PPM_OUT: return pin == PPM_PIN && c.target == 0;
    case CRSF_OUT: return pin == CRSF_PIN && c.target == 0;
  }
  return true;
}

// Raw reading to 0-1023. Sticks rest at exactly 512 and leave the deadzone smoothly, without a jump.
inline int shape(int raw, const PinConfig &c) {
  if (c.flags & SLIDER) {
    long v = (long)(raw - c.low) * TOP / (c.high - c.low);
    v = v < 0 ? 0 : v > TOP ? TOP : v;
    return c.flags & INVERT ? TOP - v : v;
  }
  int d = raw - c.centre, size = abs(d);
  if (size <= c.deadzone) return CENTRE;
  long span = (d > 0 ? c.high - c.centre : c.centre - c.low) - c.deadzone;
  long v = (long)(size - c.deadzone) * CENTRE / span;
  if (v > CENTRE) v = CENTRE;
  if ((d < 0) != bool(c.flags & INVERT)) v = -v;
  return v >= CENTRE ? TOP : CENTRE + v;
}

// Reports a press at once, then ignores contact bounce for a few milliseconds.
struct Debounce {
  bool pressed = false;
  uint8_t changedAt = 0;
  bool update(bool reading, uint8_t now) {
    if (reading == pressed || uint8_t(now - changedAt) < 8) return false;
    pressed = reading;
    changedAt = now;
    return true;
  }
};

// ---------- radio control outputs ----------
// Values are 0-1023, as for the joystick. Each channel has a source, one byte.

const uint8_t PPM_CHANNELS = 8, CRSF_CHANNELS = 16, CRSF_FRAME = 26;
const uint16_t PPM_PULSE = 600, PPM_PERIOD = 45000;   // in half microseconds: 300 us and 22.5 ms

// 0 always low, 1-6 axes X Y Z Rx Ry Rz, 7-22 buttons 1-16, then these two.
const uint8_t FROM_AXIS = 1, FROM_BUTTON = 7, FROM_CENTRE = 23, FROM_DRIVE = 24;   // DRIVE: throttle forward, brake back
const uint8_t SOURCE = 0x3F, TOGGLE = 0x40, REVERSE = 0x80;                        // TOGGLE: press once on, press again off

inline bool isButtonSource(uint8_t s) { return (s & SOURCE) >= FROM_BUTTON && (s & SOURCE) < FROM_BUTTON + BUTTON_COUNT; }
inline bool isValidSource(uint8_t s) { return (s & SOURCE) <= FROM_DRIVE && (!(s & TOGGLE) || isButtonSource(s)); }

// The order drones expect: roll, pitch, throttle, yaw, then arming on channel 5.
inline uint8_t defaultSource(uint8_t channel) {
  const uint8_t first[8] = {1, 2, 3, 4, FROM_BUTTON | TOGGLE, FROM_BUTTON + 1, 6, 5};
  return channel < 8 ? first[channel] : FROM_BUTTON + channel - 6;
}

inline int channelValue(uint8_t s, const int axes[AXIS_COUNT], uint16_t pressed, uint16_t toggled) {
  uint8_t from = s & SOURCE;
  int v = 0;
  if (isButtonSource(s)) v = (s & TOGGLE ? toggled : pressed) >> (from - FROM_BUTTON) & 1 ? TOP : 0;
  else if (from == FROM_CENTRE) v = CENTRE;
  else if (from == FROM_DRIVE) v = CENTRE + (axes[2] - axes[5]) / 2;
  else if (from >= FROM_AXIS && from < FROM_BUTTON) v = axes[from - FROM_AXIS];
  return s & REVERSE ? TOP - v : v;
}

inline uint16_t ppmTicks(int value) { return 2000 + (long)value * 2000 / TOP; }           // 1000-2000 us
inline uint16_t crsfValue(int value) { return 172 + (long)value * (1811 - 172) / TOP; }   // 988-2012 us

inline uint8_t crsfChecksum(const uint8_t *data, uint8_t length) {
  uint8_t crc = 0;
  while (length--) {
    crc ^= *data++;
    for (uint8_t i = 0; i < 8; i++) crc = crc & 0x80 ? crc << 1 ^ 0xD5 : crc << 1;
  }
  return crc;
}

// One "RC channels" frame, as a radio sends it to its transmitter module.
inline void crsfFrame(const int values[CRSF_CHANNELS], uint8_t out[CRSF_FRAME]) {
  out[0] = 0xEE;             // to the transmitter module
  out[1] = CRSF_FRAME - 2;   // bytes that follow
  out[2] = 0x16;             // RC channels
  uint32_t bits = 0;
  uint8_t held = 0, at = 3;
  for (uint8_t c = 0; c < CRSF_CHANNELS; c++) {   // 11 bits each, lowest bit first
    bits |= (uint32_t)crsfValue(values[c]) << held;
    for (held += 11; held >= 8; held -= 8, bits >>= 8) out[at++] = bits;
  }
  out[CRSF_FRAME - 1] = crsfChecksum(out + 2, CRSF_FRAME - 3);
}

// The wiring in "Arduino Leonardo Wiring.pdf".
inline PinConfig defaultConfig(uint8_t pin) {
  PinConfig c = {OFF, 0, 0, 13, 0, CENTRE, TOP};
  if (pin >= 2 && pin <= 10) { c.mode = BUTTON; c.target = pin - 2; }
  if (pin >= 14) c.mode = AXIS;
  switch (pin) {
    case 14: c.target = 0; c.flags = INVERT; break;           // A0 main stick X
    case 15: c.target = 1; c.flags = INVERT; break;           // A1 main stick Y
    case 16: c.target = 4; break;                             // A2 second stick Y
    case 17: c.target = 3; c.flags = INVERT; break;           // A3 second stick X
    case 18: c.target = 2; c.flags = INVERT | SLIDER; break;  // A4 slider 1
    case 19: c.target = 5; c.flags = SLIDER; break;           // A5 slider 2
  }
  return c;
}
