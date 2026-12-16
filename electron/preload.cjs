/**
 * Minimal secure preload script with contextIsolation enabled.
 * Exposes read-only desktop environment metadata without leaking Node APIs.
 */
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('mingdengDesktop', {
  isDesktop: true,
  platform: process.platform,
  appTitle: '明灯传·极乐之梦',
});
