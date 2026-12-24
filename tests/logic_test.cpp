// Run: tests/run.sh
#include "../code/main/logic.h"
#include <cstdio>
static int failed = 0;
#define CHECK(x) do { if (!(x)) { printf("FAILED line %d: %s\n", __LINE__, #x); failed++; } } while (0)

int main() {
  PinConfig stick = {AXIS, 0, 0, 13, 20, 500, 1000}, flipped = stick, slider = {AXIS, 2, SLIDER, 0, 100, 512, 900};
  flipped.flags = INVERT;
  for (int r = 487; r <= 513; r++) CHECK(shape(r, stick) == 512 && shape(r, flipped) == 512);
  CHECK(shape(20, stick) == 0 && shape(0, stick) == 0 && shape(1000, stick) == 1023 && shape(1023, stick) == 1023);
  CHECK(shape(20, flipped) == 1023 && shape(1000, flipped) == 0);
  CHECK(shape(100, slider) == 0 && shape(900, slider) == 1023 && shape(0, slider) == 0 && shape(1023, slider) == 1023);
  slider.flags |= INVERT;
  CHECK(shape(100, slider) == 1023 && shape(900, slider) == 0);
  for (int r = 1; r <= 1023; r++) {   // always moves the right way, never jumps
    int step = shape(r, stick) - shape(r - 1, stick);
    CHECK(step >= 0 && step <= 3);
  }
  for (int p = 0; p < PIN_COUNT; p++) CHECK(isValid(p, defaultConfig(p)));
  CHECK(!isValid(2, stick) && isValid(4, stick) && !isValid(20, stick));
  PinConfig bad = stick; bad.centre = bad.low; CHECK(!isValid(14, bad));
  bad = stick; bad.deadzone = 255; bad.low = 400; CHECK(!isValid(14, bad));
  bad = stick; bad.target = 6; CHECK(!isValid(14, bad));
  bad = {KEY, 0, 0, 13, 0, 512, 1023}; CHECK(!isValid(2, bad));

  PinConfig out = {PPM_OUT, 0, 0, 13, 0, 512, 1023}; CHECK(isValid(9, out) && !isValid(10, out) && !isValid(1, out));
  out.mode = CRSF_OUT; CHECK(isValid(1, out) && !isValid(9, out));
  CHECK(ppmTicks(0) == 2000 && ppmTicks(512) / 10 == 300 && ppmTicks(1023) == 4000);
  CHECK(PPM_PERIOD - PPM_CHANNELS * 4000L > 8000);   // the gap that marks a new frame is always the longest
  CHECK(crsfValue(0) == 172 && crsfValue(512) == 992 && crsfValue(1023) == 1811);
  const uint8_t known[] = "123456789"; CHECK(crsfChecksum(known, 9) == 0xBC);   // published check value of CRC-8/DVB-S2
  int values[16]; for (int i = 0; i < 16; i++) values[i] = i * 68;
  uint8_t f[CRSF_FRAME + 1]; f[CRSF_FRAME] = 0x5A; crsfFrame(values, f);
  CHECK(f[0] == 0xEE && f[1] == 24 && f[2] == 0x16 && f[CRSF_FRAME] == 0x5A && crsfChecksum(f + 2, 24) == 0);
  for (int c = 0; c < 16; c++) {                       // read back as a receiver does
    int v = 0; for (int i = 0; i < 11; i++) { int bit = c * 11 + i; v |= (f[3 + bit / 8] >> bit % 8 & 1) << i; }
    CHECK(v == crsfValue(values[c]));
  }

  const int ax[6] = {100, 200, 1023, 400, 500, 0};
  const uint8_t arm = FROM_BUTTON | TOGGLE;
  for (int i = 0; i < CRSF_CHANNELS; i++) CHECK(isValidSource(defaultSource(i)));
  CHECK(defaultSource(2) == FROM_AXIS + 2 && defaultSource(4) == arm);            // throttle on 3, arming on 5
  CHECK(channelValue(1, ax, 0, 0) == 100 && channelValue(1 | REVERSE, ax, 0, 0) == 923 && channelValue(0, ax, 0xFFFF, 0xFFFF) == 0);
  CHECK(channelValue(arm, ax, 1, 0) == 0 && channelValue(arm, ax, 0, 1) == TOP);  // follows the switch, not the finger
  CHECK(channelValue(FROM_BUTTON + 15, ax, 0x8000, 0) == TOP && channelValue(FROM_BUTTON + 15, ax, 0x7FFF, 0) == 0);
  const int brake[6] = {0, 0, 0, 0, 0, 1023}, rest[6] = {0, 0, 0, 0, 0, 0};
  CHECK(channelValue(FROM_DRIVE, ax, 0, 0) == TOP && channelValue(FROM_DRIVE, brake, 0, 0) <= 1 && channelValue(FROM_DRIVE, rest, 0, 0) == CENTRE);
  CHECK(!isValidSource(25) && !isValidSource(1 | TOGGLE) && !isValidSource(FROM_DRIVE | TOGGLE));

  Debounce b;
  CHECK(b.update(true, 100) && b.pressed);
  CHECK(!b.update(false, 103) && b.pressed);      // bounce ignored
  CHECK(b.update(false, 109) && !b.pressed);
  CHECK(b.update(true, 250) && b.update(false, 3));   // clock wraps around
  puts(failed ? "logic: FAILED" : "logic: all checks pass");
  return failed != 0;
}
