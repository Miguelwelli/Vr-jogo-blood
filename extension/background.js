/**
 * GameForge Cortex — Service Worker (Background) da Extensão Chrome/Edge
 * Faz a ponte híbrida com o Backend API/MCP quando online,
 * sem problemas de CORS das abas do ChatGPT, Gemini e Claude.
 */

const DEFAULT_SETTINGS = {
  apiBaseUrl: 'https://gameforge-cortex.vercel.app',
  defaultEngine: 'auto',
  defaultGenre: 'auto',
  defaultMode: 'architect_and_build',
  activeSlice: 'slice_1_toy',
  activeProjectId: 'vr-blood-arena-demo',
  memoryNotes: ''
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS), (existing) => {
    const merged = { ...DEFAULT_SETTINGS, ...existing };
    chrome.storage.local.set(merged);
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === 'CORTEX_API_CALL') {
    handleBackendCall(message)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Backend indisponível' }));
    return true; // Mantém canal assíncrono aberto
  }

  return false;
});

async function handleBackendCall({ endpoint, method = 'POST', payload }) {
  const settings = await chrome.storage.local.get(['apiBaseUrl']);
  const baseUrl = (settings.apiBaseUrl || DEFAULT_SETTINGS.apiBaseUrl).replace(/\/+$/, '');
  const url = `${baseUrl}${endpoint}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(payload || {}),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}
