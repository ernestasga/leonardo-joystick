#!/usr/bin/env node
// Command line for the Adaptive Controller board. Run without arguments for help.
import fs from 'fs';
import { Board, AXES, pinName } from './board.mjs';

const HELP = `Adaptive Controller, command line

  adaptive-controller ports                 list serial ports, boards first
  adaptive-controller info                  version, profiles, what every pin does, radio channels
  adaptive-controller watch                 live values until Ctrl+C
  adaptive-controller profile <1-4>         use another profile
  adaptive-controller name <text>           name the profile in use
  adaptive-controller save                  keep the current settings on the board
  adaptive-controller export <file.json>    write the setup to a file (the same file the app uses)
  adaptive-controller import <file.json>    load a setup from a file, then save it with "save"
  adaptive-controller send <line>           send one raw command, for example: send "P 18 4 0 0 13 0 512 1023"

  --port <path>   use this port instead of the first board found
`;
const args = process.argv.slice(2), at = args.indexOf('--port'), wanted = at >= 0 ? args.splice(at, 2)[1] : null, [cmd, ...rest] = args;
if (!cmd || cmd === 'help' || cmd === '--help') { console.log(HELP); process.exit(0); }
const { SerialPort } = await import('serialport');
const isBoard = p => ['2341', '2a03'].includes((p.vendorId || '').toLowerCase());
const ports = await SerialPort.list();
if (cmd === 'ports') { for (const p of ports.sort((a, b) => isBoard(b) - isBoard(a))) console.log((isBoard(p) ? 'board  ' : '       ') + p.path + (p.manufacturer ? '  ' + p.manufacturer : '')); if (!ports.length) console.log('No serial ports.'); process.exit(0); }
const path = wanted || ports.find(isBoard)?.path;
if (!path) { console.error('No board found. Check the USB cable, or give --port.'); process.exit(1); }
const port = new SerialPort({ path, baudRate: 115200 });
const board = new Board(text => port.write(text)); let tail = '';
port.on('data', d => { const lines = (tail + d).split('\n'); tail = lines.pop(); lines.forEach(l => board.receive(l)); });
port.on('error', e => { console.error('Cannot open ' + path + ': ' + e.message + '. Close the app or the Arduino IDE if they are using it.'); process.exit(1); });
await new Promise(open => port.on('open', open)); port.set({ dtr: true });
const end = code => port.close(() => process.exit(code));
try {
  await board.read();
  if (cmd === 'info') {
    console.log(`Adaptive Controller ${board.version} on ${path}`);
    board.profiles.forEach(f => console.log(`Profile ${f.n + 1}${f.active ? ' (in use)' : ''}: ${f.used ? f.name || 'no name' : 'empty'}`));
    board.pins.forEach((c, p) => { if (c.mode) console.log(`${pinName(p).padEnd(4)}${board.describe(c)}` + (c.mode === 4 || c.mode === 5 ? `   range ${c.low}-${c.high}, rests at ${c.mid}` : '')); });
    if (board.sources.length) console.log('Radio channels: ' + board.sources.join(' '));
  } else if (cmd === 'watch') {
    await board.send('S 1'); process.on('SIGINT', async () => { await board.send('S 0').catch(() => {}); process.stdout.write('\n'); end(0); });
    board.onLive = v => process.stdout.write('\r' + AXES.map((a, i) => `${a} ${String(v[20 + i]).padStart(4)}`).join('  ') + '  buttons ' + v[26].toString(2).padStart(16, '0'));
    await new Promise(() => {});
  } else if (cmd === 'profile') { await board.send('U ' + (+rest[0] - 1)); await board.read(); console.log('Using profile ' + rest[0] + '.'); }
  else if (cmd === 'name') { await board.send('N ' + rest.join(' ')); console.log('Named. Use "save" to keep it.'); }
  else if (cmd === 'save') { await board.send('W'); console.log('Saved on the board.'); }
  else if (cmd === 'export') { fs.writeFileSync(rest[0], JSON.stringify(board.setup(), null, 1)); console.log('Wrote ' + rest[0] + '.'); }
  else if (cmd === 'import') { await board.apply(JSON.parse(fs.readFileSync(rest[0], 'utf8'))); console.log('Loaded. Try it, then use "save" to keep it.'); }
  else if (cmd === 'send') { await board.send(rest.join(' ')); console.log('Done.'); }
  else { console.error('Unknown command. Run without arguments for help.'); end(1); }
  end(0);
} catch (e) { console.error(e.message); end(1); }
