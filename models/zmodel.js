(globalThis.SRV||(globalThis.SRV={}))["models/zmodel.js"]="6db09b62";
/* Stick Rōnin · modelos 3D deformados en la tarjeta gráfica (zombi y protagonista de Tripo)
   Una sola malla entera. Cada vértice sabe (en su color) a qué 2 tramos del esqueleto de palos pertenece y en qué proporción.
   Cada fotograma se calculan 11 matrices por cuerpo (una por tramo, pegada a sus puntos J[a]→J[b]) y se guardan en una textura;
   el shader mueve cada vértice mezclando sus dos tramos: articulaciones suaves, sin esqueleto de three.js.
   Todos los cuerpos de un modelo se dibujan en UNA llamada (InstancedMesh). Un tramo cortado se encoge a 0 (no se corta la malla).
   J: 0 cabeza, 1 cuello/hombros, 2 pecho, 3 pelvis, 4-5 codo/mano izq., 6-7 codo/mano der., 8-9 rodilla/pie izq., 10-11 rodilla/pie der.
   LOD (niveles de detalle): ZM.load(url, scene, [urlLOD1, urlLOD2]) carga además mallas más simples (remesh de Tripo con los pesos pasados
   en Blender, mismo _rig.json). Cada LOD es una «parte»: su InstancedMesh y su contorno, con el mismo material, la misma textura de matrices
   y su propia lista de filas (zmBody por instancia), color y ceniza. ZM.add elige la parte por la distancia horizontal del cuerpo al punto que
   marca ZM.lodAt(x,z,k) (el foco de la cámara): < lodD[0] (5 m) → LOD0, < lodD[1] (9 m) → LOD1, si no LOD2. La distancia se divide por la escala
   (los pequeños bajan antes) y por k (en calidad 0 el juego pasa k=0,5: los LOD entran a la mitad de distancia).
   Hay un objeto por modelo: window.ZM (zombis, 120 cuerpos, color por cuerpo), window.ZMO (onis, 24 cuerpos, color por cuerpo) y window.ZMP (protagonista, 8 cuerpos, con su textura
   pasada a tinta aguada en el estilo tinta). Los ajustes del estilo (contorno, aguada, ceniza) vienen de window.INKS (models/inkstyle.js). */
(function(){
// el orden importa: es el que guarda prep_tripo.py en el color de cada vértice
const SEGS=[[3,2],[2,1],[1,0],[1,4,[2,1]],[4,5],[1,6,[2,1]],[6,7],[3,8,[3,2]],[8,9],[3,10,[3,2]],[10,11]],NS=SEGS.length,TW=NS*4;
const segKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const _a=V(),_b=V(),_c=V(),_d=V(),_z=V(),_k=V(),_u=V(),_v=V(),_w=V(),_q=Q(),_qy=Q(),_qt=Q(),_m=new THREE.Matrix4(),_s=new THREE.Matrix4(),_t=new THREE.Matrix4(),YAX=new THREE.Vector3(0,1,0);
const PQ=Array.from({length:144},()=>Q()),VISJ=new Uint8Array(64),_limA=[V(),V(),V(),V()];
// pole-vector hints for standard 11-segment humanoids: [anchorIdx, midJ, endJ, restPoleX, Y, Z]
const POLE_LIMB={3:[0,4,5,0,0,-1],4:[0,4,5,0,0,-1],5:[1,6,7,0,0,-1],6:[1,6,7,0,0,-1],7:[2,8,9,0,0,1],8:[2,8,9,0,0,1],9:[3,10,11,0,0,1],10:[3,10,11,0,0,1]};
function loadScript(src){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)})}
let gltfP=null;const needGLTF=()=>gltfP||(gltfP=THREE.GLTFLoader?Promise.resolve():Promise.reject(new Error('THREE.GLTFLoader no cargado: incluye engine/three-runtime.js')));
// ajustes compartidos del estilo tinta (si no se cargó inkstyle.js, valores fijos)
const IU=()=>window.INKS?INKS.u:(IU.d||(IU.d={on:{value:0},wModel:{value:.028},line:{value:new THREE.Vector3()},noise:{value:null},outCol:{value:new THREE.Color(0x0e0c0b)},ash:{value:new THREE.Vector2(.055,1)},
 wash:{value:new THREE.Vector4(.18,.7,.35,40)},edge:{value:new THREE.Vector3(.55,.3,.85)},washPaper:{value:new THREE.Color(0xefe9df)},washInk:{value:new THREE.Color(0x141210)},washRed:{value:new THREE.Color(0xb5121f)},redKeep:{value:1},washOn:{value:1}}));

/* correcciones hechas a mano en modelo.html (esqueleto, escala, estiramiento y pesos pintados):
   primero las del dispositivo (localStorage 'stickronin_mfix_<nombre>'), si no, models/<nombre>_fix.json (si el _rig.json dice hasFix) */
const FIXKEY=n=>'stickronin_mfix_'+n;
// huella de los modelos (.glb, _rig.json, _fix.json): la pone scripts/sellar.mjs (`npm run sellar`), nunca a mano
const RETRY=[1500,5000,15000];
const AV='d5995cfc',vq=u=>u+'?v='+AV;
async function loadFix(name,url,rig){let f=null;try{f=JSON.parse(localStorage.getItem(FIXKEY(name))||'null')}catch(_){}
 if(!f&&rig.hasFix){try{const r=await fetch(vq(url.replace(/\.glb$/,'_fix.json')));if(r.ok)f=await r.json()}catch(_){}}return f}
