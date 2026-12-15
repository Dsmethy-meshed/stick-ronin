# Stick Ronin · rehace una criatura hecha por código (generador de piezas + prep_rig.py en Blender sin ventana).
# Uso, desde la raíz del repo: python models/tools/criaturas.py heikegani [carpeta en models/src si se llama distinto]
import os
import subprocess
import sys
import tempfile
B = os.environ.get('BLENDER', 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe')
n = sys.argv[1]
d = sys.argv[2] if len(sys.argv) > 2 else n
T = tempfile.mkdtemp(prefix='sr_piezas_')  # los .json de piezas son de paso
subprocess.run([sys.executable, f'models/src/{d}/{d}_gen.py', T], check=True)
for f in (n, n + '_lod1'):
    if not os.path.exists(f'{T}/{f}.json'):
        continue
    rig = f'models/{f}_rig.json' if f == n else f'{T}/lod_rig.json'  # el LOD usa el _rig.json del modelo entero
    r = subprocess.run([B, '-b', '--factory-startup', '--python-exit-code', '1', '--python', 'models/tools/prep_rig.py', '--', f'{T}/{f}.json', f'models/rigs/{n}.json', f'models/{f}.glb', rig], capture_output=True, text=True, errors='replace')
    print('\n'.join(x for x in (r.stdout + r.stderr).splitlines() if x.startswith('OK') or 'Error' in x or 'line ' in x))
    if r.returncode:
        sys.exit(1)
