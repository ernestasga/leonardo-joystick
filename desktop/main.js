// Adaptive Controller as a desktop program: one window showing app/index.html, allowed to open the board's serial port.
const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const page = app.isPackaged ? path.join(process.resourcesPath, 'web', 'index.html') : path.join(__dirname, '..', 'app', 'index.html');

function open() {
  const shot = process.env.ADAPTIVE_CONTROLLER_SHOT;      // for the README pictures: press "Try without a board", save a picture, leave
  const win = new BrowserWindow({ width: 1300, height: 900, minWidth: 900, minHeight: 600, title: 'Adaptive Controller', autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true } });
  const ses = win.webContents.session;
  // The page asks for an Arduino port; with one board connected there is nothing to choose.
  ses.on('select-serial-port', async (event, ports, contents, done) => {
    event.preventDefault();
    if (ports.length < 2) return done(ports[0]?.portId ?? '');
    const pick = await dialog.showMessageBox(win, { message: 'Which board?', buttons: [...ports.map(p => p.displayName || p.portName), 'Cancel'], cancelId: ports.length });
    done(ports[pick.response]?.portId ?? '');
  });
  ses.setPermissionCheckHandler((contents, permission) => permission === 'serial');
  ses.setDevicePermissionHandler(details => details.deviceType === 'serial');
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.loadFile(page);
  if (shot) win.webContents.once('did-finish-load', async () => {
    await win.webContents.executeJavaScript('document.getElementById("demo").click(); new Promise(done => { const wait = setInterval(() => { if (document.querySelector("#status.on")) { clearInterval(wait); setTimeout(() => { scrollTo(0, 0); setTimeout(done, 200); }, 800); } }, 50); })');
    require('fs').writeFileSync(shot, (await win.webContents.capturePage()).toPNG()); app.quit();
  });
  if (process.env.ADAPTIVE_CONTROLLER_CHECK) win.webContents.once('did-finish-load', async () => {      // used by the build check: say what loaded, then leave
    console.log(await win.webContents.executeJavaScript('JSON.stringify({ title: document.title, serial: !!navigator.serial, status: document.getElementById("status").textContent })'));
    app.quit();
  });
}
app.whenReady().then(open);
app.on('window-all-closed', () => app.quit());