function mk(cfg){
// esqueleto: por defecto el de palos (12 puntos, 11 tramos); un _rig.json con 'segs' trae uno propio (jefes): sus tramos [a,b], nº de puntos = RJ.length,
// 'enc' = divisor con el que prep guardó el índice de tramo en el color, 'center' = punto que marca la distancia del LOD, 'K'/'smin'/'smax' = escala y estiramiento
let SG=SEGS,NSm=NS,TWm=TW,NJ=12,ENC=10,CEN=3,PQm=PQ;
const ZM={xrayU:{value:1},hatU:{value:0}, // 1 = con sombrero: la cara queda en sombra bajo el ala
 xrayZ:{value:.5},ready:false,failed:false,K:1.96,smin:cfg.smin==null?.65:cfg.smin,smax:cfg.smax==null?1.6:cfg.smax,cap:cfg.cap||120,glow:cfg.glow==null?.12:cfg.glow,wash:!!cfg.wash,dqs:!!cfg.dqs,base:null,n:0,ink:false,
 parts:[],lodD:[5,9],lodS:1,lodOn:false,lx:0,lz:0,lodN:[0,0,0]};
// lee un .glb preparado por prep_tripo.py: geometría en el mundo y, del color de cada vértice, sus 2 tramos y la proporción
async function readGeo(url){
  const gltf=await new Promise((ok,ko)=>new THREE.GLTFLoader().load(vq(url),ok,undefined,ko));gltf.scene.updateMatrixWorld(true);
  let src=null;gltf.scene.traverse(o=>{if(o.isMesh&&!src)src=o});if(!src||!src.geometry.getAttribute('color'))throw new Error('malla sin datos de tramos');
  const g=src.geometry.clone();g.applyMatrix4(src.matrixWorld);
  if(ZM.nw===4){ // 4 huesos por vértice (malla_ronin.py): índices/63 en el color y los pesos 2, 3 y 4 en uv1.x, uv1.y y uv2.x (el primero es el resto hasta 1)
   const a=g.getAttribute('color'),b=g.getAttribute('uv1'),c=g.getAttribute('uv2'),n=a.count,seg=new Float32Array(n*8);
   for(let i=0;i<n;i++){const o=i*8;for(let k=0;k<4;k++)seg[o+k]=Math.round(a.getComponent(i,k)*ENC);seg[o+5]=b.getX(i);seg[o+6]=b.getY(i);seg[o+7]=c.getX(i);seg[o+4]=1-seg[o+5]-seg[o+6]-seg[o+7]}
   g.deleteAttribute('uv1');g.deleteAttribute('uv2');return {g,seg,n,src,palI:null}}
  // color (a/ENC, b/ENC, peso de a) → atributo propio (en Three.js >= r142, getX/Y/Z/W ya denormalizan cuando C.normalized es true)
  const C=g.getAttribute('color'),n=C.count,seg=new Float32Array(n*3),A=C.array;
  const nd=(!C.normalized||Number(THREE.REVISION)>=142)?1:A instanceof Uint16Array?65535:A instanceof Uint8Array?255:1;
  for(let i=0;i<n;i++){seg[i*3]=Math.round(C.getX(i)/nd*ENC);seg[i*3+1]=Math.round(C.getY(i)/nd*ENC);seg[i*3+2]=C.getZ(i)/nd}
  const palI=C.itemSize===4?Array.from({length:n},(_,i)=>Math.round(C.getW(i)/nd*63)):null;
  return {g,seg,n,src,palI}}
// paleta por piezas (rig.pal: '#color', [r,g,b] (más de 1 = brilla también en sombra) o null = color del cuerpo): atributo zmPal = color y cuánto tapa al del cuerpo
function setPal(g,rig,palI){if(!rig.pal)return;const a=new Float32Array(g.getAttribute('position').count*4),c=rig.pal.map(h=>h?new THREE.Color(...[].concat(h)):null);
  for(let i=0;i<a.length/4;i++){const q=c[palI?palI[i]:0];if(q){a[i*4]=q.r;a[i*4+1]=q.g;a[i*4+2]=q.b;a[i*4+3]=1}}g.setAttribute('zmPal',new THREE.BufferAttribute(a,4))}
// modelos facetados por código (rig con 'up'): el contorno usa la misma geometría con la normal media de cada esquina; con la de cada cara se abre en las aristas
function softGeo(g){const o=new THREE.BufferGeometry(),p=g.getAttribute('position'),n=g.getAttribute('normal'),m=new Map(),a=new Float32Array(p.count*3);
 const K=i=>Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3);
 for(let i=0;i<p.count;i++){const k=K(i);let q=m.get(k);if(!q)m.set(k,q=[0,0,0]);q[0]+=n.getX(i);q[1]+=n.getY(i);q[2]+=n.getZ(i)}
 for(let i=0;i<p.count;i++){const q=m.get(K(i)),l=Math.hypot(q[0],q[1],q[2]);if(l>1e-3){a[i*3]=q[0]/l;a[i*3+1]=q[1]/l;a[i*3+2]=q[2]/l}else{a[i*3]=n.getX(i);a[i*3+1]=n.getY(i);a[i*3+2]=n.getZ(i)}}
 for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setAttribute('normal',new THREE.BufferAttribute(a,3));o.setIndex(g.index);return o}
// una parte (LOD): InstancedMesh + contorno de tinta sobre la geometría g, con el material compartido; zmBody dice la fila de cada instancia
function mkPart(g,scene){
  const body=new THREE.InstancedBufferAttribute(new Float32Array(ZM.cap),1);body.setUsage(THREE.DynamicDrawUsage);g.setAttribute('zmBody',body);
  // disuelto en ceniza por cuerpo (0 = entero, 1 = desaparecido)
  const dis=new THREE.InstancedBufferAttribute(new Float32Array(ZM.cap),1);dis.setUsage(THREE.DynamicDrawUsage);g.setAttribute('zmDis',dis);
  const I=new THREE.Matrix4(),mesh=new THREE.InstancedMesh(g,ZM.mat,ZM.cap);mesh.frustumCulled=false;for(let i=0;i<ZM.cap;i++)mesh.setMatrixAt(i,I);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(ZM.cap*3),3);mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);mesh.count=0;scene.add(mesh);
  const ol=new THREE.InstancedMesh(ZM.rig&&ZM.rig.up?softGeo(g):g,ZM.om,ZM.cap);ol.frustumCulled=false;for(let i=0;i<ZM.cap;i++)ol.setMatrixAt(i,I);ol.count=0;ol.visible=false;scene.add(ol);
  /* sombra de cuerpo entero (31 dic 2026): el que mueve los vértices es el shader, así que la pasada de sombras necesita el mismo; con el material de three saldría la malla en reposo */
  if(ZM.dm){mesh.castShadow=true;mesh.customDepthMaterial=ZM.dm}
  let xr=null;if(ZM.xm){xr=new THREE.InstancedMesh(g,ZM.xm,ZM.cap);xr.frustumCulled=false;for(let i=0;i<ZM.cap;i++)xr.setMatrixAt(i,I);xr.count=0;xr.visible=false;xr.renderOrder=20;scene.add(xr)}
  const P={g,mesh,outline:ol,xray:xr,body,dis,n:0};ZM.parts.push(P);return P}
