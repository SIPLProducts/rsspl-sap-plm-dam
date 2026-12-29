"""Cold-start the exact QAS image in a disposable offline container with fake credentials."""
import argparse
import base64
import hashlib
import hmac
import json
from pathlib import Path
import subprocess
import time

def run(*arguments, **options):
    return subprocess.run(arguments, text=True, capture_output=True, **options)

def smoke(functions):
    functions = Path(functions).resolve()
    for required in ['main/index.ts', 'main/events/index.ts', 'sap-login/index.ts', 'user-management-roles/index.ts', '_vendor/jose.js']:
        if not (functions / required).is_file():
            raise ValueError('Complete staged QAS main, including its actual event worker, is required.')
    key = 'offline-smoke-only-not-a-real-key-32bytes'
    encode = lambda value: base64.urlsafe_b64encode(value).rstrip(b'=')
    header = encode(b'{"alg":"HS256","typ":"JWT"}')
    payload = encode(json.dumps({'sub': 'local-test', 'role': 'anon', 'exp': int(time.time()) + 300}).encode())
    content = header + b'.' + payload
    token = (content + b'.' + encode(hmac.new(key.encode(), content, hashlib.sha256).digest())).decode()
    started = run('docker', 'run', '-d', '--pull=never', '--network=none',
        '--mount', f'type=bind,src={functions},dst=/home/deno/functions,readonly',
        '-e', f'JWT_SECRET={key}', '-e', 'VERIFY_JWT=true',
        '-e', 'SUPABASE_URL=http://127.0.0.1:8000', '-e', 'SUPABASE_ANON_KEY=offline-test-only',
        '-e', 'SUPABASE_SERVICE_ROLE_KEY=offline-test-only',
        'supabase/edge-runtime:v1.76.2', 'start', '--user-worker-request-idle-timeout', '150000',
        '--event-worker', '/home/deno/functions/main/events', '--main-service', '/home/deno/functions/main')
    if started.returncode:
        raise RuntimeError('Docker could not start the locally installed v1.76.2 image; preload it on the development machine.')
    container = started.stdout.strip()
    try:
        ready = False
        for _ in range(30):
            probe = run('docker', 'exec', container, 'bash', '-c', "timeout 1 bash -c '</dev/tcp/127.0.0.1/9000'")
            if probe.returncode == 0:
                ready = True
                break
            time.sleep(1)
        if not ready:
            raise RuntimeError('Offline main/event worker failed to start. Inspect the QAS helper dependencies and runtime compatibility.')
        def request(method, name, authorized=True):
            authorization = f'Authorization: Bearer {token}\r\n' if authorized else ''
            message = f'{method} /{name} HTTP/1.1\r\nHost: localhost\r\n{authorization}Content-Type: application/json\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{{}}'
            reply = run('docker', 'exec', '-i', container, 'bash', '-c',
                "timeout 15 bash -c 'exec 3<>/dev/tcp/127.0.0.1/9000; cat >&3; cat <&3'", input=message)
            first = reply.stdout.splitlines()[0] if reply.stdout else ''
            if reply.returncode or not first.startswith('HTTP/1.1 '):
                raise RuntimeError('No valid response from the offline worker.')
            return int(first.split()[1])
        if request('POST', 'sap-login', authorized=False) != 401:
            raise RuntimeError('Missing-authorization rejection failed.')
        if request('POST', 'sap-login') != 400:
            raise RuntimeError('Bundled SAP login failed its input-validation startup check.')
        for name in ['sap-login', 'user-management-roles', 'demo-admin-session', 'sharvi-ai']:
            if request('OPTIONS', name) != 200:
                raise RuntimeError(f'{name} failed to bootstrap offline.')
        print('v1.76.2 main/event and all four bundled workers passed cold offline startup; missing authorization rejected. Real QAS login still requires QAS connectivity.')
    finally:
        run('docker', 'rm', '-f', container)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--functions-dir', required=True)
    smoke(parser.parse_args().functions_dir)