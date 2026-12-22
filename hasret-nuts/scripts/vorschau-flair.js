'use strict';
/*
 * Überträgt den Bewegungs-Feinschliff (shared/assets/motion/flair.css + flair.js) in die
 * eigenständigen Vorschau-Dateien unter ../vorschau. Nach Änderungen an flair.* aufrufen:
 *   node scripts/vorschau-flair.js
 * Die Blöcke stehen zwischen <!-- FLAIR:START --> und <!-- FLAIR:ENDE --> am Dateiende.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.join(root, '..', 'vorschau');
const read = (f) => fs.readFileSync(path.join(root, 'shared/assets/motion', f), 'utf8').trim();
const block = `<!-- FLAIR:START -->\n<style>\n${read('flair.css')}\n</style>\n<script>\n${read('flair.js')}\n</script>\n<!-- FLAIR:ENDE -->\n`;

for (const f of ['Hasret-Website-Vorschau.html', 'Hasret-Shop-Vorschau.html']) {
  const file = path.join(out, f);
  const html = fs.readFileSync(file, 'utf8').replace(/<!-- FLAIR:START -->[\s\S]*?<!-- FLAIR:ENDE -->\n?/, '');
  fs.writeFileSync(file, html.trimEnd() + '\n' + block);
  console.log('aktualisiert:', f);
}
fs.copyFileSync(path.join(out, 'Hasret-Website-Vorschau.html'), path.join(out, 'index.html'));