// '' = la malla solo usa huesos que existen y este código sabe colocarlos todos
function misfit(seg){let m=0;const w=ZM.sn,k=ZM.nw===4?4:2;for(let i=0;i<seg.length;i+=w)for(let j=0;j<k;j++)if(seg[i+j]>m)m=seg[i+j];
 const own=ZM.skel?SRRIG.NB+(ZM.skel.help?ZM.skel.help.length:0):NSm;return m>=NSm||own!==NSm?`modelo a medio actualizar: la malla usa ${m+1} tramos, el esqueleto trae ${NSm} y el código coloca ${own}`:''}
ZM.load=async function(url,scene,lods){
 try{
  await needGLTF();
  url=url.split('?')[0];let rig,geo;
  /* los huesos, la malla y este código tienen que ser de la misma versión, y una caché puede traer uno viejo (Sentry, 1 ene 2027: «Cannot read '0'» en cada fotograma).
     Si no casan, se piden otra vez sin caché; mientras, y si nunca casan, se juega con los palos */
  for(let t=0;;t++){try{const again=t?{cache:'reload'}:{};rig=await (await fetch(vq(url.replace(/\.glb$/,'_rig.json')),again)).json();if(t)await (await fetch(vq(url),again)).arrayBuffer();
  if(rig.segs){SG=rig.segs;NSm=SG.length;TWm=NSm*4;NJ=rig.RJ.length;ENC=rig.enc||10;CEN=rig.center==null?3:rig.center;PQm=Array.from({length:NJ*NJ},()=>Q());
   if(rig.K)ZM.K=rig.K;if(rig.smin)ZM.smin=rig.smin;if(rig.smax)ZM.smax=rig.smax;ZM.SEGS=SG;ZM.TW=TWm;ZM.ups=rig.up}
  ZM.skel=null;if(rig.skel){if(!window.SRRIG||!window.RONIN){t=RETRY.length;/* volver a pedirlo no lo arregla */throw new Error('faltan engine/ronin-rig.js y models/ronin-clips.js')}ZM.skel=SRRIG.makeRig(Object.assign({},RONIN,{K:ZM.K,skel:rig.skel}));ZM.sol=SRRIG.newSolve()}
  ZM.nw=rig.nw||2;ZM.sn=ZM.nw===4?8:3;geo=await readGeo(url);const mal=misfit(geo.seg);if(mal)throw new Error(mal);break}
  catch(e){if(t>=RETRY.length||!/^http/.test(location.protocol))throw e;await new Promise(r=>setTimeout(r,RETRY[t]))}}
  const {g,seg,n,src,palI}=geo;setPal(g,rig,palI);
  ZM.name=url.split('/').pop().replace(/\.glb$/,'');const fix=await loadFix(ZM.name,url,rig);ZM.fix=fix;
  if(fix&&fix.w&&fix.n&&fix.n!==n){console.warn('[zmodel] el modelo cambió: se ignoran los pesos pintados a mano de',url);fix.w=null}
  if(fix&&fix.w)for(const k in fix.w){const i=+k,v=fix.w[k];if(i<n&&ZM.nw===4){if(v.length===8)seg.set(v,i*8)}else if(i<n){seg[i*3]=v[0];seg[i*3+1]=v[1];seg[i*3+2]=v[2]}}
  if(fix){if(fix.K)ZM.K=fix.K;if(fix.smin)ZM.smin=fix.smin;if(fix.smax)ZM.smax=fix.smax}
  g.deleteAttribute('color');if(ZM.nw===4){const q=new THREE.InterleavedBuffer(seg,8);g.setAttribute('zmSeg',new THREE.InterleavedBufferAttribute(q,4,0));g.setAttribute('zmW',new THREE.InterleavedBufferAttribute(q,4,4))}else g.setAttribute('zmSeg',new THREE.BufferAttribute(seg,3));ZM.seg=seg;ZM.geo=g;ZM.rig=rig;
  // textura de matrices: cada fila = un cuerpo, 4 texels (columnas) por tramo
  ZM.data=new Float32Array(TWm*ZM.cap*4);ZM.tex=new THREE.DataTexture(ZM.data,TWm,ZM.cap,THREE.RGBAFormat,THREE.FloatType);ZM.tex.colorSpace=THREE.NoColorSpace;ZM.tex.magFilter=ZM.tex.minFilter=THREE.NearestFilter;ZM.tex.needsUpdate=true;
  ZM.base=new THREE.Color(ZM.wash?0xffffff:0x7d8c6a);
  const map=(ZM.wash||rig.tex)&&src.material&&src.material.map||null;if(map)map.colorSpace=THREE.NoColorSpace; // jefes (rig.tex): su textura tal cual
  const mat=new THREE.MeshLambertMaterial({color:0xffffff,map,emissive:new THREE.Color(ZM.glow,ZM.glow,ZM.glow),side:THREE.DoubleSide});
  const defs={};if(ZM.wash)defs.ZM_WASH='';if(rig.pal)defs.ZM_PAL='';if(rig.rigid)defs.ZM_RIGID='';else if(ZM.dqs)defs.ZM_DQS='';
  if(Object.keys(defs).length)mat.defines=defs;
  if(ZM.nw===4)defs.ZM_4='';if(Object.keys(defs).length)mat.defines=defs;
  const key='zm'+(ZM.nw===4?'4':'')+(ZM.wash?'W':'')+(map?'M':'')+(rig.pal?'P':'')+(rig.rigid?'R':ZM.dqs?'D':'')+TWm;mat.customProgramCacheKey=()=>key;
  const u=IU();
  mat.onBeforeCompile=sh=>{sh.uniforms.zmTex={value:ZM.tex};sh.uniforms.zmH={value:ZM.cap};sh.uniforms.zmAsh=u.ash;
   for(const k of['wash','edge','washPaper','washInk','washRed','redKeep','washOn'])sh.uniforms['ink_'+k]=u[k];sh.uniforms.ink_on=u.on;sh.uniforms.zmHat=ZM.hatU;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform sampler2D zmTex;uniform float zmH;\n#ifdef ZM_4\nattribute vec4 zmSeg;attribute vec4 zmW;\n#else\nattribute vec3 zmSeg;\n#endif\n\n#ifdef ZM_PAL\nattribute vec4 zmPal;varying vec4 zmPv;\n#endif\nattribute float zmBody;attribute float zmDis;varying vec3 zmP;varying float zmD;varying float zmRim;varying float zmCut;\nmat4 zmM(float s){float y=(zmBody+.5)/zmH,x=s*4.;return mat4(texture2D(zmTex,vec2((x+.5)/'+TWm+'.,y)),texture2D(zmTex,vec2((x+1.5)/'+TWm+'.,y)),texture2D(zmTex,vec2((x+2.5)/'+TWm+'.,y)),texture2D(zmTex,vec2((x+3.5)/'+TWm+'.,y)));}\n#ifdef ZM_DQS\nvec4 zmM2Q(mat3 m){float t=m[0][0]+m[1][1]+m[2][2],s;vec4 q;if(t>0.){s=sqrt(t+1.)*2.;q=vec4((m[1][2]-m[2][1])/s,(m[2][0]-m[0][2])/s,(m[0][1]-m[1][0])/s,.25*s);}else if(m[0][0]>m[1][1]&&m[0][0]>m[2][2]){s=sqrt(max(1e-6,1.+m[0][0]-m[1][1]-m[2][2]))*2.;q=vec4(.25*s,(m[1][0]+m[0][1])/s,(m[2][0]+m[0][2])/s,(m[1][2]-m[2][1])/s);}else if(m[1][1]>m[2][2]){s=sqrt(max(1e-6,1.+m[1][1]-m[0][0]-m[2][2]))*2.;q=vec4((m[1][0]+m[0][1])/s,.25*s,(m[2][1]+m[1][2])/s,(m[2][0]-m[0][2])/s);}else{s=sqrt(max(1e-6,1.+m[2][2]-m[0][0]-m[1][1]))*2.;q=vec4((m[2][0]+m[0][2])/s,(m[2][1]+m[1][2])/s,.25*s,(m[0][1]-m[1][0])/s);}return normalize(q);}\nvec4 zmQMul(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}\nvec3 zmQRot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\nmat3 zmOrtho(mat3 m){vec3 c0=normalize(m[0]);vec3 c1=normalize(m[1]-dot(m[1],c0)*c0);return mat3(c0,c1,cross(c0,c1));}\n#endif')
    .replace('#include <beginnormal_vertex>','#ifdef ZM_4\nmat4 zmA=zmM(zmSeg.x);float zmHA=zmA[3][3];zmCut=zmHA;vec3 objectNormal=normal,zmPosDQ=position;\nif(zmHA>.5){vec4 q=vec4(0.),d=vec4(0.),q0=vec4(0.);float sc=0.,wt=0.;for(int i=0;i<4;i++){float w=i==0?zmW.x:i==1?zmW.y:i==2?zmW.z:zmW.w;if(w<.002)continue;mat4 m=i==0?zmA:zmM(i==1?zmSeg.y:i==2?zmSeg.z:zmSeg.w);if(m[3][3]<.5)continue;float s=length(m[0].xyz);vec4 r=zmM2Q(mat3(m)/s);if(i==0)q0=r;else if(dot(r,q0)<0.)r=-r;d+=w*.5*zmQMul(vec4(m[3].xyz,0.),r);q+=w*r;sc+=w*s;wt+=w;}float il=inversesqrt(max(dot(q,q),1e-8));q*=il;d*=il;sc/=max(wt,1e-5);zmPosDQ=zmQRot(q,position*sc)+2.*zmQMul(d,vec4(-q.xyz,q.w)).xyz;objectNormal=normalize(zmQRot(q,normal)+1e-6);}\n#elif defined(ZM_RIGID)\nmat4 zmA=zmM(zmSeg.x);float zmHA=zmA[3][3];zmCut=zmHA;\nvec3 objectNormal=zmHA>.5?normalize(mat3(zmA)*normal+1e-6):normal;\n#else\nmat4 zmA=zmM(zmSeg.x),zmB=zmM(zmSeg.y);float zmHA=zmA[3][3],zmHB=zmB[3][3],zmWA=zmSeg.z*zmHA,zmWB=(1.-zmSeg.z)*zmHB*zmHA,zmV=zmWA+zmWB;zmCut=zmHA;\n#ifdef ZM_DQS\nvec3 zmPosDQ=position;vec3 objectNormal=normal;\nif(zmHA>.5){if(zmWB<.005){objectNormal=normalize(mat3(zmA)*normal+1e-6);zmPosDQ=(zmA*vec4(position,1.)).xyz;}else{float sA=(length(zmA[0].xyz)+length(zmA[1].xyz)+length(zmA[2].xyz))/3.,sB=(length(zmB[0].xyz)+length(zmB[1].xyz)+length(zmB[2].xyz))/3.;vec4 qA=zmM2Q(zmOrtho(mat3(zmA))),qB=zmM2Q(zmOrtho(mat3(zmB)));vec3 pA=(zmA*vec4(position,1.)).xyz,pB=(zmB*vec4(position,1.)).xyz;vec4 dA=.5*zmQMul(vec4(pA-zmQRot(qA,position*sA),0.),qA),dB=.5*zmQMul(vec4(pB-zmQRot(qB,position*sB),0.),qB);if(dot(qA,qB)<0.){qB=-qB;dB=-dB;}vec4 q=qA*zmWA+qB*zmWB,d=dA*zmWA+dB*zmWB;float il=inversesqrt(max(dot(q,q),1e-8));q*=il;d*=il;float sc=(sA*zmWA+sB*zmWB)/max(zmV,1e-5);vec3 tr=2.*zmQMul(d,vec4(-q.xyz,q.w)).xyz;zmPosDQ=zmQRot(q,position*sc)+tr;objectNormal=normalize(zmQRot(q,normal)+1e-6);}}\n#else\nvec3 objectNormal=zmHA>.5?normalize(mat3(zmA)*normal*zmWA+mat3(zmB)*normal*zmWB+1e-6):normal;\n#endif\n#endif\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(tangent.xyz);\n#endif')
    // tramo cortado: su matriz lleva [3][3]=0 y en la columna 3 un punto dentro de ESTE mismo trozo; zmCut descarta los triángulos que cruzan el corte (cero estiramientos)
    .replace('#include <begin_vertex>','zmP=position;zmD=zmDis;\n#ifdef ZM_PAL\nzmPv=zmPal;\n#endif\n#ifdef ZM_4\nvec3 transformed=zmHA<.5?zmA[3].xyz:zmPosDQ;\n#elif defined(ZM_RIGID)\nvec3 transformed=zmHA<.5?zmA[3].xyz:(zmA*vec4(position,1.)).xyz;\n#elif defined(ZM_DQS)\nvec3 transformed=zmHA<.5?zmA[3].xyz:zmPosDQ;\n#else\nvec3 transformed=zmHA<.5?zmA[3].xyz:(zmA*vec4(position,1.)*zmWA+zmB*vec4(position,1.)*zmWB).xyz/max(zmV,1e-5);\n#endif')
    // borde de la silueta (para el pincel de la aguada)
    .replace('#include <fog_vertex>','#include <fog_vertex>\nzmRim=1.-abs(dot(normalize(transformedNormal),normalize(-mvPosition.xyz)));');
   /* disuelto con borde de brasa (idea: Codrops «dissolve effect with shaders and particles»): ruido 3D fijo en la malla de reposo;
      se quita lo que queda por debajo del umbral y justo encima hay una franja incandescente (blanco-amarillo → naranja) y luego carbón.
      Arde de arriba abajo, con ruido, como papel. */
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n\n#ifdef ZM_PAL\nvarying vec4 zmPv;\n#endif\nvarying vec3 zmP;varying float zmD;varying float zmRim;varying float zmCut;uniform vec2 zmAsh;uniform float ink_on,ink_redKeep,ink_washOn,zmHat;uniform vec4 ink_wash;uniform vec3 ink_edge,ink_washPaper,ink_washInk,ink_washRed;\nfloat zmH3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat zmN3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(zmH3(i),zmH3(i+vec3(1,0,0)),f.x),mix(zmH3(i+vec3(0,1,0)),zmH3(i+vec3(1,1,0)),f.x),f.y),mix(mix(zmH3(i+vec3(0,0,1)),zmH3(i+vec3(1,0,1)),f.x),mix(zmH3(i+vec3(0,1,1)),zmH3(i+vec3(1,1,1)),f.x),f.y),f.z);}')
    /* guerrero en tinta aguada (solo el protagonista, ZM_WASH): la textura se pasa a papel/tinta según su luminosidad, con grano de pincel
       y bordes de la silueta como pincelada seca; el rojo (fajín, cintas) se conserva. Encima, el sombreado en tonos del juego. */
    .replace('#include <color_fragment>','if(zmCut<.95)discard;\n#include <color_fragment>\n#ifdef ZM_PAL\ndiffuseColor.rgb=mix(diffuseColor.rgb,zmPv.rgb,zmPv.a);\n#endif\n#ifdef ZM_WASH\nif(ink_on*ink_washOn>.5){vec3 zc=diffuseColor.rgb;float zL=dot(zc,vec3(.299,.587,.114)),zMx=max(zc.r,max(zc.g,zc.b)),zMn=min(zc.r,min(zc.g,zc.b));\n'+
     'float zRed=smoothstep(.42,.58,1.-max(zc.g,zc.b)/max(zc.r,1e-3))*smoothstep(.1,.22,zc.r)*ink_redKeep;float zg=zmN3(zmP*ink_wash.w)*.6+zmN3(zmP*ink_wash.w*2.7)*.4;\n'+
     'float zi=smoothstep(ink_wash.x,ink_wash.y,1.-zL+(zg-.5)*ink_wash.z);float ze=smoothstep(ink_edge.x,ink_edge.x+ink_edge.y,zmRim+(zg-.5)*.5)*ink_edge.z;\n'+
     'vec3 zw=mix(ink_washPaper,ink_washInk,max(zi,ze));diffuseColor.rgb=mix(zw,ink_washRed*(.55+.6*zL),zRed*(1.-ze));diffuseColor.rgb*=1.-.86*zmHat*smoothstep(.868,.905,zmP.y+(zg-.5)*.02);}\n#endif')
    .replace('#include <fog_fragment>','if(zmD>.001){float zn=.62*(.65*zmN3(zmP*9.)+.35*zmN3(zmP*23.))+.38*(1.-clamp(zmP.y/.95,0.,1.));float th=zmD*1.25-.12,e=zmAsh.x;if(zn<th)discard;float u=(zn-th)/e;\n vec3 em=u<1.?mix(vec3(1.6,1.35,.7),vec3(1.3,.32,.04),u):vec3(.55,.13,.02)*(1.-smoothstep(1.,2.2,u));float ch=1.-smoothstep(1.,3.6,u);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.07,.05,.045),ch*.92)+em*zmAsh.y;}\n#include <fog_fragment>')};
  // contorno de tinta (estilo tinta): la misma malla, solo caras traseras, en el color del contorno e inflada por la normal; usa el mismo parche (cortes y ceniza)
  const om=new THREE.MeshLambertMaterial({color:0x000000,side:THREE.BackSide});
  const odefs={};if(ZM.nw===4)odefs.ZM_4='';if(rig.rigid)odefs.ZM_RIGID='';else if(ZM.dqs)odefs.ZM_DQS='';
  if(Object.keys(odefs).length)om.defines=odefs;
  /* a pincel (31 dic 2026): el grosor sube y baja, el trazo se corta, y el casco se hunde inkLn.z metros en profundidad para que la línea no tape lo que está pegado (la mano sobre el cuerpo) */
  om.onBeforeCompile=sh=>{mat.onBeforeCompile(sh);sh.uniforms.zmOW=u.wModel;sh.uniforms.zmOC=u.outCol;sh.uniforms.inkLn=u.line;sh.uniforms.zmN=u.noise;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float zmOW;'+(window.INKS?INKS.LINE_V:'uniform vec3 inkLn;float inkW(vec3 p,float u){return 1.;}\n')).replace('#include <morphtarget_vertex>','if(zmHA>=.5)transformed+=objectNormal*zmOW*inkW(position*1.8,normalize(objectNormal).y)*'+((rig.ink||1)*1.96/ZM.K).toFixed(4)+';\n#include <morphtarget_vertex>').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 zq=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-inkLn.z,1.);gl_Position.z=zq.z/zq.w*gl_Position.w;}');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 zmOC,inkLn;uniform sampler2D zmN;').replace('#include <fog_fragment>','if(inkLn.y>.001){vec4 zk=texture2D(zmN,vec2(zmP.x+zmP.z,zmP.y*.8)*2.6);if(zk.b*.65+zk.g*.35<inkLn.y*.72)discard;}gl_FragColor.rgb=zmD>.001?gl_FragColor.rgb:zmOC;\n#include <fog_fragment>')};
  if(cfg.cast){const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});if(Object.keys(odefs).length)dm.defines=Object.assign({},odefs);
   dm.onBeforeCompile=sh=>{const f=sh.fragmentShader;sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','').replace('#include <begin_vertex>','#include <beginnormal_vertex>\n#include <begin_vertex>');mat.onBeforeCompile(sh);sh.fragmentShader=f};
   dm.customProgramCacheKey=()=>key+'Sh'+ZM.K;ZM.dm=dm}
  if(rig.tex||rig.pal){om.polygonOffset=true;om.polygonOffsetFactor=2;om.polygonOffsetUnits=40} // jefes: el contorno se dibuja un poco más atrás para que no asome por las plumas finas
  om.customProgramCacheKey=()=>key+'Out'+ZM.K+(rig.ink||'');
  /* silueta a través de los muros (10 dic 2026, cfg.xray): la misma malla, solo donde algo la tapa (depthFunc Greater), en rojo tinta con borde brillante.
     La profundidad se adelanta 0,5 m para que el cuerpo no se vea «a través» de sí mismo (brazo detrás del torso) */
  if(cfg.xray){const xm=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,depthFunc:THREE.GreaterDepth});if(Object.keys(odefs).length)xm.defines=Object.assign({},odefs);
   xm.onBeforeCompile=sh=>{mat.onBeforeCompile(sh);sh.uniforms.zmXA=ZM.xrayU;sh.uniforms.zmXZ=ZM.xrayZ;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float zmXZ;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 zq=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+zmXZ,1.);gl_Position.z=zq.z/zq.w*gl_Position.w;}');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float zmXA;').replace('#include <fog_fragment>','{float fr=1.-abs(dot(normalize(normal),normalize(vViewPosition)));fr*=fr;float zh=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float za=(.38+.6*fr)*zmXA;if(zmD>.001||zh>.72+.28*fr)za=0.;gl_FragColor=vec4(mix(vec3(.42,.02,.05),vec3(1.,.32,.3),fr),za);}\n#include <fog_fragment>')};
   xm.customProgramCacheKey=()=>key+'X'+ZM.K;ZM.xm=xm}
  ZM.mat=mat;ZM.om=om;const P0=mkPart(g,scene);ZM.mesh=P0.mesh;ZM.outline=P0.outline;ZM.dis=P0.dis;
  ZM.map=map;ZM.setRig((fix&&fix.RJ)||rig.RJ,Object.assign({},rig.root,fix&&fix.root||{}));
  ZM.ready=true;
  // LOD: se cargan después, en orden; mientras no estén, todo se dibuja con el LOD0. Los pesos pintados a mano (fix.w) son solo del LOD0.
  if(lods)(async()=>{for(const u of lods){try{const r=await readGeo(u.split('?')[0]),mal=misfit(r.seg);if(mal)throw new Error(mal);setPal(r.g,rig,r.palI);r.g.deleteAttribute('color');r.g.setAttribute('zmSeg',new THREE.BufferAttribute(r.seg,3));mkPart(r.g,scene)}
   catch(e){console.warn('[zmodel] LOD no cargado',u,e);break}}})();
  return true
 }catch(e){ZM.failed=true;console.warn('[zmodel] no se pudo cargar',url,e);return false}
};
// punto de referencia para elegir LOD (cada fotograma, antes de añadir cuerpos)
ZM.lodAt=function(x,z,k){ZM.lodOn=true;ZM.lx=x;ZM.lz=z;ZM.lodS=k||1};
ZM.setRig=function(RJ,root){root=root||{};ZM.RJ=RJ.map(v=>new THREE.Vector3(...v));ZM.roots=SG.map(([a,b,par])=>par&&root[segKey(a,b)]?new THREE.Vector3(...root[segKey(a,b)]):null)};
ZM.SEGS=SEGS;ZM.TW=TW;ZM.FIXKEY=FIXKEY;
ZM.begin=function(){ZM.n=0;for(const P of ZM.parts)P.n=0;ZM.lodN[0]=ZM.lodN[1]=ZM.lodN[2]=0};
/* añade un cuerpo: J = 12 puntos en el mundo, yaw = hacia dónde mira, s = escala, vis = Set de tramos visibles (null = todos), col = THREE.Color, dis = ceniza 0..1,
   lod = forzar un nivel (si no, por distancia a ZM.lodAt), o = datos para el esqueleto de huesos (ver addSkel) */
