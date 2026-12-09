/**
 * GameForge Cortex — Servidor Unificado (Web Studio + REST API + MCP HTTP + OpenAPI + ZIP Extension)
 * Zero dependências externas pesadas: roda instantaneamente com `node server.js` e também na Vercel!
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const {
  ENGINES,
  GENRE_PLAYBOOKS,
  buildArchitectureBlueprint,
  compilePromptForModel,
  reviewGeneratedGameCode,
  listProjects,
  getProjectById,
  createProject,
  updateProjectMemory
} = require('./src/core/cortex-engine');

const { handleMcpJsonRpc, MCP_TOOLS } = require('./src/mcp/mcp-server');
const { buildOpenApiSpec } = require('./src/core/openapi-spec');
const { createZipBufferFromDirectory } = require('./src/core/zip-builder');
const { validateClaudePlugin, buildClaudePluginZip } = require('./src/core/claude-plugin');

const PUBLIC_DIR = path.join(__dirname, 'public');
const EXTENSION_DIR = path.join(__dirname, 'extension');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function setCorsAndPreviewHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Session-Id');
  // Permite embedding em iframes do Live Preview sem bloqueio X-Frame-Options
}

function sendJson(res, statusCode, data) {
  setCorsAndPreviewHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    // Caso Vercel já tenha feito parse em req.body
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload muito grande'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('JSON inválido: ' + e.message));
      }
    });
    req.on('error', reject);
  });
}

function getBaseUrlFromReq(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

async function requestHandler(req, res) {
  setCorsAndPreviewHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const pathname = parsedUrl.pathname;

  try {
    // 1. Health & Info
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        service: 'gameforge-cortex',
        version: '1.0.0',
        supportedAIs: ['chatgpt', 'gemini', 'claude'],
        mcpToolsCount: MCP_TOOLS.length,
        enginesCount: Object.keys(ENGINES).length,
        claudePlugin: validateClaudePlugin().valid ? 'ready' : 'invalid'
      });
    }

    // 2. Catálogo de Engines e Playbooks
    if (pathname === '/api/catalog' && req.method === 'GET') {
      return sendJson(res, 200, {
        engines: ENGINES,
        genres: GENRE_PLAYBOOKS
      });
    }

    // 3. OpenAPI 3.1 dinâmico para ChatGPT Custom GPT Actions & Gemini Extensions
    if (pathname === '/openapi.json' && req.method === 'GET') {
      const baseUrl = getBaseUrlFromReq(req);
      return sendJson(res, 200, buildOpenApiSpec(baseUrl));
    }

    // 3.1 Auto-diagnóstico de runtime (arquivos empacotados na função serverless)
    if (pathname === '/api/self-check' && req.method === 'GET') {
      const safeList = (dir) => {
        try {
          return { exists: true, entries: fs.readdirSync(dir) };
        } catch (e) {
          return { exists: false, error: e.message };
        }
      };
      return sendJson(res, 200, {
        ok: true,
        dirname: __dirname,
        cwd: process.cwd(),
        node: process.version,
        public: safeList(PUBLIC_DIR),
        extension: safeList(EXTENSION_DIR)
      });
    }

    // 4. Download direto do pacote ZIP da Extensão Chrome/Edge
    if (pathname === '/api/extension.zip' && req.method === 'GET') {
      let zipBuf;
      try {
        zipBuf = createZipBufferFromDirectory(EXTENSION_DIR, { ensureExtensionIcons: true });
      } catch (zipError) {
        return sendJson(res, 200, {
          ok: false,
          error: zipError.message,
          stack: String(zipError.stack || '').split('\n').slice(0, 8),
          extensionDir: EXTENSION_DIR,
          extensionDirExists: fs.existsSync(EXTENSION_DIR),
          dirname: __dirname,
          cwd: process.cwd()
        });
      }
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="gameforge-cortex-extension.zip"',
        'Content-Length': zipBuf.length
      });
      res.end(zipBuf);
      return;
    }

    // 4.1 Sonda de diagnóstico: testa o download do ZIP de dentro do próprio runtime
    if (pathname === '/api/zip-probe' && req.method === 'GET') {
      const baseUrl = getBaseUrlFromReq(req);
      let probe;
      try {
        const resp = await fetch(`${baseUrl}/api/extension.zip`);
        const buf = Buffer.from(await resp.arrayBuffer());
        probe = {
          status: resp.status,
          contentType: resp.headers.get('content-type'),
          bytes: buf.length,
          zipSignature: buf.slice(0, 2).toString('utf8') === 'PK'
        };
      } catch (probeError) {
        probe = { status: 0, error: probeError.message };
      }
      let local;
      try {
        const localZip = createZipBufferFromDirectory(EXTENSION_DIR, { ensureExtensionIcons: true });
        local = { ok: true, bytes: localZip.length };
      } catch (localError) {
        local = { ok: false, error: localError.message, stack: String(localError.stack || '').split('\n').slice(0, 6) };
      }
      return sendJson(res, 200, { baseUrl, probe, local });
    }

    // 4.1-b Plugin oficial do Claude: download direto do .zip
    if ((pathname === '/api/claude-plugin.zip' || pathname === '/api/claude-plugin') && req.method === 'GET') {
      let pluginZip;
      try {
        pluginZip = buildClaudePluginZip();
      } catch (zipError) {
        return sendJson(res, 200, { ok: false, error: zipError.message });
      }
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="gameforge-cortex-claude-plugin.zip"',
        'Content-Length': pluginZip.length
      });
      res.end(pluginZip);
      return;
    }

    // 4.1-c Plugin oficial do Claude: manifesto/validação em JSON
    if (pathname === '/api/claude-plugin-info' && req.method === 'GET') {
      const report = validateClaudePlugin();
      return sendJson(res, 200, {
        ok: report.valid,
        name: report.manifest ? report.manifest.name : null,
        version: report.manifest ? report.manifest.version : null,
        skills: report.skills,
        commands: report.commands,
        stats: report.stats,
        mcpUrl: report.mcpUrl,
        errors: report.errors,
        warnings: report.warnings,
        downloadUrl: `${getBaseUrlFromReq(req)}/api/claude-plugin.zip`
      });
    }

    // 4.2 Auto-teste ponta a ponta (GET): valida POSTs, memória e MCP de dentro do runtime
    if (pathname === '/api/self-test' && req.method === 'GET') {
      const baseUrl = getBaseUrlFromReq(req);
      const post = async (route, body) => {
        try {
          const resp = await fetch(`${baseUrl}${route}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          const text = await resp.text();
          let json = null;
          try { json = JSON.parse(text); } catch { /* resposta não-JSON */ }
          return { status: resp.status, bytes: text.length, ok: resp.ok, keys: json ? Object.keys(json).slice(0, 8) : [] };
        } catch (e) {
          return { status: 0, ok: false, error: e.message };
        }
      };

      const results = {
        architect: await post('/api/architect', { concept: 'Arena VR de combate com espadas e ondas de inimigos' }),
        compilePrompt: await post('/api/compile-prompt', { userRequest: 'Crie o Slice 1 jogável', targetAI: 'claude' }),
        auditCode: await post('/api/audit-code', { code: 'function animate(){ obj.position.x += 5; } // TODO: resto do codigo' }),
        createProject: await post('/api/projects', { name: 'Self Test', concept: 'Teste automático de memória' }),
        mcpInitialize: await post('/mcp', { jsonrpc: '2.0', id: 1, method: 'initialize' }),
        mcpToolsList: await post('/mcp', { jsonrpc: '2.0', id: 2, method: 'tools/list' }),
        claudePlugin: (() => {
          const js = validateClaudePlugin();
          return {
            ok: js.valid,
            status: js.valid ? 200 : 500,
            skills: js.skills.map((a) => a.name),
            commands: js.commands,
            scripts: js.stats.scripts,
            references: js.stats.references,
            errors: js.errors
          };
        })(),
        claudePluginZip: await (async () => {
          try {
            const r = await fetch(`${baseUrl}/api/claude-plugin.zip`);
            const b = Buffer.from(await r.arrayBuffer());
            return { status: r.status, ok: r.ok && b.length > 5000 && b.slice(0, 2).toString('utf8') === 'PK', bytes: b.length };
          } catch (e) {
            return { status: 0, ok: false, error: e.message };
          }
        })(),
        mcpToolCall: await post('/mcp', {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: { name: 'architect_game_blueprint', arguments: { concept: 'Plataforma 2D com dash' } }
        })
      };

      const allOk = Object.values(results).every((r) => r.ok);
      return sendJson(res, 200, { ok: allOk, baseUrl, runtime: { node: process.version, dirname: __dirname }, results });
    }

    // 5. Endpoint Arquiteto de Jogo
    if (pathname === '/api/architect' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const blueprint = buildArchitectureBlueprint(body);
      return sendJson(res, 200, blueprint);
    }

    // 6. Endpoint Compilador de Diretiva Sênior (usado pela Extensão e pelo Web Studio)
    if (pathname === '/api/compile-prompt' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const compiled = compilePromptForModel(body);
      return sendJson(res, 200, compiled);
    }

    // 7. Endpoint Auditor de Código & Game Feel
    if (pathname === '/api/audit-code' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const audit = reviewGeneratedGameCode(body);
      return sendJson(res, 200, audit);
    }

    // 8. Endpoints de Memória Anti-Amnésia (Projetos)
    if (pathname === '/api/projects' && req.method === 'GET') {
      return sendJson(res, 200, listProjects());
    }

    if (pathname === '/api/projects' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const created = createProject(body);
      return sendJson(res, 201, created);
    }

    const memoryMatch = pathname.match(/^\/api\/projects\/([^/]+)\/memory$/);
    if (memoryMatch && req.method === 'POST') {
      const projectId = decodeURIComponent(memoryMatch[1]);
      const body = await readJsonBody(req);
      const updated = updateProjectMemory(projectId, body);
      if (!updated) {
        return sendJson(res, 404, { error: 'Projeto não encontrado' });
      }
      return sendJson(res, 200, updated);
    }

    const singleProjMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
    if (singleProjMatch && req.method === 'GET') {
      const project = getProjectById(decodeURIComponent(singleProjMatch[1]));
      if (!project) return sendJson(res, 404, { error: 'Projeto não encontrado' });
      return sendJson(res, 200, project);
    }

    // 9. Endpoint MCP sobre HTTP (JSON-RPC 2.0 Streamable HTTP)
    if (pathname === '/mcp') {
      if (req.method === 'GET') {
        return sendJson(res, 200, {
          protocol: 'MCP JSON-RPC 2.0 over HTTP',
          server: 'gameforge-cortex-mcp',
          tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description }))
        });
      }
      if (req.method === 'POST') {
        const rpcReq = await readJsonBody(req);
        const rpcRes = await handleMcpJsonRpc(rpcReq);
        if (!rpcRes) {
          res.writeHead(202);
          res.end();
          return;
        }
        return sendJson(res, 200, rpcRes);
      }
    }

    // 10. Arquivos Estáticos do Estúdio Web (`public/`)
    const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidatePath = path.normalize(path.join(PUBLIC_DIR, safeRel));

    if (candidatePath.startsWith(PUBLIC_DIR) && fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
      const ext = path.extname(candidatePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const content = fs.readFileSync(candidatePath);
      res.writeHead(200, { 'Content-Type': mime });
      res.end(content);
      return;
    }

    return sendJson(res, 404, { error: `Rota não encontrada: ${pathname}` });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Erro interno no servidor Cortex' });
  }
}

// Se executado diretamente (`node server.js`), sobe na porta 0.0.0.0:3000 (ou PORT)
if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = process.env.HOST || '0.0.0.0';
  const server = http.createServer(requestHandler);
  server.listen(PORT, HOST, () => {
    console.log(`🧠 GameForge Cortex rodando em http://${HOST}:${PORT}`);
  });
}

module.exports = requestHandler;
