const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? files(file) : /\.(?:js|cjs|mjs)$/.test(file) ? [file] : [];
  });
}
const sources = ['js', 'scripts', 'tests', 'supabase/functions', 'supabase/tests'].flatMap(dir => files(path.join(root, dir)));
for (const file of sources) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log(`Syntax checks passed: ${sources.length} JavaScript files.`);
