/*
 * Adaptive Controller: modular accessible game and radio controller for Arduino Leonardo.
 * Each pin can be a joystick button or axis, a keyboard key, or a mouse control.
 * Settings are changed live from app/index.html and stored on the board, so new
 * devices need no code change. The serial commands are listed in README.md.
 *
 * Author: Ernestas G. (github.com/ernestasga)
 */
#include <EEPROM.h>
#include <Joystick.h>
#include <Keyboard.h>
#include <Mouse.h>
#include "logic.h"

const char VERSION[] = "2.1.0";
const uint16_t SETTINGS_ID = 0x4A32;   // change when PinConfig changes, so old settings are not misread

PinConfig config[PIN_COUNT];
Debounce buttons[PIN_COUNT];
int raw[PIN_COUNT];            // latest reading, -1 when nothing is plugged into an analog pin
bool unplugged[PIN_COUNT];
int axes[AXIS_COUNT];
int sentAxes[AXIS_COUNT];
uint16_t joystickButtons, sentButtons;
int mouseSpeed[3];
int channels[CRSF_CHANNELS];   // for the radio outputs
bool streaming;

// Throttle and accelerator stay declared, as in version 1, so existing game mappings keep their axis numbers.
Joystick_ joystick(JOYSTICK_DEFAULT_REPORT_ID, JOYSTICK_TYPE_JOYSTICK, BUTTON_COUNT, 0,
                   true, true, true, true, true, true, false, true, true, false, false);

// ---------- settings ----------

uint16_t checksum() {
  const uint8_t *b = (const uint8_t *)config;
  uint16_t sum = SETTINGS_ID;
  for (size_t i = 0; i < sizeof(config); i++) sum = (sum << 1 | sum >> 15) ^ b[i];
  return sum;
}

void releaseEverything() {
  Keyboard.releaseAll();
  Mouse.release(MOUSE_ALL);
  joystickButtons = 0;
  for (uint8_t p = 0; p < PIN_COUNT; p++) buttons[p].pressed = false;
}

// Our pin 14 is A0. On a Leonardo the core numbers A0 as 18, so never pass 14-19 to it directly.
uint8_t boardPin(uint8_t p) { return p < 14 ? p : p - 14 + A0; }

void loadDefaults() {
  for (uint8_t p = 0; p < PIN_COUNT; p++) config[p] = defaultConfig(p);
}

void loadSettings() {
  uint16_t stored;
  EEPROM.get(0, stored);
  EEPROM.get(sizeof(stored), config);
  bool ok = stored == checksum();
  for (uint8_t p = 0; p < PIN_COUNT; p++) ok = ok && isValid(p, config[p]);
  if (!ok) loadDefaults();
}

void saveSettings() {
  EEPROM.put(0, checksum());
  EEPROM.put(sizeof(uint16_t), config);
}

// ---------- reading ----------

uint8_t analogPin(uint8_t p) {
  switch (p) {
    case 4: return A6;
    case 6: return A7;
    case 8: return A8;
    case 9: return A9;
    case 10: return A10;
    case 12: return A11;
  }
  return boardPin(p);
}

int readAverage(uint8_t p) {
  int sum = 0;
  for (uint8_t i = 0; i < 4; i++) sum += analogRead(analogPin(p));
  return (sum + 2) / 4;
}

// Empties the converter's own small capacitor by measuring ground.
void measureGround() {
  ADMUX = _BV(REFS0) | 0x1F;
  ADCSRB &= ~_BV(MUX5);
  ADCSRA |= _BV(ADSC);
  while (ADCSRA & _BV(ADSC)) {}
}

// A stick or slider holds its voltage. A loose pin follows the weak pull-up, then drains away.
bool nothingConnected(uint8_t p) {
  pinMode(boardPin(p), INPUT_PULLUP);
  delayMicroseconds(50);
  int pulled = analogRead(analogPin(p));
  pinMode(boardPin(p), INPUT);
  if (pulled < 1000) return false;
  int after = pulled;
  for (uint8_t i = 0; i < 6; i++) {
    measureGround();
    after = analogRead(analogPin(p));
  }
  return after < pulled - 100;
}

// ---------- radio outputs ----------

volatile uint16_t ppm[PPM_CHANNELS];

// The timer changes the pin itself at the exact moment. This only prepares the next change.
ISR(TIMER1_COMPA_vect) {
  static uint8_t channel = 0;
  static uint16_t used = 0;
  if (!(TCCR1A & _BV(COM1A0))) {           // the pin just went low: end the pulse
    TCCR1A = _BV(COM1A1) | _BV(COM1A0);
    OCR1A += PPM_PULSE;
    return;
  }
  TCCR1A = _BV(COM1A1);                    // it just went high: next pulse after this channel
  uint16_t slot = channel < PPM_CHANNELS ? ppm[channel] : PPM_PERIOD - used;
  used = channel < PPM_CHANNELS ? used + slot : 0;
  channel = channel < PPM_CHANNELS ? channel + 1 : 0;
  OCR1A += slot - PPM_PULSE;
}

