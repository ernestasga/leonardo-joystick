// Checks the board talk against a pretend board. Run: node test.mjs
import { Board } from './board.mjs';
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'pass' : 'FAIL', n, more); };
const cfg = Array.from({ length: 20 }, (_, p) => [p, p > 13 ? 4 : 0, p > 13 ? p - 14 : 0, 0, 13, 0, 512, 1023]), sent = [];
const board = new Board(text => { const l = text.trim(), a = l.split(' '); sent.push(l); setTimeout(() => {
  if (l === '?') { board.receive('I adaptive-controller 2.2.0'); board.receive('F 0 1 1 Driving'); board.receive('F 1 0 0 '); board.receive('M 0 1'); cfg.forEach(c => board.receive('P ' + c.join(' '))); board.receive('K ?'); }
  else if (a[0] === 'P' && +a[1] > 19) board.receive('E not possible on this pin');
  else if (a[0] === 'P') { cfg[a[1]] = a.slice(1).map(Number); board.receive(l); board.receive('K P'); }
  else if (a[0] !== 'X') board.receive('K ' + a[0]); }); });
await board.read();
check('reads version, profiles and pins', board.version === '2.2.0' && board.profiles[0].name === 'Driving' && board.pins.length === 20 && board.pins[14].mode === 4);
check('describes a pin', board.describe(board.pins[16]) === 'Joystick axis Z', board.describe(board.pins[16]));
const setup = JSON.parse(JSON.stringify(board.setup())); setup.pins[15].flags = 1; await board.apply(setup);
check('a setup file goes back pin by pin', sent.filter(l => l.startsWith('P ')).length === 20 && cfg[15][3] === 1 && sent.includes('M 0 1'));
check('a refusal is an error', await board.send('P 99 0 0 0 0 0 0 0').then(() => false, e => /refused/.test(e.message)));
check('silence is an error', await board.send('X', 150).then(() => false, e => /did not answer/.test(e.message)));
check('a wrong file is refused', await board.apply({ pins: [] }).then(() => false, e => /not a joystick setup/.test(e.message)));
console.log(bad ? bad + ' FAILED' : 'cli: all checks pass'); process.exit(bad ? 1 : 0);