ZM.add=function(J,yaw,s,vis,col,dis,lod,o){if(!ZM.ready||ZM.n>=ZM.cap)return false;
 for(let i=0;i<NJ;i++){const j=J[i];if(!j||j[0]!==j[0]){const b=J[CEN]&&J[CEN][0]===J[CEN][0]?J[CEN]:null;if(!b)return false;J=J.map(x=>x&&x[0]===x[0]?x:b);break}}
 const row=ZM.n++,k=ZM.K*(s||1),RJ=ZM.RJ,D=ZM.data;_qy.setFromAxisAngle(YAX,yaw||0);
 if(ZM.skel)addSkel(row,J,yaw||0,s||1,vis,o);else{
 let vcx=0,vcy=0,vcz=0,vcn=0;
 if(vis){VISJ.fill(0,0,NJ);for(let si=0;si<NSm;si++){const [a,b]=SG[si];if(vis.has(segKey(a,b))){if(!VISJ[a]){VISJ[a]=1;vcx+=J[a][0];vcy+=J[a][1];vcz+=J[a][2];vcn++}if(!VISJ[b]){VISJ[b]=1;vcx+=J[b][0];vcy+=J[b][1];vcz+=J[b][2];vcn++}}}if(vcn){vcx/=vcn;vcy/=vcn;vcz/=vcn}else{vcx=J[CEN][0];vcy=J[CEN][1];vcz=J[CEN][2]}}
 for(let si=0;si<NSm;si++){const [a,b,par]=SG[si],off=(row*TWm+si*4)*4;
  if(vis&&!vis.has(segKey(a,b))){const q=VISJ[a]?J[a]:VISJ[b]?J[b]:null;D.fill(0,off,off+16);D[off+12]=q?q[0]:vcx;D[off+13]=q?q[1]:vcy;D[off+14]=q?q[2]:vcz;continue}
  let ra,anchor;
  if(par&&(!vis||vis.has(segKey(par[0],par[1])))){const pq=PQm[par[0]*NJ+par[1]];segRot(pq,RJ[par[0]],RJ[par[1]],J[par[0]],J[par[1]]);
   ra=ZM.roots[si];anchor=_c.copy(ra).sub(RJ[par[0]]).applyQuaternion(pq).multiplyScalar(k);anchor.x+=J[par[0]][0];anchor.y+=J[par[0]][1];anchor.z+=J[par[0]][2]}
  else{anchor=_c.set(J[a][0],J[a][1],J[a][2]);ra=RJ[a]}
  if(SG===SEGS&&!vis&&(si===3||si===5||si===7||si===9))_limA[(si-3)>>1].copy(anchor);
  _a.subVectors(RJ[b],ra).applyQuaternion(_qy);const l0=_a.length()||1e-4;_a.multiplyScalar(1/l0);
  _d.set(J[b][0]-anchor.x,J[b][1]-anchor.y,J[b][2]-anchor.z);const l1=_d.length()||1e-4;_d.multiplyScalar(1/l1);
  _q.setFromUnitVectors(_a,_d).multiply(_qy);
  // estabiliza el giro (roll) de brazos y piernas usando el plano hombro-codo-mano / cadera-rodilla-pie (sin efecto caramelo)
  if(SG===SEGS&&!vis){const pl=POLE_LIMB[si];if(pl){
   const j0=_limA[pl[0]],j1=J[pl[1]],j2=J[pl[2]];
   _u.set(j1[0]-(j0.x+j2[0])*.5,j1[1]-(j0.y+j2[1])*.5,j1[2]-(j0.z+j2[2])*.5);
   const bend=_u.length();
   if(bend>.025){
    _u.addScaledVector(_d,-_u.dot(_d));const ul=_u.length();
    if(ul>.02){_u.multiplyScalar(1/ul);
     _v.set(pl[3],pl[4],pl[5]).applyQuaternion(_q);_v.addScaledVector(_d,-_v.dot(_d));const vl=_v.length();
     if(vl>.02){_v.multiplyScalar(1/vl);_w.crossVectors(_v,_u);const ang=Math.atan2(_w.dot(_d),Math.max(-1,Math.min(1,_v.dot(_u))));
      const blend=Math.min(1,(bend-.025)/.12)*.88;_qt.setFromAxisAngle(_d,ang*blend);_q.premultiply(_qt)}}}}}
  // 'up' del rig: un tercer punto (o la flecha entre dos, [punta, origen]) fija el giro del tramo sobre sí mismo (caparazones, garras, cabezas, manos)
  const tw=ZM.ups&&ZM.ups[si];if(tw!=null){if(tw.length){const p=J[tw[0]],q=J[tw[1]];_u.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);_v.subVectors(RJ[tw[0]],RJ[tw[1]])}else{_u.set(J[tw][0]-anchor.x,J[tw][1]-anchor.y,J[tw][2]-anchor.z);_v.subVectors(RJ[tw],ra)}
   _u.addScaledVector(_d,-_u.dot(_d));_v.applyQuaternion(_q);_v.addScaledVector(_d,-_v.dot(_d));
   if(_u.lengthSq()>1e-8&&_v.lengthSq()>1e-8){_w.crossVectors(_v,_u);_qt.setFromAxisAngle(_d,Math.atan2(_w.dot(_d),_v.dot(_u)));_q.premultiply(_qt)}}
  const f=Math.min(ZM.smax,Math.max(ZM.smin,l1/(l0*k)));
  // matriz = T(anclaje) · estirado a lo largo del tramo · R · S(k) · T(-anclaje de reposo)
  _m.compose(_z,_q,_k.set(k,k,k));_t.makeTranslation(-ra.x,-ra.y,-ra.z);_m.multiply(_t);
  if(Math.abs(f-1)>.02){const u=_d,g=f-1;_s.set(1+g*u.x*u.x,g*u.x*u.y,g*u.x*u.z,0,g*u.y*u.x,1+g*u.y*u.y,g*u.y*u.z,0,g*u.z*u.x,g*u.z*u.y,1+g*u.z*u.z,0,0,0,0,1);_m.premultiply(_s)}
  const e=_m.elements;e[12]+=anchor.x;e[13]+=anchor.y;e[14]+=anchor.z;D.set(e,off)}}
 const np=ZM.parts.length;let L=0;
 if(lod!=null)L=lod;else if(np>1&&ZM.lodOn){const dx=J[CEN][0]-ZM.lx,dz=J[CEN][2]-ZM.lz,d=Math.sqrt(dx*dx+dz*dz)/((s||1)*ZM.lodS);L=d<ZM.lodD[0]?0:d<ZM.lodD[1]?1:2}
 if(L>np-1)L=np-1;const P=ZM.parts[L],i=P.n++;ZM.lodN[L]++;
 P.body.array[i]=row;P.mesh.setColorAt(i,col||ZM.base);P.dis.array[i]=dis||0;return true};
