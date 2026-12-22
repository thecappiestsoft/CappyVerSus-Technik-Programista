#!/usr/bin/env node
/* Wersje jednoplikowe: dist/<gra>.html (cała aplikacja, działa z dysku) i dist/gracz.html (telefon gracza, bez bazy pytań). Użycie: node tools/bundle.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), D = path.join(ROOT, 'dist'); 
for (const f of ['quiz/sections.js', 'gra.js']) if (fs.existsSync(path.join(ROOT, 'js', f))) require(path.join(ROOT, 'js', f)); const NAME = globalThis.KV.G.file + '.html';
fs.mkdirSync(D, { recursive: true });
for (const [src, out] of [['index.html', NAME], ['gracz/index.html', 'gracz.html']]) {
  const read = f => fs.readFileSync(path.join(ROOT, path.dirname(src), f), 'utf8'); let html = fs.readFileSync(path.join(ROOT, src), 'utf8').replace('data-gracz="gracz/index.html"', 'data-gracz="gracz.html"').replace('data-app="../index.html"', `data-app="${NAME}"`);
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + read(f) + '\n</style>').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') + '\n</script>').replace(/href="(\.\.\/)?icon\.svg"/, () => 'href="data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'icon.svg')).toString('base64') + '"');
  fs.writeFileSync(path.join(D, out), html); console.log('dist/' + out, Math.round(Buffer.byteLength(html) / 1024) + ' KB');
}
