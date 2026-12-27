/* Daño por segundo del ataque básico, sin bendiciones, contra uno y contra un grupo de 8 quietos que no mueren. Común Normal y Legendaria Letal.
   Uso: node tools/equilibrio/basicos.mjs ofuda,katana,maza   ·   con «rarezas» detrás, las cuatro rarezas sin afilar y, en las de disparo, a 3, 5 y 9 m   (ficha 02-DOCS/wiki/ftd/ofuda-equilibrio.md) */
import { open } from '../../tests/e2e/editor-page.mjs';
const ws=(process.argv[2]||'ofuda,katana,maza').split(','),O=await open(),p=await O.page('index.html',{viewport:{width:320,height:240}});
await p.ev(`window.requestAnimationFrame=()=>0;startGame();return SRINK.textures().load`);
await p.ev(`kgHide();draw=()=>{};window.__calm=()=>{waveQueue=1;waveBreak=0;waveSpawnT=yokaiT=spiderT=raidT=1e9;state='play';LOOT.length=MENAS.length=0;if(window.EP)EP.length=0};
window.__set=(w,r,a,ka)=>{resetGame();state='play';const it=genWeapon(w,r);it.afi=a;RUN.wpn=[it,genWeapon(w==='yumi'?'katana':'yumi')];wIdx=0;RUN.kg.slots=ka?{kiri:{ka,lv:1}}:{};RUN.kg.fus={};wave=8;refreshSM();P.x=0;P.z=-2;P.y=groundAt(0,30,-2);P.yaw=P.ryaw=P.heading=0;pad.lx=pad.ly=0;input.atkH=false;held.atk=false;P.inv=9;for(let i=0;i<30;i++){__calm();P.inv=9;zs.length=0;step()}zs.length=0;PROJ.length=0};
window.__z=(x,z,hp)=>{addZombie(P.x+x,P.y,P.z+z);const e=zs[zs.length-1];e.rise=e.spawnT=0;e.zt=null;e.champ=null;e.yr=e.yrMax=0;e.hp=e.maxhp=hp;e.__p=[e.x,e.z];return e};
window.__atk=(w,i)=>{if(w==='shuriken'){held.atk=true;input.atkH=true;if(i<2)press('atk')}else if(i%5===0)press('atk')};
/* daño por segundo, 12 s; los blancos no se mueven ni mueren */
window.__dps=(w,r,a,ka,S)=>{__set(w,r,a,ka);const L=S.map(([x,z])=>__z(x,z,1e6));for(let i=0;i<720;i++){__calm();P.inv=9;P.hp=P.hpMax;P.x=0;P.z=-2;P.vx=P.vz=0;__atk(w,i);step();for(const e of L){e.x=e.__p[0];e.z=e.__p[1];e.vx=e.vz=0;e.alive=true;if(!zs.includes(e))zs.push(e)}zs=zs.filter(e=>L.includes(e))}held.atk=false;return L.reduce((s,e)=>s+1e6-e.hp,0)/12*10};`);
const T={uno:'[[0,W]]',grupo:'[[0,W],[.7,W+.2],[-.7,W+.2],[.3,W+.9],[-.4,W+.9],[1,W+1],[-1.1,W+1],[0,W+1.6]]'};
for(const w of ws){const far=/ofuda|yumi|tanegashima|shuriken/.test(w),W=far?5:1.4,o={},all=process.argv[3]==='rarezas';
 for(const D of all&&far?[3,5,9]:[W])for(const[n,r,a]of all?[['com',0,1],['rara',1,1],['épica',2,1],['leg',3,1]]:[['com',0,1],['leg',3,4]])for(const k in T)o[(all?D+' m ':'')+n+' '+k]=Math.round(await p.ev(`return __dps('${w}',${r},${a},null,${T[k].replaceAll('W',D)})`));
 console.log(w,JSON.stringify(o),await p.ev('return window.__errs.n'))}
await O.close();
