"""Emit build sources for Vercel's native deployment API; never include secrets."""
from pathlib import Path
import hashlib, json, re, base64
root = Path(__file__).resolve().parent.parent
paths = []
for directory in ['app', 'components', 'lib', 'public']:
    paths.extend(p for p in (root / directory).rglob('*') if p.is_file())
for name in ['package.json', 'package-lock.json', 'tsconfig.json', 'next-env.d.ts', 'next.config.ts', 'postcss.config.mjs', 'proxy.ts', 'components.json', 'vercel.json', 'scripts/prepare-browser-assets.mjs']:
    path = root / name
    if path.exists(): paths.append(path)
files = []
digest = hashlib.sha256()
size = 0
for path in sorted(paths):
    rel = path.relative_to(root).as_posix()
    if rel == 'public/pdf.worker.min.mjs' or rel.startswith('public/ocr/'):
        continue  # Generated from the pinned dependency by postinstall.
    if path.suffix not in {'.ts', '.tsx', '.mjs', '.json', '.css', '.svg', '.woff2', '.txt'}:
        raise SystemExit('Unexpected build-source type')
    encoded = path.read_bytes()
    binary = path.suffix == '.woff2'
    if binary and (not rel.startswith('public/fonts/') or not encoded.startswith(b'wOF2')):
        raise SystemExit('Unexpected binary asset')
    data = base64.b64encode(encoded).decode() if binary else encoded.decode()
    if not binary and re.search(r'sb_secret_[A-Za-z0-9_-]{20,}', data):
        raise SystemExit('Server credential detected; refusing source upload')
    digest.update(rel.encode() + b'\x00' + encoded + b'\x00')
    size += len(encoded)
    files.append({'file':rel, 'data':data, 'encoding':'base64' if binary else 'utf-8'})
print(json.dumps({'files':files, 'sha256':digest.hexdigest(), 'bytes':size}))
