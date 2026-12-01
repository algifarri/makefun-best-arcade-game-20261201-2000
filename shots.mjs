// Screenshot runner for VOIDBLOOM: serves game/ on a local port, then takes
// each shot in shots.json with the Playwright headless shell's Chromium (no
// system Chrome here) and writes PNGs into screenshots/ (converted to JPEG
// afterwards — see shots-to-jpg.py in the notes, or convert with PIL).
// Usage: node shots.mjs [--port 8093]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv.find((a, i) => process.argv[i - 1] === '--port') ?? 8093);
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const shell =
  process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

const server = spawn(process.execPath, [join(here, 'serve.ts'), '--port', String(port)], { stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 2500));

function shotFile(shot) {
  return new Promise((resolve, reject) => {
    const url = `http://127.0.0.1:${port}/${shot.query}`;
    const out = join(here, 'screenshots', shot.name.replace(/\.jpg$/, '.png'));
    const args = [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--window-size=1280,720',
      '--hide-scrollbars',
      '--virtual-time-budget=8000',
      `--screenshot=${out}`,
      url,
    ];
    const p = spawn(shell, args, { stdio: 'pipe' });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`shot ${shot.name} exit ${code}: ${err.slice(0, 500)}`))));
  });
}

try {
  for (const shot of shots) {
    const out = await shotFile(shot);
    console.log('took', out);
  }
} finally {
  server.kill();
}
console.log('done');
