document.addEventListener('DOMContentLoaded', () => {
  const apiInput = document.getElementById('apiBaseUrl');
  const saveBtn = document.getElementById('saveBtn');
  const openStudioBtn = document.getElementById('openStudioBtn');
  const msg = document.getElementById('msg');

  chrome.storage.local.get(['apiBaseUrl'], (res) => {
    apiInput.value = res.apiBaseUrl || 'https://gameforge-cortex.vercel.app';
  });

  saveBtn.addEventListener('click', async () => {
    const cleanUrl = (apiInput.value || 'https://gameforge-cortex.vercel.app').trim().replace(/\/+$/, '');
    chrome.storage.local.set({ apiBaseUrl: cleanUrl });
    msg.style.color = '#38bdf8';
    msg.textContent = 'Testando conexão com o Cortex Backend...';

    try {
      const r = await fetch(`${cleanUrl}/api/health`);
      if (r.ok) {
        msg.style.color = '#4ade80';
        msg.textContent = '✅ Conectado ao Backend Cortex com sucesso!';
      } else {
        throw new Error('Status ' + r.status);
      }
    } catch {
      msg.style.color = '#fbbf24';
      msg.textContent = '⚡ Salvo! API offline no momento (usando Core Local embutido).';
    }
  });

  openStudioBtn.addEventListener('click', () => {
    const cleanUrl = (apiInput.value || 'https://gameforge-cortex.vercel.app').trim().replace(/\/+$/, '');
    chrome.tabs.create({ url: cleanUrl });
  });
});
