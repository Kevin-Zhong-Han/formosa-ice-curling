// Headless Chrome CDP screenshot capture tool for Formosa Ice (1280x800 JPEG <= 256 KiB).

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const { spawn } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const gameDir = path.join(rootDir, 'game');
const shotsDir = path.join(rootDir, 'screenshots');

const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover' },
  { name: '2-aim.jpg', query: '?shot=aim' },
  { name: '3-takeout.jpg', query: '?shot=takeout' },
  { name: '4-final.jpg', query: '?shot=final' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/') pathname = '/index.html';
      const file = path.join(gameDir, pathname.replace(/^\/+/, ''));
      if (!file.startsWith(gameDir) || !fs.existsSync(file)) {
        res.writeHead(404).end('not found');
        return;
      }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function launchBrowser(bin, userDataDir) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      bin,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        '--window-size=1280,800',
        'about:blank',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let stderr = '';
    const onData = (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) {
        proc.stderr.off('data', onData);
        resolve({ proc, debugPort: Number(m[1]) });
      }
    };
    proc.stderr.on('data', onData);
    proc.on('error', reject);
    setTimeout(() => reject(new Error('Timed out waiting for DevTools port')), 10000);
  });
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve(JSON.parse(body)));
    }).on('error', reject);
  });
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 1;
    const pending = new Map();
    ws.addEventListener('open', () => {
      resolve({
        call(method, params) {
          const id = seq++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params: params || {} }));
          });
        },
        close() {
          ws.close();
        },
      });
    });
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.rej(new Error(msg.error.message));
        else p.res(msg.result);
      }
    });
    ws.addEventListener('error', reject);
  });
}

async function main() {
  const browserBin = findBrowser();
  if (!browserBin) {
    console.error('No local Chrome/Edge found. Open game/index.html?shot=cover|aim|takeout|final at 1280x800 and save to screenshots/.');
    process.exit(1);
  }

  fs.mkdirSync(shotsDir, { recursive: true });
  for (const old of ['1-start.jpg', '2-play.jpg', '3-end.jpg']) {
    const p = path.join(shotsDir, old);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'formosa-cap-'));
  const { server, port } = await startStaticServer();
  const { proc, debugPort } = await launchBrowser(browserBin, userDataDir);

  try {
    const targets = await fetchJson(`http://127.0.0.1:${debugPort}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = await createCdpClient(pageTarget.webSocketDebuggerUrl);

    await cdp.call('Page.enable');
    await cdp.call('Runtime.enable');
    await cdp.call('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const shot of SHOTS) {
      const targetUrl = `http://127.0.0.1:${port}/index.html${shot.query}`;
      await cdp.call('Page.navigate', { url: targetUrl });

      for (let t = 0; t < 40; t++) {
        const res = await cdp.call('Runtime.evaluate', {
          expression: 'Boolean(window.__SHOT_READY__)',
          returnByValue: true,
        });
        if (res.result && res.result.value === true) break;
        await new Promise((r) => setTimeout(r, 50));
      }
      await new Promise((r) => setTimeout(r, 120));

      let buf = null;
      let usedQ = 85;
      for (const q of [85, 78, 72, 65]) {
        const cap = await cdp.call('Page.captureScreenshot', { format: 'jpeg', quality: q });
        const candidate = Buffer.from(cap.data, 'base64');
        usedQ = q;
        buf = candidate;
        if (candidate.length <= 262144) break;
      }

      if (buf.length > 262144) {
        throw new Error(`${shot.name} exceeded 262144 bytes (${buf.length})`);
      }
      const outPath = path.join(shotsDir, shot.name);
      fs.writeFileSync(outPath, buf);
      console.log(`Captured ${shot.name}: ${buf.length} bytes (quality=${usedQ})`);
    }

    cdp.close();
  } finally {
    proc.kill();
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Chrome may hold a brief lock on Windows; ignore cleanup error.
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
