// Talks to the board over its serial lines. Works on anything that can write text and hand over received lines, so it can be tested without a board.
export const MODES = ['Nothing', 'Joystick button', 'Keyboard key', 'Mouse button', 'Joystick axis', 'Mouse movement', 'Radio output (PPM)', 'Radio output (CRSF)'];
export const AXES = ['X', 'Y', 'Z', 'Rx', 'Ry', 'Rz'];
export const pinName = p => p < 14 ? 'D' + p : 'A' + (p - 14);
const KEYS = ['mode', 'target', 'flags', 'dead', 'low', 'mid', 'high'];

export class Board {
  constructor(write) { this.write = write; this.waiting = []; this.live = null; this.channels = null; this.reset(); }
  reset() { this.version = ''; this.pins = []; this.profiles = []; this.sources = []; }
  receive(text) {                       // one line from the board
    const [kind, ...rest] = text.trim().split(' ');
    if (kind === 'L') { this.live = rest.map(Number); this.onLive?.(this.live); return; }
    if (kind === 'C') { this.channels = rest.map(Number); return; }
    if (kind === 'I') this.version = rest[1] || '';
    if (kind === 'P') { const [p, ...v] = rest.map(Number); this.pins[p] = Object.fromEntries(KEYS.map((k, i) => [k, v[i]])); }
    if (kind === 'F') this.profiles[+rest[0]] = { n: +rest[0], active: rest[1] === '1', used: rest[2] === '1', name: rest.slice(3).join(' ').trim() };
    if (kind === 'M') this.sources[+rest[0]] = +rest[1];
    if (kind === 'K' || kind === 'E') { const next = this.waiting.shift(); if (next) kind === 'K' ? next.done() : next.fail(new Error('The board refused that: ' + rest.join(' '))); }
  }
  send(line, wait = 2000) {             // resolves when the board has answered that line
    return new Promise((done, fail) => {
      const entry = { done, fail }; this.waiting.push(entry); this.write(line + '\n');
      setTimeout(() => { const i = this.waiting.indexOf(entry); if (i >= 0) { this.waiting.splice(i, 1); fail(new Error('The board did not answer "' + line + '". Is it the Adaptive Controller firmware?')); } }, wait);
    });
  }
  async read() { this.reset(); await this.send('?'); return this; }
  pinLine(p, c) { return ['P', p, ...KEYS.map(k => c[k])].join(' '); }
  describe(c) { return c.mode === 4 ? 'Joystick axis ' + AXES[c.target] + (c.flags & 1 ? ', reversed' : '') + (c.flags & 2 ? ', pedal or slider' : '') : c.mode === 1 ? 'Joystick button ' + (c.target + 1) : MODES[c.mode] + (c.mode === 2 || c.mode === 3 || c.mode === 5 ? ' ' + c.target : ''); }
  setup() { const a = this.profiles.find(f => f?.active); return { name: a?.name ?? '', pins: this.pins, channels: this.sources }; }   // the same file the app saves and loads
  async apply(data) {
    const list = Array.isArray(data) ? data : data.pins, from = data.channels || [];
    if (!Array.isArray(list) || list.length !== 20 || list.some(c => KEYS.some(k => !Number.isInteger(c[k]))) || from.length > 16 || from.some(v => !Number.isInteger(v))) throw new Error('That file is not a joystick setup.');
    for (let p = 0; p < 20; p++) await this.send(this.pinLine(p, list[p]));
    if (this.profiles.length) for (const [i, v] of from.entries()) await this.send(`M ${i} ${v}`);
  }
}
