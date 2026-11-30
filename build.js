#!/usr/bin/env node
/* Bundelt de app tot één zelfstandig bestand: dist/lumo.html (handig om te delen / te hosten) */
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="css\/app.css">/, () => '<style>\n' + read('css/app.css') + '\n</style>');
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n?/g, '');
const js = ['goalcalc', 'data', 'personas2', 'services', 'roast', 'ui', 'views1', 'views2', 'views3', 'views4', 'views5', 'topup', 'zzp', 'locations', 'gestures', 'views6', 'style', 'pro', 'review', 'coldstart', 'sem-audio', 'sem-wrapped', 'app'].map(n => read('js/' + n + '.js')).join('\n;\n');
html = html.replace(/<script src="js\/[^"]+"><\/script>\n?/g, '');
html = html.replace('</body>', () => '<script>\n' + js + '\n</script>\n</body>');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/lumo.html'), html);
fs.copyFileSync(path.join(__dirname, 'morph.html'), path.join(__dirname, 'dist/morph.html')); /* losse pagina: 'Lumo groeit met je mee' (iframes naar lumo.html) */
console.log('dist/lumo.html', (html.length / 1024).toFixed(0) + ' KB');

/* variant voor Claude Artifacts: geen document-skelet, 100% i.p.v. 100dvh (de host regelt safe-area-padding) */
{
  const css = read('css/app.css').replace(/100dvh/g, '100%') + '\nhtml, body { height: 100%; }';
  const body = read('index.html').split('<body>')[1].split('</body>')[0].replace(/<script src="js\/[^"]+"><\/script>\n?/g, '');
  const out = '<title>Lumo PFM</title>\n<style>\n' + css + '\n</style>\n' + body + '<script>\n' + js + '\n</script>\n';
  fs.writeFileSync(path.join(__dirname, 'dist/lumo-artifact.html'), out);
  console.log('dist/lumo-artifact.html', (out.length / 1024).toFixed(0) + ' KB');
}
