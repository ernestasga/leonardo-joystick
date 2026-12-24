// The app against a pretend board. Run: node tests/app.mjs   (needs Google Chrome and playwright-core; PLAYWRIGHT=<path to its index.mjs> if it is not installed here)
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const b = await chromium.launch({ channel: 'chrome' }), page = await b.newPage({ viewport: { width: 1300, height: 900 } });
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'pass' : 'FAIL', n, more); };
page.on('pageerror', e => check('no errors', false, e.message));
await page.addInitScript(() => {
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
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/centre.png' });
await set(19, 485); check('exact centre', /Exact centre/.test(await text('#cbig')));
// a wheel wired the other way round
await page.click('#guide'); for (const v of [721, 249, 721]) await set(19, v); await next(); await next(); await page.click('#wskip'); await page.click('#wskip'); await page.waitForTimeout(300);
await set(19, 500); check('reversed wheel turns the right way', /Turn right 15/.test(await text('#cbig')), await text('#cbig'));
const pedals = () => page.evaluate(() => JSON.stringify([board.cfg[14], board.cfg[15]])), before = await pedals();
await page.click('#wheel'); for (const v of [260, 700, 260]) await set(19, v); await next(); await next(); await page.waitForTimeout(300);
check('wheel only leaves the pedals alone', await page.isHidden('#wizard') && before === await pedals() && (await page.evaluate(() => board.cfg[19][6])) === 480);
const tab = n => page.click(`[data-page=${n}]`), shot = n => process.env.SHOT && page.waitForTimeout(150).then(() => page.screenshot({ path: `${process.env.SHOT}/${n}.png`, fullPage: true })), pause = () => page.waitForTimeout(400);
const now = f => page.evaluate(f), pill = i => `#profiles button:nth-child(${i})`;
check('four profiles, first in use', await page.locator('#profiles button').count() === 4 && await page.getAttribute(pill(1), 'aria-pressed') === 'true');
await page.click(pill(2)); await pause();
check('a new profile starts as a copy and is not saved yet', (await now(() => board.cfg[19][6])) === 480 && await page.isEnabled('#save'));
await tab('radio'); await page.click('[data-preset=Drone]'); await pause();
check('drone order and arming on 5', JSON.stringify(await now(() => board.src.slice(0, 6))) === '[1,2,3,4,71,8]' && (await text(pill(2))) === 'Drone', JSON.stringify(await now(() => board.src)));
check('missing pitch stick is pointed out', /Nothing is connected/.test(await text('.ch:nth-child(2) em')) && (await text('.ch:nth-child(1) em')) === '');
check('radio starts off', !(await page.isChecked('#crsf')) && !(await page.isChecked('#ppm')));
await page.check('#crsf'); await page.check('#ppm'); await pause();
check('both outputs on', (await now(() => board.cfg[1][1] + ' ' + board.cfg[9][1])) === '7 6' && /CRSF and PPM/.test(await text('#radiostate')));
await page.selectOption('.ch:nth-child(4) select', '24'); await page.check('.ch:nth-child(4) input'); await pause(); check('channel source and reverse', (await now(() => board.src[3])) === (24 | 128));
await page.evaluate(() => { board.axes = [660, 512, 740, 512, 512, 0]; }); await page.waitForTimeout(150); await shot('radio'); await page.click('#save'); await pause(); check('saved', await page.isDisabled('#save'));
await page.click(pill(1)); await pause();
check('back in the first profile everything is as before', !(await page.isChecked('#crsf')) && (await now(() => board.src[3])) === 4 && await page.isDisabled('#save'));
await page.click(pill(2)); await pause(); check('the drone profile comes back', await page.isChecked('#crsf') && (await now(() => board.src[3])) === 152);
await page.uncheck('#crsf'); await page.uncheck('#ppm'); await page.click('#save'); await pause(); check('radio off again', (await now(() => board.cfg[1][1] + ' ' + board.cfg[9].slice(1, 3))) === '0 1,7');
await tab('drive'); await set(19, 600); await set(14, 700); await shot('app');
for (const w of [390, 820]) { await page.setViewportSize({ width: w, height: 844 }); for (const n of ['drive', 'radio', 'pinpage']) { await tab(n); const extra = await now(() => document.documentElement.scrollWidth - innerWidth); check(`${n} fits ${w}`, extra <= 0, extra > 0 ? extra : ''); } if (w === 390) { await tab('radio'); await shot('phone'); } }
await page.setViewportSize({ width: 1300, height: 900 }); await tab('pinpage'); await shot('pins');
const opts = async p => { await page.click(`#pins button:nth-child(${p + 1})`); return page.textContent('#mode'); };
check('PPM only on D9, CRSF only on D1', /PPM/.test(await opts(9)) && !/CRSF/.test(await opts(9)) && /CRSF/.test(await opts(1)) && !/PPM|CRSF/.test(await opts(2)));
await opts(9); await page.selectOption('#mode', '6'); await page.waitForTimeout(150); check('PPM switched on', (await page.evaluate(() => board.cfg[9][1])) === 6 && /sending/.test(await text('#pins button:nth-child(10)')));
page.on('dialog', d => d.accept()); await page.goto('about:blank'); await page.goto(new URL('../app/index.html#old', import.meta.url).href); await page.waitForSelector('#status.on'); await page.waitForTimeout(1700);
check('an older board gets a notice and still works', await page.isVisible('#old') && await page.isEnabled('#guide') && await page.locator('#profiles button').count() === 0);
await b.close(); console.log(bad ? bad + ' FAILED' : 'app: all checks pass'); process.exit(bad ? 1 : 0);
