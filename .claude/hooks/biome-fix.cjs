const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function findRoot(file) {
  let dir = path.dirname(file);
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'biome.json'))) return dir;
    dir = path.dirname(dir);
  }
  return null;
}

let input = '';
process.stdin.on('data', (chunk) => {
  input += chunk;
});
process.stdin.on('end', () => {
  let file;
  try {
    const payload = JSON.parse(input);
    file = payload.tool_response?.filePath ?? payload.tool_input?.file_path;
  } catch {
    return;
  }
  if (!file || !fs.existsSync(file)) return;

  const root = findRoot(file);
  if (!root) return;
  const biome = path.join(root, 'node_modules/.bin/biome');
  if (!fs.existsSync(biome)) return;

  const result = spawnSync(
    biome,
    [
      'check',
      '--write',
      '--error-on-warnings',
      '--no-errors-on-unmatched',
      '--files-ignore-unknown=true',
      '--colors=off',
      path.relative(root, file),
    ],
    { cwd: root, encoding: 'utf8' }
  );
  if (result.status === 0) return;

  process.stderr.write(
    `Biome still reports problems in ${path.relative(root, file)} after auto-fixing. Fix them before moving on:\n` +
      `${result.stdout}${result.stderr}`
  );
  process.exitCode = 2;
});
