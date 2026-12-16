const { contextBridge, ipcRenderer } = require('electron');

let saveHandler;
ipcRenderer.on('game:save-before-close', async (_event, id) => {
  try {
    const result = await saveHandler?.();
    ipcRenderer.send('game:saved', id, result !== false);
  } catch {
    ipcRenderer.send('game:saved', id, false);
  }
});

contextBridge.exposeInMainWorld('mingdengDesktop', {
  isDesktop: true,
  platform: process.platform,
  appTitle: '明灯传-极乐之梦',
  onBeforeClose(handler) {
    if (typeof handler !== 'function') throw new TypeError('Expected a save callback');
    saveHandler = handler;
    return () => {
      if (saveHandler === handler) saveHandler = undefined;
    };
  },
});
