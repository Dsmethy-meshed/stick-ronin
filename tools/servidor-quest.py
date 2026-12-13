"""Sirve el juego por HTTPS en la WiFi de casa para probar la Mesa AR en el Quest
sin pasar por internet (p. ej. cuando el operador bloquea githack).

  python tools/servidor-quest.py [ip] [puerto]

WebXR exige HTTPS: el certificado es propio (se crea en la carpeta personal, nunca
en el repo), así que el navegador avisa la primera vez. Solo se sirven los archivos
del juego: nada de .git, documentación ni listados de carpetas.
"""
import functools, http.server, pathlib, shutil, socket, ssl, subprocess, sys
from urllib.parse import unquote, urlsplit

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIRS = {'engine', 'models', 'audio', 'assets', 'animaciones', 'mapas'}
EXTS = {'.html', '.js', '.json', '.css', '.png', '.jpg', '.svg', '.ico', '.webmanifest'}


def permitido(url):
    p = [x for x in unquote(urlsplit(url).path).replace('\\', '/').split('/') if x]
    if any(x.startswith('.') or ':' in x for x in p):
        return False
    if not p:
        return True
    if len(p) == 1:
        return pathlib.PurePath(p[0]).suffix.lower() in EXTS
    return p[0] in DIRS


class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 60
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.wasm': 'application/wasm',
                      '.glb': 'model/gltf-binary'}

    def send_head(self):
        if not permitido(self.path):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


class S(http.server.ThreadingHTTPServer):
    """El saludo TLS va en el hilo de cada cliente: uno lento no bloquea al resto."""
    def finish_request(self, request, addr):
        request.settimeout(15)
        with self.ctx.wrap_socket(request, server_side=True) as s:
            self.RequestHandlerClass(s, addr, self)

    def handle_error(self, request, addr):
        if not isinstance(sys.exc_info()[1], OSError):
            super().handle_error(request, addr)


def ip_local():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(('192.0.2.1', 9))  # no envía nada: solo elige la tarjeta de red
        return s.getsockname()[0]


def openssl():
    """El del PATH o, si no hay, el que trae Git para Windows."""
    x = shutil.which('openssl')
    if x:
        return x
    git = shutil.which('git')
    if git:
        for base in pathlib.Path(git).resolve().parents:
            for sub in ('mingw64/bin', 'ucrt64/bin', 'usr/bin'):
                f = base / sub / 'openssl.exe'
                if f.exists():
                    return str(f)
    sys.exit('Falta openssl (viene con Git para Windows).')


def certificado(ip):
    d = pathlib.Path.home() / '.stickronin-quest'
    d.mkdir(exist_ok=True)
    crt, key = d / f'{ip}.crt', d / f'{ip}.key'
    if not (crt.exists() and key.exists()):
        subprocess.run([openssl(), 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '365',
                        '-keyout', str(key), '-out', str(crt), '-subj', '/CN=stick-ronin-local',
                        '-addext', f'subjectAltName=IP:{ip}'], check=True, capture_output=True)
    return crt, key


if __name__ == '__main__':
    ip = sys.argv[1] if len(sys.argv) > 1 else ip_local()
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8443
    srv = S((ip, port), functools.partial(H, directory=str(ROOT)))
    srv.ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    srv.ctx.load_cert_chain(*certificado(ip))
    print(f'Abre en el Quest:  https://{ip}:{port}/?ardebug=1   (Ctrl+C para parar)', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
