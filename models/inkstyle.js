(globalThis.SRV||(globalThis.SRV={}))["models/inkstyle.js"]="2a102603";
/* Stick Rōnin · ajustes del estilo tinta 墨 (blanco, negro y rojo), compartidos por el juego y el editor.
   Cada ajuste: [clave, grupo, etiqueta, tipo ('color' | 'num' | 'bool'), valor por defecto, mín, máx, paso].
   Se guardan en localStorage 'stickronin_ink' (solo lo que difiere del valor por defecto): el editor y el juego comparten
   ese almacenamiento si se abren desde el mismo sitio (GitHub Pages, githack o localhost), así que lo que ajustes en el
   editor se ve en el juego. Para dejarlo fijo para todos, copiar el JSON del editor en los valores por defecto de aquí.
   Guía del estilo: 02-DOCS/wiki/arte/estilo-visual.md */
(function(){
const DEF=[
 ['paper','Paleta','Papel: fondo y niebla','color','#e8e1d4'],
 ['ground','Paleta','Suelo','color','#d9d0c0'],
 ['tiles','Paleta','Rejilla del suelo','color','#b1a796'],
 ['side','Paleta','Edificios: paredes','color','#2e2a28'],
 ['top','Paleta','Edificios: techos','color','#77706a'],
 ['pag','Paleta','Pagodas lejanas (aguada)','color','#a59d92'],
 ['sun','Paleta','Sol','color','#c8102e'],
 ['fogNear','Paleta','Niebla: empieza (m)','num',16,0,60,1],
 ['fogFar','Paleta','Niebla: tapa del todo (m)','num',62,10,150,1],
 ['hemi','Luz','Luz de cielo','num',.95,0,2,.01],
 ['sunI','Luz','Luz del sol','num',.8,0,2,.01],
 ['tShadow','Tonos','Tono de sombra','num',.5,0,1.5,.01],
 ['tMid','Tonos','Tono medio','num',.8,0,1.5,.01],
 ['tLight','Tonos','Tono iluminado','num',1.05,0,1.8,.01],
 ['th1','Tonos','Corte sombra → medio','num',.85,0,2,.01],
 ['th2','Tonos','Corte medio → luz','num',1.25,0,2.5,.01],
 ['soft','Tonos','Suavidad de los cortes','num',.03,.001,.4,.001],
 ['turb','Aguada','Borde que sangra','num',.6,0,1.5,.01],
 ['wet','Aguada','Papel mojado (bordes difusos)','num',.5,0,.8,.01],
 ['pool','Aguada','Tinta acumulada en los bordes','num',.3,0,.8,.01],
 ['hair','Aguada','Pelos del pincel','num',.5,0,1.5,.01],
 ['gran','Aguada','Grano del papel','num',.3,0,1,.01],
 ['outCol','Contorno','Color del contorno','color','#0e0c0b'],
 ['wSticks','Contorno','Grosor en palos','num',.02,0,.08,.001],
 ['wModel','Contorno','Grosor en modelos','num',.026,0,.1,.001],
 ['wVar','Contorno','Pincel: grueso y fino','num',.8,0,1,.01],
 ['wDry','Contorno','Pincel: trazo que se corta','num',.4,0,1,.01],
 ['wBack','Contorno','No pintar sobre lo que está pegado (m)','num',.12,0,.4,.01],
 ['eBase','Enemigos','Oscuridad de los zombis','num',.11,0,.6,.005],
 ['eVar','Enemigos','Variedad de tono entre zombis','num',.3,0,.8,.01],
 ['eGlow','Enemigos','Brillo propio de los zombis','num',.12,0,.3,.005],
 ['washOn','Protagonista','Tinta aguada en el protagonista','bool',true],
 ['washPaper','Protagonista','Papel (zonas claras)','color','#efe9df'],
 ['washInk','Protagonista','Tinta (zonas oscuras)','color','#141210'],
 ['washLo','Protagonista','Contraste: empieza la tinta','num',.38,0,1,.01],
 ['washHi','Protagonista','Contraste: tinta plena','num',.82,0,1.5,.01],
 ['grain','Protagonista','Grano del pincel','num',.35,0,1.5,.01],
 ['grainScale','Protagonista','Tamaño del grano','num',40,2,160,1],
 ['edge','Protagonista','Borde a pincel: dónde empieza','num',.72,0,1,.01],
 ['edgeSoft','Protagonista','Borde a pincel: suavidad','num',.3,.01,1,.01],
 ['edgeStr','Protagonista','Borde a pincel: fuerza','num',.85,0,1,.01],
 ['redKeep','Protagonista','Conservar el rojo (fajín)','num',1,0,1,.01],
 ['washRed','Protagonista','Rojo del protagonista','color','#b5121f'],
 ['ashEdge','Ceniza','Ancho del borde de brasa','num',.055,.005,.3,.005],
 ['ashGlow','Ceniza','Brillo de la brasa','num',1,0,3,.05]
];
const KEY='stickronin_ink',V3=()=>new THREE.Vector3(),C=()=>new THREE.Color();
const INKS={DEF,v:{},u:{
 on:{value:0},               // estilo tinta encendido (lo pone el juego / el editor)
 tones:{value:V3()},th:{value:V3()},
 lo:{value:new THREE.Vector3(1,1,1)},hi:{value:new THREE.Vector3(1,1,1)}, // color de la sombra y de la luz (1,1,1 = neutro): los 3 tonos solo miran la fuerza de la luz, así que la hora del día se pinta aquí. Lo pone el mapa (cerLook en index.html)
 q:{value:2}, // 2 = todo · 1 = sin grano de papel (calidad media; y en las gafas, donde iría pegado a la pantalla) · 0 = calidad mínima, sin leer la textura
 wet:{value:new THREE.Vector4()},gran:{value:0},line:{value:V3()},noise:{value:null},
 wSticks:{value:0},wModel:{value:0},outCol:{value:C()},
 wash:{value:new THREE.Vector4()},edge:{value:V3()},washPaper:{value:C()},washInk:{value:C()},washRed:{value:C()},redKeep:{value:1},washOn:{value:1},
 ash:{value:new THREE.Vector2()}
},listeners:[]};
const dflt=()=>{const o={};for(const d of DEF)o[d[0]]=d[4];return o};
function load(){INKS.v=dflt();try{Object.assign(INKS.v,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(_){}}
INKS.sync=function(){const v=INKS.v,u=INKS.u;
 u.tones.value.set(v.tShadow,v.tMid,v.tLight);u.th.value.set(v.th1,v.th2,v.soft);u.wet.value.set(v.turb,v.wet,v.pool,v.hair);u.gran.value=v.gran;u.line.value.set(v.wVar,v.wDry,v.wBack);
 u.wSticks.value=v.wSticks;u.wModel.value=v.wModel;u.outCol.value.set(v.outCol);
 u.wash.value.set(v.washLo,v.washHi,v.grain,v.grainScale);u.edge.value.set(v.edge,v.edgeSoft,v.edgeStr);
 u.washPaper.value.set(v.washPaper);u.washInk.value.set(v.washInk);u.washRed.value.set(v.washRed);u.redKeep.value=v.redKeep;u.washOn.value=v.washOn?1:0;
 u.ash.value.set(v.ashEdge,v.ashGlow);
 for(const f of INKS.listeners)try{f(v)}catch(e){console.warn(e)}};
INKS.save=function(){const d=dflt(),o={};for(const k in INKS.v)if(INKS.v[k]!==d[k])o[k]=INKS.v[k];try{Object.keys(o).length?localStorage.setItem(KEY,JSON.stringify(o)):localStorage.removeItem(KEY)}catch(_){}};
INKS.set=function(k,val){INKS.v[k]=val;INKS.sync();INKS.save()};
INKS.reset=function(){INKS.v=dflt();INKS.sync();INKS.save()};
INKS.json=function(){const d=dflt(),o={};for(const k in INKS.v)if(INKS.v[k]!==d[k])o[k]=INKS.v[k];return JSON.stringify(o)};
INKS.onChange=f=>{INKS.listeners.push(f)};
/* ruido de la tinta (256×256, se repite): r = manchas grandes · g = manchas finas · b = pelos del pincel (largos en v) · a = valles del papel */
INKS.makeNoise=function(N){N=N||256;const L=(cx,cy,seed)=>{const g=new Float32Array(cx*cy);let r=seed;for(let i=0;i<g.length;i++){r=r*16807%2147483647;g[i]=r/2147483647}
  return(x,y)=>{const u=x/N*cx,v=y/N*cy,a=u|0,b=v|0;let f=u-a,h=v-b;f=f*f*(3-2*f);h=h*h*(3-2*h);const G=(i,j)=>g[j%cy*cx+i%cx];return(G(a,b)*(1-f)+G(a+1,b)*f)*(1-h)+(G(a,b+1)*(1-f)+G(a+1,b+1)*f)*h}};
 const A=[L(4,4,11),L(8,8,23),L(16,16,37)],B=[L(16,16,41),L(32,32,53),L(64,64,67)],H=[L(64,4,71),L(128,8,83)],P=[L(64,64,97),L(128,128,113)],d=new Uint8Array(N*N*4),c=v=>Math.max(0,Math.min(255,v*255));
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i+=4){d[i]=c((A[0](x,y)*.5+A[1](x,y)*.3+A[2](x,y)*.2-.5)*1.5+.5);d[i+1]=c((B[0](x,y)*.45+B[1](x,y)*.35+B[2](x,y)*.2-.5)*1.5+.5);d[i+2]=c((H[0](x,y)*.6+H[1](x,y)*.4-.5)*1.4+.5);d[i+3]=c((P[0](x,y)*.5+P[1](x,y)*.5-.5)*1.4+.5)}
 const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;if(THREE.NoColorSpace!==undefined)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t};
INKS.u.noise.value=INKS.makeNoise();
/* AGUADA (31 dic 2026; antes, 3 tonos planos con corte nítido): cuánta tinta lleva cada punto según la luz li (1 = luz de cielo normal).
   Tres aguadas superpuestas (sombra, medio, luz). En cada frontera: el borde baila con las manchas y los pelos del pincel, unas zonas están mojadas (borde difuso)
   y otras secas (borde limpio, con el pigmento acumulado por dentro), y el grano del papel asoma donde hay tinta. Con turb, wet, pool, hair y gran a 0 sale el corte de antes.
   P = punto en metros: en los cuerpos, el de la malla en reposo (la mancha va pegada a la piel); en lo demás, el del mundo. */
INKS.GLSL='uniform float inkOn,inkQ,inkGr;uniform vec3 inkTones,inkTh,inkLo,inkHi;uniform vec4 inkWet;uniform sampler2D inkN;\n'+
 'vec2 inkWash(float li,vec3 P){float s=inkTh.z,pl=0.,gr=0.;if(inkQ>.5){vec2 uv=P.xz*.19+P.y*vec2(.11,.23);vec4 a=texture2D(inkN,uv),b=texture2D(inkN,uv*3.3+.37);float h=texture2D(inkN,vec2(P.x+P.z*.8,P.y*.5+P.z*.3)*.9).b;'+
 'li+=((a.r-.5)*.5+(b.r-.5)*.35+(b.g-.5)*.25)*inkWet.x+(h-.5)*.3*inkWet.w;s+=inkWet.y*smoothstep(.35,.75,a.g*.5+b.r*.5);pl=inkWet.z*(1.-smoothstep(.1,.3,s));'+
 'if(inkQ>1.5)gr=(texture2D(inkN,gl_FragCoord.xy/210.).a-.5)*inkGr;}'+
 'float e1=smoothstep(inkTh.x-s,inkTh.x+s,li),e2=smoothstep(inkTh.y-s,inkTh.y+s,li),q=mix(mix(inkTones.x,inkTones.y,e1),inkTones.z,e2);'+
 'float d1=(inkTh.x-li)/.09,d2=(inkTh.y-li)/.09;q*=1.-pl*max(step(0.,d1)*exp(-d1*1.6),.6*step(0.,d2)*exp(-d2*1.6));'+
 'q*=1.+gr*(1.15-.75*e2);return vec2(q,smoothstep(inkTh.x-s,inkTh.y+s,li));}\n';
INKS.uniforms=function(sh){const u=INKS.u;Object.assign(sh.uniforms,{inkOn:u.on,inkQ:u.q,inkGr:u.gran,inkTones:u.tones,inkTh:u.th,inkLo:u.lo,inkHi:u.hi,inkWet:u.wet,inkN:u.noise})};
/* para cualquier MeshLambertMaterial (lo usan el juego y shaders.html): se inyecta tras calcular la luz. Uniforms compartidos: encender o ajustar no recompila */
INKS.patch=function(m){if(!m||m.__ink||!m.isMeshLambertMaterial)return;m.__ink=1;const ob=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=function(sh,r){ob.call(this,sh,r);INKS.uniforms(sh);if(sh.fragmentShader.indexOf('inkOn')>=0)return;
  const body=sh.fragmentShader.indexOf('varying vec3 zmP;')>=0,P=body?'zmP*1.8':'vInkP';
  if(!body){sh.vertexShader='varying vec3 vInkP;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 iw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\niw=instanceMatrix*iw;\n#endif\nvInkP=(modelMatrix*iw).xyz;}')}
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+(body?'':'varying vec3 vInkP;')+INKS.GLSL).replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+
  'if(inkOn>.5){vec3 lt=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(BRDF_Lambert(diffuseColor.rgb),vec3(1e-4));'+
  'vec2 iq=inkWash(dot(lt,vec3(.299,.587,.114))/PI,'+P+');reflectedLight.directDiffuse=diffuseColor.rgb*iq.x*mix(inkLo,inkHi,iq.y);reflectedLight.indirectDiffuse=vec3(0.);}')};
 m.customProgramCacheKey=()=>key+'|ink';m.needsUpdate=true};
/* contorno a pincel del «casco invertido»: ancho por punto (más grueso por debajo, donde cae la sombra, y con presión que sube y baja) y trazo que se corta */
INKS.LINE_V='uniform vec3 inkLn;float inkW(vec3 p,float up){float n=.5+.5*sin(p.x*21.+p.y*13.+1.8*sin(p.z*17.+p.y*7.));return mix(1.,(.2+1.25*n)*mix(1.35,.6,up*.5+.5),inkLn.x);}\n';
INKS.scan=function(scene){scene.traverse(o=>{const m=o.material;if(Array.isArray(m))m.forEach(INKS.patch);else INKS.patch(m)})};
// zombi en tinta: gris que conserva un poco la luminosidad de su color (eBase, eVar)
INKS.tone=function(c,out){const v=INKS.v,l=c.r*.3+c.g*.59+c.b*.11,b=v.eBase,k=v.eVar;return out.setRGB(b+k*l,b*.93+k*.9*l,b*.87+k*.85*l)};
// otra pestaña (el editor) cambió los ajustes: se ven al momento
window.addEventListener('storage',e=>{if(e.key===KEY){load();INKS.sync()}});
load();INKS.sync();window.INKS=INKS;
})();
