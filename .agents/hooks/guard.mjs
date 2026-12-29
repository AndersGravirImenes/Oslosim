import { readFileSync } from 'node:fs';

function out(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

const FILE_TOOLS = new Set(['write_file', 'edit_file', 'write_to_file', 'replace_file_content']);
const GENERATED_RE = /(^|\/)data\/(b\d+_\d+\.json|[hs]\d+_\d+\.webp)$/i;
const GIT_WRITE_RE = /(?:^|[;&|()]\s*|&&\s*|\|\|\s*)git(?:\s+(?:-[A-Za-z](?:\s+\S+)?|--\S+))*\s+(commit|push)\b/;

let payload = null;
try {
  const raw = readFileSync(0, 'utf8').trim();
  if (raw) payload = JSON.parse(raw);
} catch {
  out({ decision: 'allow' });
  process.exit(0);
}

try {
  const toolName = payload?.toolCall?.name || '';
  const args = payload?.toolCall?.args || {};

  if (FILE_TOOLS.has(toolName)) {
    const target = String(args.Path || args.path || args.TargetFile || args.target_file || args.FilePath || '').replace(/\\/g, '/');
    if (target && GENERATED_RE.test(target)) {
      out({
        decision: 'deny',
        reason: 'Blocked by Oslo Simulator guard: never hand-edit generated map files (data/b*_*.json, h*_*.webp, s*_*.webp). Use scripts under tools/ instead (see CLAUDE.md).'
      });
      process.exit(0);
    }
  } else if (toolName === 'run_command') {
    const cmd = String(args.CommandLine || args.command || args.Command || '');
    if (cmd && GIT_WRITE_RE.test(cmd)) {
      out({
        decision: 'ask',
        reason: 'CLAUDE.md rule: commit and push only when the user explicitly asks for it.'
      });
      process.exit(0);
    }
  }
} catch {
  out({ decision: 'allow' });
  process.exit(0);
}

out({ decision: 'allow' });
