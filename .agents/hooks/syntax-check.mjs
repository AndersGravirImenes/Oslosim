import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function out(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

let payload = null;
try {
  const raw = readFileSync(0, 'utf8').trim();
  if (raw) payload = JSON.parse(raw);
} catch {
  out({});
  process.exit(0);
}

try {
  if (payload?.error) {
    out({});
    process.exit(0);
  }
  const args = payload?.toolCall?.args || {};
  const target = String(args.Path || args.path || args.TargetFile || args.target_file || args.FilePath || '');
  if (!target || !/\.(js|mjs|cjs)$/i.test(target)) {
    out({});
    process.exit(0);
  }
  const base = payload?.cwd ? String(payload.cwd) : path.resolve(__dirname, '../..');
  const resolved = path.isAbsolute(target) ? target : path.resolve(base, target);
  if (!existsSync(resolved)) {
    out({});
    process.exit(0);
  }
  try {
    execFileSync(process.execPath, ['--check', resolved], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
    out({});
  } catch (err) {
    const errText = String(err.stderr || err.stdout || err.message || 'syntax error').trim();
    out({
      overwriteResult: `File saved, but JavaScript syntax check failed (node --check ${target}):\n${errText}\nFix this syntax error before continuing.`
    });
  }
} catch {
  out({});
}
