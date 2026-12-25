// Renders an animation page to video.  Usage: node render.mjs bouquet.html
// The video is saved next to it (bouquet.mp4). With no name it renders flower.html.
// Needs ffmpeg on PATH and Google Chrome (or set CHROME to a browser path).
// The video is split into segments that render side by side, then joined.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FPS = 60, dir = dirname(fileURLToPath(import.meta.url));
const page = process.argv[2] || 'flower.html', video = page.replace(/\.html$/, '') + '.mp4';
const html = readFileSync(join(dir, page));
const total = FPS * Number(/DURATION = ([\d.]+)/.exec(html)[1]);
const chromePath = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SEGMENTS = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 3)));
const tmp = mkdtempSync(join(tmpdir(), 'flower-'));

const ffmpeg = (args, stdin) => {
  const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: [stdin, 'inherit', 'inherit'] });
  p.done = new Promise((ok, bad) => { p.on('error', bad); p.on('close', code => code ? bad(new Error(`ffmpeg exited with ${code}`)) : ok()); });
  return p;
};

async function segment(i) {
  const from = Math.round(total * i / SEGMENTS), to = Math.round(total * (i + 1) / SEGMENTS);
  const ff = ffmpeg(['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-maxrate', '20M', '-bufsize', '40M', '-preset', 'medium',
    '-threads', '3', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    join(tmp, `${i}.mp4`)], 'pipe');
  let frames = 0;
  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET') { res.setHeader('content-type', 'text/html'); return res.end(html); }
    if (req.url === '/frame') {
      const parts = []; for await (const p of req) parts.push(p);
      frames++;
      if (!ff.stdin.write(Buffer.concat(parts))) await new Promise(r => ff.stdin.once('drain', r));
      return res.end();
    }
    res.end(); ff.stdin.end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const chrome = spawn(chromePath, ['--headless=new', '--no-first-run', `--user-data-dir=${join(tmp, 'chrome' + i)}`,
    `http://127.0.0.1:${server.address().port}/?capture&fps=${FPS}&from=${from}&to=${to}`], { stdio: 'ignore' });
  try { await ff.done; } finally {
    const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await gone;
    server.closeAllConnections(); server.close();
  }
  if (frames !== to - from) throw new Error(`segment ${i}: got ${frames} of ${to - from} frames`);
  console.log(`segment ${i + 1}/${SEGMENTS} done`);
}

try {
  await Promise.all(Array.from({ length: SEGMENTS }, (_, i) => segment(i)));
  writeFileSync(join(tmp, 'list.txt'), Array.from({ length: SEGMENTS }, (_, i) => `file '${i}.mp4'`).join('\n'));
  await ffmpeg(['-f', 'concat', '-i', join(tmp, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', join(dir, video)], 'ignore').done;
  console.log(`Done: ${video}, ${total} frames`);
} finally {
  try { rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {}
}
