'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const assets = ['assets/js/main.js', 'assets/js/forms.js', 'assets/css/typography-v125.css'];
const versions = new Map();
for (const relative of assets) {
  const source = path.join(root, relative);
  const bytes = fs.readFileSync(source);
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const ext = path.extname(relative);
  const next = relative.slice(0, -ext.length) + '.' + hash + ext;
  fs.writeFileSync(path.join(root, next), bytes);
  versions.set(relative, next);
}
let pages = 0, replacements = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name.endsWith('.html')) {
      const original = fs.readFileSync(file, 'utf8');
      const updated = original.replace(/\b(src|href)=(['"])((?:\.\.\/|\.\/|\/)*assets\/(?:js\/(?:main|forms)\.js|css\/typography-v125\.css))(?:\?[^'"#]*)?\2/g, (match, attr, quote, url) => {
        const start = url.indexOf('assets/');
        const target = versions.get(url.slice(start));
        if (!target) return match;
        replacements++;
        return attr + '=' + quote + url.slice(0, start) + target + quote;
      });
      if (updated !== original) {fs.writeFileSync(file, updated); pages++;}
    }
  }
}
walk(root);
if (!pages || !replacements) throw new Error('No asset references versioned');
console.log('Versioned ' + replacements + ' asset references in ' + pages + ' HTML files');
