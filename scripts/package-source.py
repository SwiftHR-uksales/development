"""Create a source-only archive; reject accidental server credentials."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
root = Path(__file__).resolve().parent.parent
excluded = {'.git', '.vercel', 'node_modules', '.next', 'artifacts', 'test-results', 'playwright-report', '__pycache__', 'tmp', 'output', '.secrets', '.temp', '.super-admin-credentials'}
allowed_suffixes = {'.ts', '.tsx', '.mjs', '.py', '.css', '.sql', '.json', '.md', '.yml', '.yaml', '.svg', '.woff2', '.txt'}
archive = root / 'artifacts' / 'swifthr-source.zip'
archive.parent.mkdir(exist_ok=True)
files = []
for path in sorted(root.rglob('*')):
    rel = path.relative_to(root)
    if not path.is_file() or any(part in excluded for part in rel.parts):
        continue
    if rel.as_posix()=='public/pdf.worker.min.mjs' or rel.as_posix().startswith('public/ocr/'):
        continue
    if path.name.startswith('.env') and path.name != '.env.example':
        continue
    if path.suffix not in allowed_suffixes and path.name not in {'.gitignore', '.env.example'}:
        continue
    contents = path.read_text() if path.suffix != ".woff2" else ""
    if re.search(r'sb_secret_[A-Za-z0-9_-]{20,}', contents):
        raise SystemExit(f'Refusing to package possible server credential in {rel}')
    files.append((path, rel))
with ZipFile(archive, 'w', ZIP_DEFLATED) as target:
    for path, rel in files:
        target.write(path, rel)
print(f'Created source archive with {len(files)} files; private credentials excluded.')
