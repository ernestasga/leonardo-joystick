// The app against a pretend board. Run: node tests/app.mjs   (needs Google Chrome and playwright-core; PLAYWRIGHT=<path to its index.mjs> if it is not installed here)
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const b = await chromium.launch({ channel: 'chrome' }), page = await b.newPage({ viewport: { width: 1300, height: 900 } });
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'pass' : 'FAIL', n, more); };
page.on('pageerror', e => check('no errors', false, e.message));
await page.addInitScript(() => {
  const cfg = Array.from({ length: 20 }, (_, p) => [p, p > 13 ? 4 : p > 1 && p < 11 ? 1 : 0, p > 13 ? [0, 1, 4, 3, 2, 5][p - 14] : Math.max(0, p < 11 ? p - 2 : 0), 0, 13, 0, 512, 1023]);
  const raw = Array(20).fill(0).fill(-1, 14); raw[14] = 155; raw[15] = 156; raw[19] = 611; window.board = { raw, cfg, sent: [] };
  let out; const reply = t => out.enqueue(new TextEncoder().encode(t + '\n'));
  const port = { open: async () => {
    port.readable = new ReadableStream({ start(c) { out = c; } });
    port.writable = new WritableStream({ write(d) { for (const l of new TextDecoder().decode(d).trim().split('\n')) { board.sent.push(l); const a = l.split(' ');
      if (l === '?') { reply('I adaptive-controller 2.1.0'); cfg.forEach(c => reply('P ' + c.join(' '))); } else if (a[0] === 'P') { cfg[a[1]] = a.slice(1).map(Number); reply(l); } else reply('K ' + a[0]); } } });
    setInterval(() => reply('L ' + [...raw, 512, 512, 512, 512, 512, 512, 0].join(' ')), 20); }, close: async () => {}, setSignals: async () => {} };
  Object.defineProperty(navigator, 'serial', { value: { getPorts: async () => [port], requestPort: async () => port } });
});
await page.goto(new URL('../app/index.html', import.meta.url).href); await page.waitForSelector('#status.on');
const set = (p, v) => page.evaluate(([p, v]) => { board.raw[p] = v; }, [p, v]).then(() => page.waitForTimeout(70)), text = s => page.textContent(s), next = () => page.click('#wnext');
await page.click('#guide'); check('Next waits for movement', await page.isDisabled('#wnext'));
for (const v of [249, 721, 249]) await set(19, v);
check('wheel found', /pin A5.*249 to 721/.test(await text('#wfound')), await text('#wfound'));
await page.screenshot({ path: process.env.SHOT ? process.env.SHOT + '/guide.png' : '/dev/null', type: 'png' }).catch(() => {});
await next(); check('asks for the left edge, never the centre', /LEFT/.test(await text('#wtext')));
await set(19, 480); await next(); check('refuses the middle', /in the middle/.test(await text('#wfound')) || /LEFT/.test(await text('#wtext')));
await set(19, 249); await next();
for (const v of [877, 155]) await set(14, v); await next(); await next();
for (const v of [850, 156]) await set(15, v); await next(); await next(); await page.waitForTimeout(400);
const cfg = await page.evaluate(() => board.cfg), sent = await page.evaluate(() => board.sent);
check('wheel is steering, centre halfway', cfg[19][2] === 0 && cfg[19][3] === 0 && Math.abs(cfg[19][6] - 485) <= 1, cfg[19].join(' '));
check('throttle and brake', cfg[14][2] === 2 && cfg[15][2] === 5 && cfg[14][3] === 2 && cfg[15][3] === 2, cfg[14].join(' ') + ' | ' + cfg[15].join(' '));
check('every axis used once', new Set(cfg.slice(14).map(c => c[2])).size === 6); check('saved on the board', sent.at(-1) === 'W');
await set(19, 470); check('centre finder says which way', /Turn right 15/.test(await text('#cbig')), await text('#cbig'));
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/app.png' });
await set(19, 485); check('exact centre', /Exact centre/.test(await text('#cbig')));
// a wheel wired the other way round
await page.click('#guide'); for (const v of [721, 249, 721]) await set(19, v); await next(); await next(); await page.click('#wskip'); await page.click('#wskip'); await page.waitForTimeout(300);
await set(19, 500); check('reversed wheel turns the right way', /Turn right 15/.test(await text('#cbig')), await text('#cbig'));
const pedals = () => page.evaluate(() => JSON.stringify([board.cfg[14], board.cfg[15]])), before = await pedals();
await page.click('#wheel'); for (const v of [260, 700, 260]) await set(19, v); await next(); await next(); await page.waitForTimeout(300);
check('wheel only leaves the pedals alone', await page.isHidden('#wizard') && before === await pedals() && (await page.evaluate(() => board.cfg[19][6])) === 480);
const opts = async p => { await page.click(`#pins button:nth-child(${p + 1})`); return page.textContent('#mode'); };
check('PPM only on D9, CRSF only on D1', /PPM/.test(await opts(9)) && !/CRSF/.test(await opts(9)) && /CRSF/.test(await opts(1)) && !/PPM|CRSF/.test(await opts(2)));
await opts(9); await page.selectOption('#mode', '6'); await page.waitForTimeout(150); check('PPM switched on', (await page.evaluate(() => board.cfg[9][1])) === 6 && /sending/.test(await text('#pins button:nth-child(10)')));
await b.close(); console.log(bad ? bad + ' FAILED' : 'app: all checks pass'); process.exit(bad ? 1 : 0);
