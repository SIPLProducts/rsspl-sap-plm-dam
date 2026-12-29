"""Stage a QAS update without modifying the server, Compose, or JWT policy."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

HERE = Path(__file__).resolve().parent
JOSE = re.compile(r'([\"\x27])jsr:@panva/jose@6(?:\.\d+(?:\.\d+)?)?\1')
REMOTE_IMPORT = re.compile(r'(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)[\"\x27](?:https?:|jsr:|npm:)')

def prepare(main_dir, output):
    main_dir, output = Path(main_dir).resolve(), Path(output).resolve()
    entry = main_dir / 'index.ts'
    if not entry.is_file():
        raise ValueError('The actual QAS main/index.ts is required; no replacement router is generated.')
    if output.exists():
        raise ValueError('Use a new staging directory; existing files will not be overwritten.')
    source = entry.read_text()
    patched, count = JOSE.subn("'../_vendor/jose.js'", source)
    if count != 1:
        raise ValueError('Expected exactly one JSR @panva/jose version 6 import; review the actual router before proceeding.')
    files = []
    for item in main_dir.rglob('*'):
        if item.is_symlink():
            raise ValueError('Symlinks are not accepted in the main source directory.')
        if item.is_file():
            if item.suffix not in {'.ts', '.js', '.mjs', '.json', '.jsonc'}:
                raise ValueError('Main directory contains unexpected non-source files; stage source files only.')
            text = patched if item == entry else item.read_text()
            if REMOTE_IMPORT.search(text):
                raise ValueError('Another external main dependency remains; it must be bundled before deployment.')
            files.append((item.relative_to(main_dir), text))
    manifest = json.loads((HERE / 'manifest.json').read_text())
    for relative, metadata in manifest['files'].items():
        artifact = HERE / 'functions' / relative
        if hashlib.sha256(artifact.read_bytes()).hexdigest() != metadata['sha256']:
            raise ValueError('Bundle integrity check failed; rebuild locally.')
    output.mkdir(parents=True)
    for relative, text in files:
        destination = output / 'main' / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(text)
    for name in ['_vendor', 'sap-login', 'user-management-roles', 'demo-admin-session', 'sharvi-ai']:
        shutil.copytree(HERE / 'functions' / name, output / name)
    shutil.copyfile(HERE / 'manifest.json', output / 'manifest.json')
    print('QAS update staged. Only the jose import changes in main; JWT policy and worker dispatch remain unchanged.')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--main-dir', required=True, help='Actual QAS main directory including local helper modules')
    parser.add_argument('--output', required=True, help='New staging directory, preferably under /tmp')
    args = parser.parse_args()
    prepare(args.main_dir, args.output)