/* protagonista (rig.skel): 22 huesos de Mixamo de largo fijo, colocados por SRRIG.solve a partir de los 12 puntos. o = { ref, wT, wA, wL, tw, live, blade }:
   la pose de la animación y cuánto manda en cada parte (index.html, roninOpt); sin o, solo los puntos (editor, taller de modelos). vis: cuerpo suelto */
const _bm=new THREE.Matrix4(),_bt=new THREE.Matrix4(),_bq=Q(),_ba=Q(),_bp=V(),_bx=new THREE.Vector3(1,0,0),_bx2=new THREE.Vector3();
function addSkel(row,J,yaw,s,vis,o){const K=ZM.skel,D=ZM.data,O=J[3],c=Math.cos(yaw),sn=Math.sin(yaw),M=[];
 for(let i=0;i<12;i++){const x=(J[i][0]-O[0])/s,y=(J[i][1]-O[1])/s,z=(J[i][2]-O[2])/s;M[i]=[c*x-sn*z,y,sn*x+c*z]}
 /* voltereta (o.flip, radianes): los puntos llegan ya girados; se deshace el giro, se coloca el cuerpo y se gira entero */
 const th=o&&o.flip||0;if(th){const ct=Math.cos(th),st=Math.sin(th);for(const p of M){const y=p[1],z=p[2];p[1]=y*ct+z*st;p[2]=z*ct-y*st}}
 /* cuerpo tumbado en la pared (o.rot = [ejeX, ejeZ, ángulo]): lo mismo con un eje horizontal cualquiera */
 const rt=o&&o.rot;if(rt){_bx2.set(rt[0],0,rt[1]);_ba.setFromAxisAngle(_bx2,-rt[2]);for(const p of M){_bp.set(p[0],p[1],p[2]).applyQuaternion(_ba);p[0]=_bp.x;p[1]=_bp.y;p[2]=_bp.z}}
 const S=SRRIG.solve(K,M,o||(vis?{live:false}:null),ZM.sol),G=S.G;ZM.miss=S.miss;_qy.setFromAxisAngle(YAX,yaw);if(th)_qy.multiply(_ba.setFromAxisAngle(_bx,th));if(rt)_qy.multiply(_ba.setFromAxisAngle(_bx2,rt[2]));
 /* huesos de ayuda: la gravedad se pasa al espacio del cuerpo (tumbado en la pared, cae hacia el suelo de verdad) */
 const NB=SRRIG.NB;let X=null;if(K.help){_bp.set(0,-1,0).applyQuaternion(_ba.copy(_qy).invert());X=SRRIG.helpers(K,S,[_bp.x,_bp.y,_bp.z],o&&o.lag,ZM.hlp||(ZM.hlp=[]))}
 for(let b=0;b<NSm;b++){const x=b>=NB?b-NB:-1,off=(row*TWm+b*4)*4,p=x<0?S.pos[b]:X[x].p,h=x<0?K.meshHead[b]:K.help[x].head,A=x<0?K.A[b]:K.help[x].A;
  _bp.set(p[0],p[1],p[2]).multiplyScalar(s).applyQuaternion(_qy);_bp.x+=O[0];_bp.y+=O[1];_bp.z+=O[2];
  if(vis&&!vis.has(segKey(SG[b][0],SG[b][1]))){D.fill(0,off,off+16);D[off+12]=_bp.x;D[off+13]=_bp.y;D[off+14]=_bp.z;continue}
  if(x<0)_bq.set(G[b*4],G[b*4+1],G[b*4+2],G[b*4+3]);else _bq.set(...X[x].q);_bq.premultiply(_qy).multiply(_ba.set(A[0],A[1],A[2],A[3]));_bm.compose(_bp,_bq,_k.setScalar(ZM.K*s));_bm.multiply(_bt.makeTranslation(-h[0],-h[1],-h[2]));D.set(_bm.elements,off)}}
