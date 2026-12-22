// Run: node add-recipe.js  → paste the recipe block from Claude → type END → Enter
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const file = path.join(__dirname, 'docs', 'recipes.json');
const git = (...a) => execFileSync('git', a, { cwd: __dirname, stdio: 'inherit' });
const rl = require('readline').createInterface({ input: process.stdin });
const lines = [];
let done = false;

function save() {
  if (done) return; done = true; rl.close();
  const text = lines.join('\n');
  let r;
  try { r = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
  catch { return console.error('That was not a complete recipe block. Nothing changed.'); }
  const ok = r.id && r.name && r.category && ['ingredients', 'steps', 'usedFor'].every(k => Array.isArray(r[k]));
  if (!ok) return console.error('The recipe is missing a field. Nothing changed.');
  git('pull', '--ff-only');
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  const i = all.findIndex(x => x.id === r.id);
  if (i >= 0) { r.usedFor = [...new Set([...all[i].usedFor, ...r.usedFor])]; all[i] = r; }
  else all.unshift(r);
  fs.writeFileSync(file, JSON.stringify(all, null, 2) + '\n');
  git('add', 'docs/recipes.json');
  git('commit', '-m', (i >= 0 ? 'Update ' : 'Add ') + r.name);
  git('push');
  console.log('Done. The site updates in a minute or two.');
}

console.log('Paste the recipe block, then type END on its own line:');
rl.on('line', l => l.trim() === 'END' ? save() : lines.push(l));
rl.on('close', save);
