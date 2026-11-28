// Build: inlines CSS/JS into a single page and copies data.
//   dist/index.html     full document for the self-hosted server (local Leaflet, service worker)
//   dist/artifact.html  page body for claude.ai Artifacts (Leaflet from cdnjs, no service worker)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = p => fs.readFileSync(path.join(root, p), 'utf8');
const out = path.join(root, 'dist'); fs.mkdirSync(path.join(out, 'data'), { recursive: true }); fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'public', 'data'))) fs.copyFileSync(path.join(root, 'public', 'data', f), path.join(out, 'data', f));
fs.copyFileSync(path.join(root, 'src', 'vendor', 'leaflet.js'), path.join(out, 'vendor', 'leaflet.js'));

const leafletCss = src('src/vendor/leaflet.css').split('\n').filter(l => !/url\(/.test(l)).join('\n');
const css = leafletCss + '\n' + src('src/styles.css');
const js = ['src/js/routing.js', 'src/js/core.js', 'src/js/store.js', 'src/js/map.js', 'src/js/views.js', 'src/js/app.js'].map(src).join('\n;\n').replace(/<\/script/gi, '<\\/script');
const fonts = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=National+Park:wght@400;600;700&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap">';
const head = `<title>Christmas Road Trip 2026</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="description" content="Shared, dog-friendly, EV-aware planner for a 16-day Dallas ↔ Southern California road trip.">\n${fonts}\n<style>\n${css}\n</style>`;
const body = `<div id="app"></div>\n<noscript>This planner needs JavaScript.</noscript>`;

const artifact = `${head}\n${body}\n<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>\n<script>\n${js}\n</script>\n`;
fs.writeFileSync(path.join(out, 'artifact.html'), artifact);

const sw = `<script>if('serviceWorker' in navigator && !window.claude && (location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(()=>{});</script>`;
const full = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#24463a"><link rel="manifest" href="manifest.webmanifest">\n<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}[hidden]{display:none!important}img{max-width:100%}</style>\n${head}</head><body>\n${body}\n<script src="vendor/leaflet.js"></script>\n<script>\n${js}\n</script>\n${sw}\n</body></html>\n`;
fs.writeFileSync(path.join(out, 'index.html'), full);

// Service worker: cache app shell + data for offline travel use; network-first for API.
const files = ['./', 'index.html', 'vendor/leaflet.js', 'manifest.webmanifest', ...fs.readdirSync(path.join(out, 'data')).map(f => 'data/' + f)];
const ver = Date.now().toString(36);
fs.writeFileSync(path.join(out, 'sw.js'), `const C='trip-${ver}',F=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
 if(u.origin===location.origin){e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));}
 else if(/fonts\\.(googleapis|gstatic)\\.com|tile\\.openstreetmap\\.org/.test(u.host)){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp));return n})));}});`);
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({ name: 'Christmas Road Trip 2026', short_name: 'Road Trip', start_url: './#today', display: 'standalone', background_color: '#f7f3ea', theme_color: '#24463a', icons: [] }, null, 1));
console.log('built', (artifact.length / 1024).toFixed(0) + ' KB artifact page,', (full.length / 1024).toFixed(0) + ' KB full page');