ZM.end=function(){if(!ZM.ready)return;
 const gl=ZM.ink?(ZM.wash?0:(window.INKS?INKS.v.eGlow:.015)):ZM.glow;ZM.mat.emissive.setScalar(gl);ZM.tex.needsUpdate=true;
 for(const P of ZM.parts){P.mesh.count=P.n;P.mesh.visible=P.n>0;P.outline.count=P.n;P.outline.visible=ZM.ink&&P.n>0;if(P.xray){P.xray.count=P.n;P.xray.visible=ZM.xrayU.value>.01&&P.n>0}
  if(P.n){P.mesh.instanceColor.needsUpdate=true;P.dis.needsUpdate=true;P.body.needsUpdate=true}}};
ZM.segKey=segKey;
return ZM}
function segRot(out,ra,rb,ja,jb){_a.subVectors(rb,ra).applyQuaternion(_qy);const l0=_a.length();if(l0<1e-6){out.copy(_qy);return}_a.multiplyScalar(1/l0);
 _b.set(jb[0]-ja[0],jb[1]-ja[1],jb[2]-ja[2]);const l1=_b.length();if(l1<1e-6){out.copy(_qy);return}_b.multiplyScalar(1/l1);
 out.setFromUnitVectors(_a,_b).multiply(_qy)}
