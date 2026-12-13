'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const assets = ['assets/js/main.js', 'assets/js/forms.js', 'assets/css/typography-v125.css'];
const versions = new Map();
const counts = new Map(assets.map(a => [a, 0]));
for (const relative of assets) {
  const bytes = fs.readFileSync(path.join(root, relative));
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const ext = path.extname(relative);
  const next = relative.slice(0, -ext.length) + '.' + hash + ext;
  const target = path.join(root, next);
  if (!fs.existsSync(target) || !fs.readFileSync(target).equals(bytes)) fs.writeFileSync(target, bytes);
  if (!fs.readFileSync(target).equals(bytes)) throw new Error('Fingerprint mismatch: ' + next);
  versions.set(relative, next);
}
let pages = 0, replacements = 0, matched = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name.endsWith('.html')) {
      const original = fs.readFileSync(file, 'utf8');
      const updated = original.replace(/\b(src|href)=(['"])((?:\.\.\/|\.\/|\/)*assets\/(?:js\/(?:main|forms)(?:\.[a-f0-9]{16})?\.js|css\/typography-v125(?:\.[a-f0-9]{16})?\.css))(?:\?[^'"#]*)?\2/g, (match, attr, quote, url) => {
        const start = url.indexOf('assets/');
        const key = url.slice(start).replace(/\.[a-f0-9]{16}(?=\.(?:js|css)$)/, '');
        const target = versions.get(key);
        if (!target) throw new Error('Unknown asset: ' + url);
        const outputUrl = url.slice(0, start) + target;
        if (path.resolve(path.dirname(file), outputUrl.startsWith('/') ? path.relative(path.dirname(file), path.join(root, outputUrl.slice(1))) : outputUrl) !== path.join(root, target)) throw new Error('Invalid asset path in ' + file + ': ' + outputUrl);
        matched++;
        counts.set(key, counts.get(key) + 1);
        const replacement = attr + '=' + quote + outputUrl + quote;
        if (replacement !== match) replacements++;
        return replacement;
      });
      if (updated !== original) {fs.writeFileSync(file, updated); pages++;}
    }
  }
}
walk(root);
for (const [asset, count] of counts) if (!count) throw new Error('Missing HTML references: ' + asset);
console.log('Verified ' + matched + ' asset references; updated ' + replacements + ' in ' + pages + ' HTML files');
