# Hojas de contacto de un kit (no se suben): python kit_sheet.py puerto salida_dir [pieza...]
# Una imagen por tanda de piezas (iso + frente) y una escena a escala con un maniquí de 1,7 m.
import os,sys,subprocess,json
from PIL import Image,ImageDraw
H=os.path.dirname(os.path.abspath(__file__))
SC=os.environ.get('SCULTA','node C:/Users/eleme/AppData/Local/Temp/claude/sculta/pkg/package/bin/sculta.mjs')
def render(src,out,view,size=360):
    subprocess.run(f'{SC} render --scene --view {view} --size {size} --out "{out}" "{src}"',shell=True,capture_output=True)
def dummy(dx=0,dz=0):  # maniquí de 1,7 m (sculta: x,-z,y)
    c='color(.78,.06,.18)';L=[]
    L.append(f'box(.4,.25,.55, at=({dx},{-dz},1.25)) | color(.95,.9,.3)')
    L.append(f'box(.12,.12,.8, at=({dx-.1},{-dz},.4)) | color(.95,.9,.3)');L.append(f'box(.12,.12,.8, at=({dx+.1},{-dz},.4)) | color(.95,.9,.3)')
    L.append(f'sphere(.13, at=({dx},{-dz},1.6)) | {c}')
    return L
def main():
    kit,out=sys.argv[1],sys.argv[2];names=sys.argv[3:];os.makedirs(out,exist_ok=True)
    J=json.load(open(os.path.join(H,'..',kit,'kit.json')));names=names or list(J['pieces'])
    tiles=[]
    for n in names:
        src=os.path.join(H,kit,n+'.sculta');a=os.path.join(out,f'_{n}_a.png');b=os.path.join(out,f'_{n}_b.png')
        render(src,a,'iso');render(src,b,'left')
        im=Image.new('RGB',(720,380),(235,230,215));
        for i,p in enumerate((a,b)):
            if os.path.exists(p):im.paste(Image.open(p).convert('RGB').resize((360,360)),(i*360,20))
        d=ImageDraw.Draw(im);e=J['pieces'][n];d.text((6,4),f"{n}  {e['size']}  {e['tris']} tris",fill=(0,0,0));tiles.append(im)
    for i in range(0,len(tiles),6):
        sh=Image.new('RGB',(1440,380*3),(235,230,215))
        for j,t in enumerate(tiles[i:i+6]):sh.paste(t,((j%2)*720,(j//2)*380))
        sh.save(os.path.join(out,f'{kit}_hoja{i//6+1}.png'))
    for p in os.listdir(out):
        if p.startswith('_'):os.remove(os.path.join(out,p))
def escala(kit,out,spec,name='escala'):
    """escena a escala: spec = [(pieza,x,z),...] y un maniquí de 1,7 m en el origen (rojo = cabeza)"""
    L=[];n=0
    for pc,x,z in spec:
        if pc=='dummy':
            for ln in dummy(x,z):n+=1;L.append(f'e{n} = '+ln)
            continue
        for ln in open(os.path.join(H,kit,pc+'.sculta')).read().splitlines():
            if not ln.strip():continue
            n+=1;rhs=ln.split('=',1)[1];L.append(f'e{n} ={rhs} | move({x},{-z},0)')
    src=os.path.join(out,name+'.sculta');open(src,'w').write('\n'.join(L)+'\n')
    for v in('iso','front'):render(src,os.path.join(out,f'{name}_{v}.png'),v,720)
if __name__=='__main__':
    if sys.argv[1]=='escala':
        import ast;escala(sys.argv[2],sys.argv[3],ast.literal_eval(sys.argv[5]),sys.argv[4])
    else:main()
