// Varredura simples de segredos nas linhas adicionadas pelos commits da Support
// (autor padrão: Murillo). Uso: node scripts/support-scan-secrets.mjs [autor]
// Sai com código 1 se achar algo. Não substitui revisão humana nem uma
// ferramenta dedicada (gitleaks/trufflehog) antes de publicar.
import { execFileSync } from 'node:child_process';

const author = process.argv[2] || 'Murillo';
const diff = execFileSync('git', ['log', `--author=${author}`, '-p', '--format=', '-U0'], {
  encoding: 'utf8',
  maxBuffer: 1 << 29,
});
const rules = [
  ['chave privada', /BEGIN [A-Z ]*PRIVATE KEY/],
  ['chave pública ssh', /ssh-(ed25519|rsa) AAAA/],
  ['token AWS', /AKIA[0-9A-Z]{16}/],
  ['token GitHub', /gh[pousr]_[A-Za-z0-9]{20,}|github_pat_/],
  ['token Slack', /xox[bpas]-/],
  ['chave de API', /(api[_-]?key|secret|token|passw(or)?d|senha)\s*[:=]\s*['"][^'"\s]{6,}/i],
  ['IP interno específico', /\b(192\.168\.(?!0\.0\/16)\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)\b/],
  ['IP público', /\b(?!127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/],
  ['acesso ao servidor', /root@|supportserver_root/],
];
let found = 0;
for (const line of diff.split('\n')) {
  if (!line.startsWith('+') || line.startsWith('+++')) continue;
  for (const [name, re] of rules) {
    if (re.test(line)) {
      found++;
      console.log(`[${name}] ${line.slice(0, 140)}`);
    }
  }
}
console.log(found ? `\n${found} ocorrência(s). Revise.` : 'Nada encontrado nas linhas adicionadas pela Support.');
process.exit(found ? 1 : 0);
