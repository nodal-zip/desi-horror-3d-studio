#!/usr/bin/env node
/**
 * Deterministic Headless GPU Renderer + 9-Shot Storyboard Contact Sheet Builder.
 *
 * Usage:
 *   node scripts/render_video.mjs --mode=contact               (15-sec 3x3 visual QA sheet)
 *   node scripts/render_video.mjs --mode=full --width=1280 --height=720 --fps=30
 *   node scripts/render_video.mjs --mode=full --width=1920 --height=1080 --fps=30
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import puppeteer from 'puppeteer';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  })
);

const MODE = args.mode || 'contact';
const WIDTH = parseInt(args.width || (MODE === 'contact' ? '1280' : '1280'), 10);
const HEIGHT = parseInt(args.height || (MODE === 'contact' ? '720' : '720'), 10);
const FPS = parseInt(args.fps || '30', 10);
const PORT = 4173;

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'output');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Minimal static server for dist/ + public/episode_sync.json
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      let filePath = path.join(DIST_DIR, rel);
      // Always prefer freshly generated public/episode_sync.json
      if (rel === 'episode_sync.json') {
        const pubSync = path.join(ROOT, 'public', 'episode_sync.json');
        if (fs.existsSync(pubSync)) filePath = pubSync;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

function runCmd(cmd, cmdArgs) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, cmdArgs, { stdio: 'inherit' });
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
}

async function launchBrowser() {
  const gpuArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    `--window-size=${WIDTH},${HEIGHT}`,
  ];
  return puppeteer.launch({
    headless: 'new',
    args: gpuArgs,
    defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
  });
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.log('[Render] Building Vite bundle...');
    await runCmd('npm', ['run', 'build']);
  }

  const server = await startStaticServer();
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('[Browser Error]', msg.text());
    });
    page.on('pageerror', (err) => console.error('[Page Exception]', err));

    await page.goto(`http://127.0.0.1:${PORT}/?render=1`, { waitUntil: 'networkidle2', timeout: 60000 });
    await page.waitForFunction(() => window.__STUDIO_READY__ === true, { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);

    const meta = await page.evaluate(() => window.getTimelineMeta());
    console.log(`[Render] Studio Ready | Duration: ${meta.duration.toFixed(2)}s | Beats: ${meta.beats.length}`);

    if (MODE === 'contact') {
      // Capture 9 signature frames across the episode into a 3x3 visual QA contact sheet
      const sampleIndices = [0, 1, 3, 5, 6, 7, 9, 10, 11];
      const tempDir = path.join(OUT_DIR, 'contact_frames');
      fs.mkdirSync(tempDir, { recursive: true });

      for (let i = 0; i < 9; i++) {
        const beat = meta.beats[Math.min(sampleIndices[i], meta.beats.length - 1)];
        const sampleT = beat.start + (beat.end - beat.start) * 0.55;
        await page.evaluate((t) => window.renderFrame(t), sampleT);
        const framePath = path.join(tempDir, `shot_${String(i + 1).padStart(2, '0')}.png`);
        await page.screenshot({ path: framePath, type: 'png' });
        console.log(`[Contact] Captured ${i + 1}/9 @ ${sampleT.toFixed(1)}s — ${beat.label}`);
      }

      const contactOut = path.join(OUT_DIR, 'contact_sheet.jpg');
      await runCmd('ffmpeg', [
        '-y',
        '-i', path.join(tempDir, 'shot_%02d.png'),
        '-vf', 'scale=640:360,tile=3x3:margin=6:padding=6:color=0x091315',
        '-q:v', '2',
        contactOut,
      ]);
      console.log(`\n✅ 9-Shot Visual QA Contact Sheet ready: ${contactOut}`);
    } else {
      // Full deterministic frame-by-frame render piped straight into FFmpeg H.264
      const totalFrames = Math.ceil(meta.duration * FPS);
      const videoOnlyPath = path.join(OUT_DIR, 'video_silent.mp4');
      const finalPath = path.join(OUT_DIR, 'Episode1_Kali_Ghati_Haveli_FINAL.mp4');
      const masterAudio = path.join(OUT_DIR, 'master_audio.m4a');

      console.log(`[Render] Exporting ${totalFrames} frames (${WIDTH}x${HEIGHT} @ ${FPS}fps)...`);
      const ff = spawn('ffmpeg', [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(FPS),
        '-i', '-',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '18',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        videoOnlyPath,
      ], { stdio: ['pipe', 'inherit', 'inherit'] });

      const t0 = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const sec = f / FPS;
        await page.evaluate((t) => window.renderFrame(t), sec);
        const jpgBuf = await page.screenshot({ type: 'jpeg', quality: 94 });
        if (!ff.stdin.write(jpgBuf)) {
          await new Promise((r) => ff.stdin.once('drain', r));
        }
        if (f > 0 && f % 150 === 0) {
          const pct = ((f / totalFrames) * 100).toFixed(1);
          const elapsed = (Date.now() - t0) / 1000;
          const fpsRate = (f / elapsed).toFixed(1);
          const eta = ((totalFrames - f) / Math.max(0.1, f / elapsed)).toFixed(0);
          console.log(`[Render] ${f}/${totalFrames} (${pct}%) | ${fpsRate} fps | ETA ${eta}s`);
        }
      }
      ff.stdin.end();
      await new Promise((resolve, reject) => {
        ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`))));
      });

      if (fs.existsSync(masterAudio)) {
        console.log('[Render] Muxing video with YouTube-mastered 4-layer audio...');
        await runCmd('ffmpeg', [
          '-y',
          '-i', videoOnlyPath,
          '-i', masterAudio,
          '-c:v', 'copy',
          '-c:a', 'copy',
          '-shortest',
          '-movflags', '+faststart',
          finalPath,
        ]);
        console.log(`\n🎬 FINAL YOUTUBE VIDEO READY: ${finalPath}`);
      } else {
        fs.copyFileSync(videoOnlyPath, finalPath);
        console.log(`\n🎬 Video rendered (no master_audio.m4a found yet): ${finalPath}`);
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
