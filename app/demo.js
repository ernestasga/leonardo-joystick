// A pretend board: answers the serial commands the way the firmware does. The app uses it for "Try without a board", the tests and the README pictures use it too.
function makePretendBoard() {
  const cfg = Array.from({ length: 20 }, (_, p) => [p, p > 13 ? 4 : p > 1 && p < 11 ? 1 : 0, p > 13 ? [0, 1, 4, 3, 2, 5][p - 14] : Math.max(0, p < 11 ? p - 2 : 0), 0, 13, 0, 512, 1023]);
  const raw = Array(20).fill(0).fill(-1, 14); raw[14] = 155; raw[15] = 156; raw[19] = 611; const old = location.hash === '#old', src = [1, 2, 3, 4, 71, 8, 6, 5, 9, 10, 11, 12, 13, 14, 15, 16], slots = [{ used: 1, name: '', cfg: JSON.stringify(cfg), src: JSON.stringify(src) }, {}, {}, {}]; let at = 0;
  window.board = { raw, cfg, src, slots, sent: [], axes: [512, 512, 0, 512, 512, 0] };
  const info = () => { if (!old) { slots.forEach((f, i) => reply(`F ${i} ${+(i === at)} ${f.used ? 1 : 0} ${f.name || ''}`)); src.forEach((v, i) => reply(`M ${i} ${v}`)); } cfg.forEach(c => reply('P ' + c.join(' '))); };
  let out; const reply = t => out.enqueue(new TextEncoder().encode(t + '\n'));
  const port = { open: async () => {
    port.readable = new ReadableStream({ start(c) { out = c; } });
    port.writable = new WritableStream({ write(d) { for (const l of new TextDecoder().decode(d).trim().split('\n')) { board.sent.push(l); const a = l.split(' ');
      if (l === '?') { reply('I adaptive-controller ' + (old ? '2.1.0' : '2.2.0')); info(); }
      else if (a[0] === 'M') { src[a[1]] = +a[2]; reply(l); }
      else if (a[0] === 'N') { slots[at].name = l.slice(2); reply(`F ${at} 1 ${slots[at].used ? 1 : 0} ${slots[at].name}`); reply('K N'); }
      else if (a[0] === 'W') { Object.assign(slots[at], { used: 1, cfg: JSON.stringify(cfg), src: JSON.stringify(src) }); reply('K W'); }
      else if (a[0] === 'U') { at = +a[1]; if (slots[at].used) { JSON.parse(slots[at].cfg).forEach((c, i) => { cfg[i] = c; }); JSON.parse(slots[at].src).forEach((v, i) => { src[i] = v; }); } reply('K U'); } else if (a[0] === 'P') { cfg[a[1]] = a.slice(1).map(Number); reply(l); } else reply('K ' + a[0]); } } });
    setInterval(() => { if (!old) reply('C ' + src.map(v => { const f = v & 63, x = f > 0 && f < 7 ? board.axes[f - 1] : f === 24 ? 512 + (board.axes[2] - board.axes[5]) / 2 : 0; return Math.round(v & 128 ? 1023 - x : x); }).join(' ')); }, 60); setInterval(() => reply('L ' + [...raw, ...board.axes, 0].join(' ')), 20); }, close: async () => {}, setSignals: async () => {} };
  port.animate = () => setInterval(() => { const t = Date.now() / 900; board.raw[14] = Math.round(512 + 380 * Math.cos(t)); board.raw[15] = Math.round(512 + 380 * Math.sin(t)); board.axes[0] = board.raw[14]; board.axes[1] = board.raw[15]; }, 30);   // a stick going round, so there is something to see
  return port;
}
if (typeof module !== 'undefined') module.exports = makePretendBoard;
