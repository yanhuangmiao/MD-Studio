import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'node:path';
import fs from 'node:fs';
import noticesJson from './src/assets/third-party-notices.json';

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

function randomTag(): string {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function makeAuthorMarks(): { js: string[]; html: string[] } {
  const a = 'yanhuangmiao';
  const t = randomTag();
  return {
    js: [
      `/*! @preserve Author: ${a} | MD Studio | ref:${t}-${randomTag()} */`,
      `/*! Author=${a}; Project=MD-Studio; Mark=${t}${randomTag()} */`,
      `/*! Made by ${a} | build-mark ${randomTag()} | GPL-3.0-only */`,
      `/*! @license MD Studio authored by ${a} (${randomTag()}) */`,
      `/* @author ${a} | sig:${t}-${randomTag()} */`,
    ],
    html: [
      `<!-- @author ${a} · mdstudio:${randomTag()} -->`,
      `<!-- MD Studio build signature: author=${a} ref=${t}${randomTag()} -->`,
      `<!-- Created by ${a} [${randomTag()}] -->`,
    ],
  };
}

function injectAuthorMarksIntoHtml(html: string): string {
  const marks = makeAuthorMarks();
  let out = html;
  const scriptCloseIndexes: number[] = [];
  const scriptCloseRe = /<\/script>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = scriptCloseRe.exec(out)) !== null) scriptCloseIndexes.push(sm.index);
  if (scriptCloseIndexes.length > 0) {
    for (let i = 0; i < 2; i++) {
      const pos = pick(scriptCloseIndexes);
      out = out.slice(0, pos) + '\n' + pick(marks.js) + '\n' + out.slice(pos);
    }
  }
  const extraMeta = `<meta name="author" content="yanhuangmiao" data-build-ref="${randomTag()}">`;
  const headTags = [pick(marks.html), extraMeta].sort(() => Math.random() - 0.5);
  const headClose = out.lastIndexOf('</head>');
  if (headClose >= 0) {
    out = out.slice(0, headClose) + headTags.join('\n') + '\n' + out.slice(headClose);
  } else {
    out = headTags.join('\n') + '\n' + out;
  }
  const bodyTags = [pick(marks.html), pick(marks.html)];
  const bodyClose = out.lastIndexOf('</body>');
  if (bodyClose >= 0) {
    out = out.slice(0, bodyClose) + bodyTags.join('\n') + '\n' + out.slice(bodyClose);
  } else {
    out += '\n' + bodyTags.join('\n');
  }
  return out;
}

function authorWatermarkPlugin(): Plugin {
  return {
    name: 'mdstudio-author-watermark',
    enforce: 'post',
    closeBundle() {
      const mode = process.env.VITE_OFFLINE === '1' ? 'offline' : '';
      const outDirs = [
        path.resolve(__dirname, 'dist'),
        path.resolve(__dirname, 'dist-offline'),
        path.resolve(__dirname, 'dist-android'),
      ].filter((dir) => {
        if (!fs.existsSync(dir)) return false;
        if (mode === 'offline' && dir.endsWith('dist-offline')) return true;
        if (mode !== 'offline' && !dir.endsWith('dist-offline')) return true;
        return false;
      });
      for (const dir of outDirs) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory() && entry.name === 'assets') {
            for (const sub of fs.readdirSync(full)) {
              const subPath = path.join(full, sub);
              if (sub.endsWith('.js')) {
                fs.appendFileSync(subPath, '\n' + makeAuthorMarks().js[Math.floor(Math.random() * 4)] + '\n', 'utf8');
              }
            }
          }
          if (entry.isFile() && entry.name.endsWith('.html')) {
            fs.writeFileSync(full, injectAuthorMarksIntoHtml(fs.readFileSync(full, 'utf8')), 'utf8');
          }
        }
      }
    },
  };
}

function offlineSingleFilePlugin(): Plugin {
  return {
    name: 'mdstudio-offline-singlefile-guard',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'chunk') {
          // Escape any literal closing script tags inside JS strings so inline module scripts never close early.
          item.code = item.code.replace(/<\/script/gi, '<\\/script');
        }
      }
    },
    closeBundle() {
      const outDir = path.resolve(__dirname, 'dist-offline');
      const htmlPath = path.join(outDir, 'index.html');
      if (fs.existsSync(htmlPath)) {
        let html: string = fs.readFileSync(htmlPath, 'utf8');
        html = html.replace(/<script([^>]*?)src=["'][^"']+["'][^>]*>/gi, (m: string) => {
          throw new Error('离线单文件构建失败：发现外部 script src -> ' + m);
        });
        const headEnd = html.indexOf('<body');
        const realHead = headEnd >= 0 ? html.slice(0, headEnd) : html;
        if (/<link[^>]+rel=["']stylesheet["'][^>]+href=/i.test(realHead)) {
          throw new Error('离线单文件构建失败：发现外部 stylesheet link');
        }
        const version = process.env.MDSTUDIO_VERSION || 'v0.3.3';
        const noticeTag = `<script type="application/json" id="mdstudio-third-party-notices">${JSON.stringify(noticesJson).replace(/<\/script/gi, '<\\/script').replace(/</g, '\\u003c')}</script>`;
        const licenseMeta = '<meta name="license" content="GPL-3.0-only">';
        const authorMeta = '<meta name="author" content="yanhuangmiao">';
        if (!html.includes('name="author"')) {
          html = html.replace(/<head>/i, `<head>\n    ${authorMeta}`);
        }
        const lastHeadClose = html.lastIndexOf('</head>');
        if (lastHeadClose >= 0 && !html.slice(lastHeadClose - 150000, lastHeadClose).includes('id="mdstudio-third-party-notices"')) {
          html = html.slice(0, lastHeadClose) + `${licenseMeta}\n${noticeTag}\n<!-- MD Studio ${version} Beta is licensed under GPL-3.0-only. Third-party notices above. -->\n` + html.slice(lastHeadClose);
        }
        const target = path.join(outDir, `MD-Studio-${version}-Offline.html`);
        const tempTarget = path.join(outDir, '.offline-build-' + process.pid + '.tmp');
        fs.writeFileSync(tempTarget, html, 'utf8');
        fs.renameSync(tempTarget, target);
        if (!fs.existsSync(target)) throw new Error('离线单文件 HTML 写入失败');
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const isAndroid = mode === 'android';
  const isOffline = !isAndroid && (mode === 'offline' || process.env.VITE_OFFLINE === '1');
  if (isOffline) {
    process.env.VITE_OFFLINE = '1';
  }
  return {
    base: isAndroid ? './' : '/',
    plugins: isOffline
      ? [react(), viteSingleFile({ removeViteModuleLoader: true }), offlineSingleFilePlugin(), authorWatermarkPlugin()]
      : [react(), authorWatermarkPlugin()],
    define: isOffline
      ? { 'import.meta.env.VITE_OFFLINE': JSON.stringify('1') }
      : isAndroid
        ? { 'import.meta.env.VITE_OFFLINE': JSON.stringify('0'), 'import.meta.env.VITE_ANDROID': JSON.stringify('1') }
        : undefined,
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8765',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: isOffline ? 'dist-offline' : isAndroid ? 'dist-android' : 'dist',
      chunkSizeWarningLimit: 12000,
      assetsInlineLimit: isOffline ? 100000000 : 4096,
      cssCodeSplit: !isOffline,
      rollupOptions: isOffline ? {
        output: {
          inlineDynamicImports: true,
          manualChunks: undefined,
        },
      } : undefined,
    },
  };
});