void setPpm(bool on) {
  static bool running = false;
  if (on == running) return;
  running = on;
  TIMSK1 = 0;
  TCCR1A = 0;
  if (!on) return;
  for (uint8_t i = 0; i < PPM_CHANNELS; i++) ppm[i] = ppmTicks(channels[i]);
  digitalWrite(PPM_PIN, HIGH);
  pinMode(PPM_PIN, OUTPUT);
  TCCR1B = _BV(CS11);                      // half a microsecond a step
  OCR1A = TCNT1 + 2000;
  TCCR1A = _BV(COM1A1) | _BV(COM1A0);
  TIFR1 = _BV(OCF1A);
  TIMSK1 = _BV(OCIE1A);
}

void setCrsf(bool on) {
  static bool running = false;
  if (on == running) return;
  running = on;
  if (!on) {
    Serial1.end();
    pinMode(CRSF_PIN, INPUT_PULLUP);
    return;
  }
  Serial1.begin(400000);
  UCSR1B &= ~(_BV(RXEN1) | _BV(RXCIE1));   // send only, so D0 stays free
}

void sendRadio() {
  static uint16_t last = 0;
  bool ppmOn = config[PPM_PIN].mode == PPM_OUT, crsfOn = config[CRSF_PIN].mode == CRSF_OUT;
  if (!ppmOn && !crsfOn) return;
  if (uint16_t(millis()) - last < 4) return;
  last = millis();
  for (uint8_t i = 0; i < AXIS_COUNT; i++) channels[i] = axes[i];
  // The joystick shows a loose pedal as half pressed. On a radio that would be half throttle, so send zero.
  for (uint8_t p = 0; p < PIN_COUNT; p++)
    if (config[p].mode == AXIS && config[p].flags & SLIDER && unplugged[p] && axes[config[p].target] == CENTRE) channels[config[p].target] = 0;
  for (uint8_t i = AXIS_COUNT; i < CRSF_CHANNELS; i++) channels[i] = joystickButtons >> (i - AXIS_COUNT) & 1 ? TOP : 0;
  if (ppmOn) for (uint8_t i = 0; i < PPM_CHANNELS; i++) {
    uint16_t ticks = ppmTicks(channels[i]);
    noInterrupts();
    ppm[i] = ticks;
    interrupts();
  }
  if (crsfOn && Serial1.availableForWrite() >= CRSF_FRAME) {
    uint8_t frame[CRSF_FRAME];
    crsfFrame(channels, frame);
    Serial1.write(frame, CRSF_FRAME);
  }
}

void applyPins() {
  releaseEverything();
  for (uint8_t p = 0; p < PIN_COUNT; p++) {
    if (isOutputMode(config[p].mode)) { raw[p] = 0; unplugged[p] = false; continue; }
    pinMode(boardPin(p), isAnalogMode(config[p].mode) ? INPUT : INPUT_PULLUP);
    unplugged[p] = isAnalogMode(config[p].mode) && nothingConnected(p);
  }
  setPpm(config[PPM_PIN].mode == PPM_OUT);
  setCrsf(config[CRSF_PIN].mode == CRSF_OUT);
}

void checkNextPlug() {
  static uint8_t p = 0;
  static uint16_t last = 0;
  if (uint16_t(millis()) - last < 15) return;
  last = millis();
  p = (p + 1) % PIN_COUNT;
  if (isAnalogMode(config[p].mode)) unplugged[p] = nothingConnected(p);
}

void buttonChanged(const PinConfig &c, bool pressed) {
  if (c.mode == KEY) pressed ? Keyboard.press(c.target) : Keyboard.release(c.target);
  if (c.mode == MOUSE_BUTTON) pressed ? Mouse.press(c.target) : Mouse.release(c.target);
}

void readInputs() {
  int next[AXIS_COUNT];
  for (uint8_t a = 0; a < AXIS_COUNT; a++) next[a] = CENTRE;
  mouseSpeed[0] = mouseSpeed[1] = mouseSpeed[2] = 0;
  joystickButtons = 0;

  for (uint8_t p = 0; p < PIN_COUNT; p++) {
    const PinConfig &c = config[p];
    if (isOutputMode(c.mode)) continue;
    if (isAnalogMode(c.mode)) {
      if (unplugged[p]) { raw[p] = -1; continue; }
      int reading = readAverage(p);
      if (raw[p] < 0 || abs(reading - raw[p]) > 1) raw[p] = reading;   // ignore one-step flicker
      int value = shape(raw[p], c);
      if (c.mode == MOUSE_MOVE) mouseSpeed[c.target] = value - CENTRE;
      else if (abs(value - CENTRE) > abs(next[c.target] - CENTRE)) next[c.target] = value;
    } else {
      raw[p] = digitalRead(boardPin(p)) == LOW;
      if (c.mode == OFF) continue;
      bool pressed = raw[p] != bool(c.flags & INVERT);
      if (buttons[p].update(pressed, millis())) buttonChanged(c, buttons[p].pressed);
      if (c.mode == BUTTON && buttons[p].pressed) joystickButtons |= 1U << c.target;
    }
  }
  memcpy(axes, next, sizeof(axes));
}

