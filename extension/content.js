/**
 * GameForge Cortex — Content Script Universal para ChatGPT, Gemini e Claude
 * Detecta automaticamente qual IA está aberta, lê/injeta no campo de chat nativo
 * (ProseMirror / RichTextarea / ContentEditable / Textarea) e audita blocos de código da conversa.
 */

(function () {
  if (window.__GAMEFORGE_CORTEX_INJECTED__) return;
  window.__GAMEFORGE_CORTEX_INJECTED__ = true;

  function detectCurrentHostAI() {
    const host = window.location.hostname;
    if (host.includes('claude.ai')) return { id: 'claude', label: 'Claude' };
    if (host.includes('gemini.google.com')) return { id: 'gemini', label: 'Gemini' };
    if (host.includes('chatgpt.com') || host.includes('openai.com')) return { id: 'chatgpt', label: 'ChatGPT' };
    return { id: 'universal', label: 'IA Detectada' };
  }

  function findChatInputElement() {
    const selectors = [
      '#prompt-textarea',                             // ChatGPT (ProseMirror div ou textarea)
      'div.ProseMirror[contenteditable="true"]',      // Claude & ChatGPT ProseMirror
      'rich-textarea div[contenteditable="true"]',    // Google Gemini
      'div[contenteditable="true"][role="textbox"]',  // Genérico acessível
      'textarea'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.offsetParent !== null) return el;
    }
    return null;
  }

  function readChatInputText() {
    const el = findChatInputElement();
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      return el.value || '';
    }
    return (el.innerText || el.textContent || '').trim();
  }

  function writeChatInputText(text) {
    const el = findChatInputElement();
    if (!el) return false;

    el.focus();

    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      if (nativeSetter) nativeSetter.call(el, text);
      else el.value = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    // ContentEditable (ProseMirror no Claude/ChatGPT e Quill/RichTextarea no Gemini)
    try {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
      document.execCommand('insertText', false, text);
    } catch {
      el.textContent = text;
    }

    // Caso o ProseMirror ignore execCommand em algum navegador, garantimos parágrafos limpos
    if (!(el.innerText || '').trim()) {
      el.innerHTML = '';
      const lines = text.split('\n');
      for (const line of lines) {
        const p = document.createElement('p');
        p.textContent = line || '\u200B';
        el.appendChild(p);
      }
    }

    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
    return true;
  }

  function extractLastGeneratedCodeBlock() {
    const blocks = Array.from(document.querySelectorAll('pre code, code[class*="language-"], pre'));
    for (let i = blocks.length - 1; i >= 0; i--) {
      const txt = (blocks[i].innerText || blocks[i].textContent || '').trim();
      if (txt.length >= 80 && !txt.startsWith('# 🧠 PROTOCOLO GAMEFORGE CORTEX')) {
        return txt;
      }
    }
    return '';
  }

  function callCortexBackend(endpoint, method, payload) {
    return new Promise((resolve) => {
      if (!chrome?.runtime?.sendMessage) {
        resolve({ ok: false, error: 'Extensão recarregada' });
        return;
      }
      chrome.runtime.sendMessage(
        { type: 'CORTEX_API_CALL', endpoint, method, payload },
        (res) => {
          if (chrome.runtime.lastError || !res) {
            resolve({ ok: false, error: chrome.runtime.lastError?.message || 'Sem conexão com API' });
          } else {
            resolve(res);
          }
        }
      );
    });
  }

  function createUI() {
    const hostAI = detectCurrentHostAI();

    const fab = document.createElement('button');
    fab.id = 'gf-cortex-fab';
    fab.type = 'button';
    fab.innerHTML = `<span class="gf-dot"></span><span>🎮 Cortex Estúdio (${hostAI.label})</span>`;

    const drawer = document.createElement('div');
    drawer.id = 'gf-cortex-drawer';
    drawer.innerHTML = `
      <div class="gf-header">
        <div class="gf-title-wrap">
          <div class="gf-title">🧠 GameForge Cortex <span class="gf-badge" id="gf-conn-badge">Híbrido</span></div>
          <div class="gf-subtitle">Modo Diretor Sênior ativo para <strong>${hostAI.label}</strong></div>
        </div>
        <button class="gf-close-btn" id="gf-close-drawer" title="Fechar">✕</button>
      </div>
      <div class="gf-body">
        <div class="gf-field">
          <label class="gf-label">O que você quer criar ou evoluir no jogo?</label>
          <textarea class="gf-textarea" id="gf-idea-input" placeholder="Ex: Quero um jogo VR/3D de combate visceral com espadas e pistolas, ondas de inimigos que telegrafam golpes, hitstop e sangue direcional... (ou deixe vazio p/ puxar o que você já digitou no chat!)"></textarea>
        </div>

        <div class="gf-row">
          <div class="gf-field">
            <label class="gf-label">Engine / Plataforma</label>
            <select class="gf-select" id="gf-engine-select">
              <option value="auto">✨ Auto-Detectar</option>
              <option value="web_3d_vr">🥽 Web 3D / VR (Three.js / WebXR)</option>
              <option value="web_2d">🕹️ Web 2D (Canvas / Phaser)</option>
              <option value="unity">🎲 Unity (C#)</option>
              <option value="godot">🤖 Godot 4 (GDScript)</option>
              <option value="unreal">🔥 Unreal Engine 5</option>
              <option value="roblox">🧱 Roblox (Luau)</option>
            </select>
          </div>
          <div class="gf-field">
            <label class="gf-label">Modo de Decisão</label>
            <select class="gf-select" id="gf-mode-select">
              <option value="architect_and_build">🚀 Planejar + Codar Slice</option>
              <option value="plan_only">📐 Só Arquitetura & GDD</option>
              <option value="extend_feature">🧩 Adicionar Mecânica s/ Quebrar</option>
              <option value="refactor_fix">🔧 Corrigir Física / Refatorar</option>
            </select>
          </div>
        </div>

        <div class="gf-row">
          <div class="gf-field">
            <label class="gf-label">Vertical Slice (Etapa)</label>
            <select class="gf-select" id="gf-slice-select">
              <option value="slice_1_toy">Slice 1: Controles + Física + Juice</option>
              <option value="slice_2_combat_ai">Slice 2: IA Inimiga + Combate</option>
              <option value="slice_3_progression_polish">Slice 3: Ondas + Upgrades + HUD</option>
            </select>
          </div>
          <div class="gf-field">
            <label class="gf-label">Gênero / Playbook</label>
            <select class="gf-select" id="gf-genre-select">
              <option value="auto">✨ Auto-Detectar</option>
              <option value="action_combat_vr">⚔️ Combate Visceral / VR</option>
              <option value="fps_tps_shooter">🔫 FPS / TPS Shooter</option>
              <option value="platformer_metroidvania">🏃 Plataforma / Metroidvania</option>
              <option value="roguelike_survivor">🔥 Roguelike / Hordas</option>
              <option value="strategy_sim_puzzle">♟️ Estratégia / Deck / Tático</option>
            </select>
          </div>
        </div>

        <div class="gf-field">
          <label class="gf-label">🔒 Memória Anti-Amnésia (Módulos que a IA NÃO pode quebrar)</label>
          <input class="gf-input" id="gf-memory-input" placeholder="Ex: GameLoop.js, PlayerRig VR e WeaponSystem já estão prontos!" />
        </div>

        <button type="button" class="gf-btn-primary" id="gf-inject-btn">
          ⚡ Turbinar Pedido & Injetar no ${hostAI.label}
        </button>

        <div class="gf-row">
          <button type="button" class="gf-btn-secondary" id="gf-pull-chat-btn">📥 Ler texto do Chat</button>
          <button type="button" class="gf-btn-secondary" id="gf-audit-code-btn">🛡️ Auditar Último Código</button>
        </div>

        <div class="gf-status-box" id="gf-status-box"></div>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(drawer);

    const statusBox = drawer.querySelector('#gf-status-box');
    const connBadge = drawer.querySelector('#gf-conn-badge');
    const ideaInput = drawer.querySelector('#gf-idea-input');
    const engineSelect = drawer.querySelector('#gf-engine-select');
    const genreSelect = drawer.querySelector('#gf-genre-select');
    const modeSelect = drawer.querySelector('#gf-mode-select');
    const sliceSelect = drawer.querySelector('#gf-slice-select');
    const memoryInput = drawer.querySelector('#gf-memory-input');

    // Carregar preferências salvas
    if (chrome?.storage?.local) {
      chrome.storage.local.get(
        ['defaultEngine', 'defaultGenre', 'defaultMode', 'activeSlice', 'memoryNotes'],
        (cfg) => {
          if (cfg.defaultEngine) engineSelect.value = cfg.defaultEngine;
          if (cfg.defaultGenre) genreSelect.value = cfg.defaultGenre;
          if (cfg.defaultMode) modeSelect.value = cfg.defaultMode;
          if (cfg.activeSlice) sliceSelect.value = cfg.activeSlice;
          if (cfg.memoryNotes) memoryInput.value = cfg.memoryNotes;
        }
      );
    }

    function showStatus(html) {
      statusBox.innerHTML = html;
      statusBox.classList.add('gf-visible');
    }

    fab.addEventListener('click', () => {
      drawer.classList.toggle('gf-open');
      if (drawer.classList.contains('gf-open') && !ideaInput.value.trim()) {
        const draft = readChatInputText();
        if (draft && !draft.includes('PROTOCOLO GAMEFORGE CORTEX')) {
          ideaInput.value = draft;
        }
      }
    });

    drawer.querySelector('#gf-close-drawer').addEventListener('click', () => {
      drawer.classList.remove('gf-open');
    });

    drawer.querySelector('#gf-pull-chat-btn').addEventListener('click', () => {
      const draft = readChatInputText();
      if (!draft) {
        showStatus('⚠️ Nenhum rascunho encontrado na caixa de mensagem do chat.');
        return;
      }
      ideaInput.value = draft;
      showStatus('✅ Rascunho capturado da caixa do chat! Ajuste as opções e clique em <strong>Turbinar Pedido</strong>.');
    });

    drawer.querySelector('#gf-inject-btn').addEventListener('click', async () => {
      const rawIdea = ideaInput.value.trim() || readChatInputText();
      if (!rawIdea) {
        showStatus('⚠️ Digite sua ideia de jogo (ou escreva um rascunho na caixa do chat primeiro).');
        return;
      }

      const payload = {
        userRequest: rawIdea + (memoryInput.value.trim() ? `\n\n[RESTRIÇÃO DE MEMÓRIA]: Preserve intactos: ${memoryInput.value.trim()}` : ''),
        targetAI: hostAI.id,
        engineId: engineSelect.value,
        genreId: genreSelect.value,
        mode: modeSelect.value,
        activeSlice: sliceSelect.value
      };

      if (chrome?.storage?.local) {
        chrome.storage.local.set({
          defaultEngine: engineSelect.value,
          defaultGenre: genreSelect.value,
          defaultMode: modeSelect.value,
          activeSlice: sliceSelect.value,
          memoryNotes: memoryInput.value.trim()
        });
      }

      showStatus('⏳ Compilando arquitetura sênior, regras da engine e checklist de Game Feel...');

      let finalPrompt = '';
      const apiRes = await callCortexBackend('/api/compile-prompt', 'POST', payload);

      if (apiRes.ok && apiRes.data?.compiledPrompt) {
        finalPrompt = apiRes.data.compiledPrompt;
        connBadge.textContent = 'API Online';
      } else {
        finalPrompt = window.GameForgeLocalFallback.compileOffline({
          ...payload,
          memoryNotes: memoryInput.value.trim()
        });
        connBadge.textContent = 'Core Local';
      }

      const injected = writeChatInputText(finalPrompt);
      if (injected) {
        showStatus(`✅ <strong>Diretiva Cortex injetada no ${hostAI.label}!</strong> Basta apertar Enter/Enviar no chat para a IA pensar como um Estúdio Sênior.`);
      } else {
        await navigator.clipboard.writeText(finalPrompt);
        showStatus(`📋 Não encontrei o campo de texto ativo da página, mas <strong>copiei o Prompt Completo</strong> para sua área de transferência! Dê Ctrl+V no chat.`);
      }
    });

    drawer.querySelector('#gf-audit-code-btn').addEventListener('click', async () => {
      const code = extractLastGeneratedCodeBlock();
      if (!code) {
        showStatus('⚠️ Nenhum bloco de código encontrado nas respostas atuais da conversa para auditar.');
        return;
      }

      showStatus('🔍 Auditando o último código gerado em busca de bugs físicos, falta de DeltaTime, GC spikes e falta de Game Feel...');
      const apiRes = await callCortexBackend('/api/audit-code', 'POST', {
        code,
        engineId: engineSelect.value
      });

      const report = (apiRes.ok && apiRes.data)
        ? apiRes.data
        : window.GameForgeLocalFallback.auditOffline(code);

      if (!report.issues || report.issues.length === 0) {
        showStatus(`🏆 <strong>Nota ${report.score}/100 (${report.grade})</strong> — Nenhum anti-padrão crítico detectado! Você já pode avançar para o próximo Vertical Slice.`);
      } else {
        const listHtml = report.issues
          .map((i) => `• <strong>[${i.severity.toUpperCase()}]</strong> ${i.name}`)
          .join('<br/>');
        showStatus(`
          <div>⚠️ <strong>Nota ${report.score}/100 (${report.grade})</strong> — Detectei ${report.issues.length} ponto(s) para corrigir:</div>
          <div style="margin:6px 0;color:#fda4af;">${listHtml}</div>
          <button type="button" class="gf-btn-secondary" id="gf-inject-repair-btn" style="width:100%;margin-top:4px;">🔧 Injetar Pedido de Correção no Chat</button>
        `);
        const repairBtn = statusBox.querySelector('#gf-inject-repair-btn');
        if (repairBtn) {
          repairBtn.addEventListener('click', () => {
            writeChatInputText(report.repairPrompt);
            showStatus('✅ Pedido cirúrgico de correção inserido no chat! Envie para a IA consertar.');
          });
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createUI);
  } else {
    createUI();
  }
})();
