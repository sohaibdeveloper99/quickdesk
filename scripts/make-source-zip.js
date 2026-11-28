/**
 * Build source.zip for HelenAI / Valar review.
 * Includes real source; excludes node_modules, dist, .env, and the zip itself.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const outFile = path.join(root, 'source.zip');

const excludeDirs = new Set([
  'node_modules',
  'dist',
  '.git',
  '.vite',
  'coverage',
  '.cursor',
  'agent-tools',
  'agent-transcripts',
]);

const excludeFiles = new Set(['source.zip', '.env']);

function shouldSkip(relPosix) {
  const parts = relPosix.split('/');
  if (parts.some((p) => excludeDirs.has(p))) return true;
  const base = parts[parts.length - 1];
  if (excludeFiles.has(base)) return true;
  if (base.endsWith('.log')) return true;
  return false;
}

function walk(dir, base = root, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = path.relative(base, abs).split(path.sep).join('/');
    if (shouldSkip(rel)) continue;
    if (entry.isDirectory()) walk(abs, base, files);
    else files.push(rel);
  }
  return files;
}

if (fs.existsSync(outFile)) fs.unlinkSync(outFile);

const files = walk(root);
if (!files.length) {
  console.error('No files found to zip.');
  process.exit(1);
}

const listPath = path.join(root, '.zip-filelist.txt');
fs.writeFileSync(listPath, files.join('\n'), 'utf8');

const psScript = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = '${root.replace(/\\/g, '\\\\')}'
$out = '${outFile.replace(/\\/g, '\\\\')}'
$listFile = '${listPath.replace(/\\/g, '\\\\')}'
if (Test-Path $out) { Remove-Item $out -Force }
$zip = [System.IO.Compression.ZipFile]::Open($out, 'Create')
try {
  Get-Content $listFile | ForEach-Object {
    $rel = $_
    if (-not $rel) { return }
    $full = Join-Path $root ($rel -replace '/', [IO.Path]::DirectorySeparatorChar)
    [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, ($rel -replace '\\\\','/'), 'Optimal')
  }
} finally {
  $zip.Dispose()
}
Remove-Item $listFile -Force -ErrorAction SilentlyContinue
Write-Output "OK"
`;

try {
  execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    cwd: root,
    stdio: 'inherit',
  });
} catch (err) {
  if (fs.existsSync(listPath)) fs.unlinkSync(listPath);
  console.error('Zip failed:', err.message);
  process.exit(1);
}

if (fs.existsSync(listPath)) fs.unlinkSync(listPath);

const sizeKb = Math.round(fs.statSync(outFile).size / 1024);
console.log(`Created ${outFile} (${sizeKb} KB)`);
console.log(`Included ${files.length} files (node_modules / dist / .env excluded).`);