// ---------- output ----------

void sendJoystick() {
  static uint16_t last = 0;
  bool changed = joystickButtons != sentButtons || memcmp(axes, sentAxes, sizeof(axes));
  if (!changed && uint16_t(millis()) - last < 100) return;   // repeat now and then for programs that start later
  last = millis();
  joystick.setXAxis(axes[0]);
  joystick.setYAxis(axes[1]);
  joystick.setZAxis(axes[2]);
  joystick.setRxAxis(axes[3]);
  joystick.setRyAxis(axes[4]);
  joystick.setRzAxis(axes[5]);
  for (uint8_t b = 0; b < BUTTON_COUNT; b++) joystick.setButton(b, joystickButtons >> b & 1);
  joystick.sendState();
  sentButtons = joystickButtons;
  memcpy(sentAxes, axes, sizeof(axes));
}

void moveMouse() {
  static uint16_t last = 0;
  static int left[3];
  if (uint16_t(millis()) - last < 10) return;
  last = millis();
  const int divider[3] = {48, 48, 1500};
  int8_t step[3];
  for (uint8_t i = 0; i < 3; i++) {
    left[i] = mouseSpeed[i] ? left[i] + mouseSpeed[i] : 0;
    step[i] = left[i] / divider[i];
    left[i] -= step[i] * divider[i];
  }
  if (step[0] || step[1] || step[2]) Mouse.move(step[0], step[1], -step[2]);
}

// ---------- app connection ----------

void sendPin(uint8_t p) {
  const PinConfig &c = config[p];
  const int v[] = {p, c.mode, c.target, c.flags, c.deadzone, c.low, c.centre, c.high};
  Serial.print('P');
  for (int x : v) { Serial.print(' '); Serial.print(x); }
  Serial.println();
}

void sendLive() {
  static uint16_t last = 0;
  if (!Serial.dtr()) streaming = false;
  if (!streaming || uint16_t(millis()) - last < 20) return;
  last = millis();
  Serial.print('L');
  for (int x : raw) { Serial.print(' '); Serial.print(x); }
  for (int x : axes) { Serial.print(' '); Serial.print(x); }
  Serial.print(' ');
  Serial.println(joystickButtons);
}

void runCommand(char *line) {
  char *rest = line + 1;
  switch (line[0]) {
    case '?':
      Serial.print(F("I adaptive-controller "));
      Serial.println(VERSION);
      for (uint8_t p = 0; p < PIN_COUNT; p++) sendPin(p);
      break;
    case 'S': streaming = strtol(rest, nullptr, 10); break;
    case 'P': {
      long v[8];
      for (long &x : v) {
        char *end;
        x = strtol(rest, &end, 10);
        if (end == rest || x < 0 || x > TOP) { Serial.println(F("E bad numbers")); return; }
        rest = end;
      }
      PinConfig c = {uint8_t(v[1]), uint8_t(v[2]), uint8_t(v[3]), uint8_t(v[4]), int16_t(v[5]), int16_t(v[6]), int16_t(v[7])};
      if (v[0] >= PIN_COUNT || v[1] > 255 || v[2] > 255 || v[3] > 255 || v[4] > 255 || !isValid(v[0], c)) {
        Serial.println(F("E not possible on this pin"));
        return;
      }
      config[v[0]] = c;
      applyPins();
      sendPin(v[0]);
      return;
    }
    case 'W': saveSettings(); break;
    case 'R': loadSettings(); applyPins(); break;
    case 'D': loadDefaults(); applyPins(); break;
    default: Serial.println(F("E unknown command")); return;
  }
  Serial.print(F("K "));
  Serial.println(line[0]);
}

void readCommands() {
  static char line[48];
  static uint8_t length = 0;
  while (Serial.available()) {
    char ch = Serial.read();
    if (ch == '\n') {
      line[length < sizeof(line) ? length : 0] = 0;   // an overlong line becomes an empty, unknown command
      runCommand(line);
      length = 0;
    } else if (ch != '\r' && length < sizeof(line)) {
      line[length++] = ch;
    }
  }
}

void setup() {
  Serial.begin(115200);
  loadSettings();
  applyPins();
  readInputs();
  joystick.setThrottle(CENTRE);
  joystick.begin(false);
  Keyboard.begin();
  Mouse.begin();
}

void loop() {
  readCommands();
  checkNextPlug();
  readInputs();
  sendJoystick();
  moveMouse();
  sendRadio();
  sendLive();
}