window.ZM=mk({cap:120,glow:.12});
window.ZMP=mk({xray:true,cast:true,cap:8,glow:0,wash:true,dqs:true,smin:.86,smax:1.15});
window.ZMO=mk({cap:24,glow:.12});
window.ZMK=mk({cap:2,glow:0}); // Karura (karura.glb, esqueleto propio de 21 tramos, con textura)
window.ZMG=mk({cap:2,glow:0}); // Ō-oni (ooni.glb, esqueleto propio, con textura)
window.ZMC=mk({cap:16,glow:.1}); // kappa (kappa.glb) y tengu (tengu.glb, humano + 2 alas de 2 tramos): paleta por piezas
window.ZMT=mk({cap:16,glow:.1});
window.ZMW=mk({cap:12,glow:.1}); // lobo 狼 (okami.glb, cuadrúpedo de 24 puntos y 17 tramos, paleta: cuerda y ojos rojos, shide)
window.ZMB=mk({cap:2,glow:.05}); // kanabō del Ō-oni (kanabo.glb, un tramo mano→punta, color hierro) // onis (oni.glb, LOD oni_lod1/oni_lod2): ZMO.load('models/oni.glb',scene,['models/oni_lod1.glb','models/oni_lod2.glb'])
window.mkZM=mk;
})();
