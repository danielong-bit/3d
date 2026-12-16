const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('node:path');

const isDev = !app.isPackaged && process.argv.includes('--dev');

// Wait for the renderer to finish writing its current save before destroying the window.
function protectSave(win) {
  let confirmed = false;
  let pending = false;
  let serial = 0;
  let timeout;
  const close = () => {
    if (win.isDestroyed()) return;
    confirmed = true;
    win.close();
  };
  const failed = async () => {
    clearTimeout(timeout);
    if (win.isDestroyed()) return;
    ++serial; // Ignore a late completion for the timed-out attempt.
    const choice = await dialog.showMessageBox(win, {
      type: 'warning',
      title: '明灯传-极乐之梦',
      message: '尚未确认存档成功。要返回游戏重试吗？',
      buttons: ['返回游戏', '不保存并退出'],
      defaultId: 0,
      cancelId: 0,
    });
    pending = false;
    if (choice.response === 1) close();
  };
  const onSaved = (event, id, ok) => {
    if (win.isDestroyed() || event.sender !== win.webContents ||
        event.senderFrame !== win.webContents.mainFrame || !pending || id !== serial) return;
    clearTimeout(timeout);
    if (ok === true) close();
    else void failed();
  };
  ipcMain.on('game:saved', onSaved);
  win.on('close', event => {
    if (confirmed) return;
    event.preventDefault();
    if (pending) return;
    pending = true;
    timeout = setTimeout(failed, 4000);
    try {
      win.webContents.send('game:save-before-close', ++serial);
    } catch {
      void failed();
    }
  });
  win.on('closed', () => {
    clearTimeout(timeout);
    ipcMain.removeListener('game:saved', onSaved);
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 1024, minHeight: 640,
    useContentSize: true,
    title: '明灯传-极乐之梦',
    backgroundColor: '#0e0b09',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: isDev,
    },
  });
  const page = win.webContents;
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('will-navigate', event => event.preventDefault());
  page.on('will-attach-webview', event => event.preventDefault());
  if (!isDev) page.on('context-menu', event => event.preventDefault());
  page.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      if (!input.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
    }
    if (!isDev && (input.key === 'F5' || ((input.control || input.meta) && input.code === 'KeyR'))) {
      event.preventDefault();
    }
  });
  win.once('ready-to-show', () => win.show());
  protectSave(win);
  const loaded = isDev
    ? win.loadURL('http://localhost:3000')
    : win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  loaded.catch(error => {
    if (!win.isDestroyed()) {
      dialog.showErrorBox('游戏启动失败', error.message);
      win.destroy();
    }
  });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
