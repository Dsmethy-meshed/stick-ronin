import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { parseAst } from 'rollup/parseAst';

/* Pruebas de equilibrio de la 2.ª Campaña (c2-2 y c2-3): se sacan las tablas y funciones de index.html
   y se ejecutan con lo mínimo simulado. Cada una falla con el código anterior. */
const html = fs.readFileSync(process.env.C2_INDEX || 'index.html', 'utf8');
let js = '';
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) if (m[1].length > js.length) js = m[1];
const ast = parseAst(js);
const src = new Map();
/* el código del juego va dentro de un bloque con nombre: juego:{…} */
const block = ast.body.length === 1 && (ast.body[0].type === 'LabeledStatement' ? ast.body[0].body : ast.body[0]);
const top = block && block.type === 'BlockStatement' ? block.body : ast.body;
for (const n of top) {
  if (n.type === 'FunctionDeclaration') src.set(n.id.name, js.slice(n.start, n.end));
  else if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id.name) src.set(d.id.name, js.slice(n.start, n.end));
}
/* evalúa las piezas pedidas y devuelve lo que se pide; deps = código extra para simular lo demás */
function load(names, ret, deps = '') {
  const code = deps + '\n' + [...new Set(names.map((n) => { if (!src.has(n)) throw new Error('falta ' + n); return src.get(n); }))].join('\n') + `\nreturn {${ret}}`;
  return new Function(code)();
}

describe('c2-2 armas', () => {
  it('nitō, tekkō y tanegashima rendimiento nuevo', () => {
    const { WBASE, SHOTSLOW } = load(['WBASE', 'SHOTSLOW'], 'WBASE,SHOTSLOW');
    expect(WBASE.nito).toBe(0.92);
    expect(WBASE.tekko).toBe(1.12);
    expect(SHOTSLOW.tanegashima).toBe(0.52);
    expect(SHOTSLOW.tanegashima).toBeGreaterThan(0.35); /* frena menos */
  });
  it('ofuda: la rareza da más talismanes y más seguimiento, y no se apila como antes', () => {
    const { ofuSt, OFU, FJ } = load(['FJ', 'OFU', 'ofuSt'], 'ofuSt,OFU,FJ', 'const kgOn=()=>true;const mtOn=()=>false,MTS={};');
    const st = (rar, afi = 1) => ofuSt({ type: 'ofuda', rar, afi });
    expect([0, 1, 2, 3].map((r) => st(r).n)).toEqual([3, 4, 5, 6]);
    /* lo que suman un combo entero (1 · 1 · todos) por lo que sube el daño de la rareza y del afilado */
    const combo = (n) => 2 + Math.min(n, OFU.full) + Math.max(0, n - OFU.full) * OFU.extra;
    const stack = (rar, afi) => (combo(st(rar, afi).n) / combo(3)) * FJ.rarM[rar] * (1 + FJ.afi[afi].d);
    expect(stack(3, 6)).toBeLessThan(2.8);
    expect(stack(3, 6)).toBeGreaterThan(2.25);
    for (let r = 1; r < 4; r++) { expect(st(r).cone).toBeGreaterThan(st(r - 1).cone); expect(st(r).turn[0]).toBeGreaterThanOrEqual(st(r - 1).turn[0]); }
    expect([0, 1, 2, 3].map((r) => st(r).find > 0)).toEqual([false, false, false, true]);
    expect(st(2, 6)).toEqual(st(2, 0)); /* el afilado solo sube el daño, como en las demás armas */
  });
  it('tekkō: −25 % de daño de jefes en el uppercut y el agarre', () => {
    const deps = 'var P={grabZ:null,atk:null};const weapon=()=>({id:"tekko"});';
    const { tekkoGuard, P } = load(['TEKGUARD', 'tekkoGuard'], 'tekkoGuard,P', deps);
    expect(tekkoGuard({ kind: 'ooni' })).toBe(1);
    P.atk = { type: 'p4' };
    expect(tekkoGuard({ kind: 'ooni' })).toBe(0.75);
    expect(tekkoGuard({ kind: 'oni' })).toBe(1);
    P.atk = null; P.grabZ = {};
    expect(tekkoGuard({ kind: 'karura' })).toBe(0.75);
  });
  it('estilos: números nuevos', () => {
    const { STY } = load(['STY', 'STYW', 'stySeq', 'styLv'], 'STY', 'const RYU={};let KS={on:false};');
    expect(STY.kusarikama.stun).toBe(1.2);
    expect(STY.kusarikama.inv).toBe(0.25);
    expect(STY.abe.now).toBe(0.35);
    expect(STY.niten.crossAt).toBe(2);
    expect(STY.fuma.dmg).toBeGreaterThan(2.2);
    expect(STY.oninote.vyMax).toBeLessThanOrEqual(4);
  });
  it('oni-no-te: tope de la velocidad vertical del lanzamiento', () => {
    const { oniCapVel } = load(['STY', 'oniCapVel'], 'oniCapVel');
    expect(oniCapVel([3, 11, 2])[1]).toBeLessThanOrEqual(4);
    expect(oniCapVel([3, 2, 2])).toEqual([3, 2, 2]);
  });
  it('el cuerpo de killZombie y styThrow usan lo nuevo', () => {
    expect(src.get('killZombie')).toContain('oniCapVel');
    expect(src.get('styThrow')).toContain('K.stun');
    expect(src.get('styThrow')).toContain('K.inv');
    expect(js).toContain('p.boomR*=STY.abe.now');
    expect(src.get('stySwing')).toContain('STY.niten.crossAt');
  });
});

describe('c2-2 forja, cofres y economía', () => {
  it('piedra de los dioses: nunca baja, suma 20 % por fallo y la 3.ª sube seguro', () => {
    const { kamiChance, FJ } = load(['FJ', 'kamiChance'], 'kamiChance,FJ', 'const mtOn=()=>false,MTS={};');
    expect(kamiChance({})).toBe(0.5);
    expect(kamiChance({ kp: 1 })).toBeCloseTo(0.7);
    expect(kamiChance({ kp: 2 })).toBe(1);
    expect(FJ.kp.sure).toBe(2);
    expect(src.get('fjSharpen')).not.toContain('Los dioses la castigan');
  });
  it('acero sin penalización por oleada', () => {
    const { FJ } = load(['FJ'], 'FJ', 'const mtOn=()=>false,MTS={};');
    expect(FJ.steelGain(0, 20)).toBeCloseTo(FJ.steelGain(0, 1));
    expect(FJ.steelGain(1, 15)).toBeCloseTo(0.11);
  });
  it('vampírica: 1 de vida cada 0,6 s como mucho', () => {
    const { FJ } = load(['FJ'], 'FJ', 'const mtOn=()=>false,MTS={};');
    expect(FJ.odd.vamp.gap).toBe(0.6);
  });
  it('curva de cofres round(30+18n+4n^1,65)', () => {
    const { CH } = load(['CH'], 'CH');
    expect(CH.need(0)).toBe(30);
    expect(CH.need(21)).toBe(Math.round(30 + 18 * 21 + 4 * 21 ** 1.65));
    expect(CH.need(21)).toBeLessThan(1100); /* antes 2602 */
    expect(CH.need(31)).toBeLessThan(2000); /* antes 24234 */
  });
  it('calabaza 0,18/s y microcuración', () => {
    const { DOGU } = load(['DOGU'], 'DOGU');
    expect(DOGU.hyotan.st.reg).toBe(0.18);
    expect(DOGU.hyotan.st.hyo).toBeGreaterThan(0);
    expect(src.get('bpoBreak')).toContain('hyoHeal()');
    expect(src.get('kgOnKill') || js).toContain('hyoHeal');
  });
  it('Henge: como mucho 2 activos y el 3.º sube el principal', () => {
    const { hgApply, HGCAP } = load(['HGCAP', 'hgApply'], 'hgApply,HGCAP');
    const G = { hgI: {} }, K = { hg: {} };
    hgApply(G, K, { oni: 3, tengu: 3 });
    expect(Object.keys(K.hg).length).toBe(2);
    expect(K.dai).toBe(0);
    G.hgI.ryu = 1;
    const K2 = { hg: {} };
    hgApply(G, K2, { oni: 3, tengu: 3 });
    expect(Object.keys(K2.hg).length).toBe(2);
    expect(K2.dai).toBe(1);
    expect(K2.hgMain).toBe(G.hgOrd[0]);
    expect(HGCAP.max).toBe(2);
  });
  it('armas bloqueadas: necesidades 100..450, plano comprable y peso ×3 en el suelo', () => {
    const { WPU } = load(['WPU'], 'WPU');
    const n = Object.values(WPU.need);
    expect(Math.min(...n)).toBe(100);
    expect(Math.max(...n)).toBe(450);
    expect(WPU.floorW).toBe(3);
    expect(Object.keys(WPU.buy).sort()).toEqual(Object.keys(WPU.need).sort());
  });
  it('wpPickType pesa ×3 a las bloqueadas', () => {
    const deps = 'const TYPES=["katana","maza"];const wpStory=()=>true,wpOK=t=>t==="katana";';
    const { wpPickType } = load(['WPU', 'wpPickType'], 'wpPickType', deps);
    let m = 0; const N = 20000;
    for (let i = 0; i < N; i++) if (wpPickType() === 'maza') m++;
    expect(m / N).toBeGreaterThan(0.7); /* 3/4 */
    expect(m / N).toBeLessThan(0.8);
  });
  it('comprar el plano: gasta oro y 角 o 霊', () => {
    const deps = 'const META={gold:1000,r:{t:5,r:0}};const WPS={};const wpSave=()=>{},mtSave=()=>{};';
    const o = load(['WPU', 'wpNeed', 'wpKills', 'wpOK', 'wpBuy'], 'wpBuy,META,WPS,wpOK', deps);
    expect(o.wpBuy('maza')).toBe(true);
    expect(o.META.gold).toBe(750);
    expect(o.META.r.t).toBe(0);
    expect(o.wpOK('maza')).toBe(true);
    expect(o.wpBuy('naginata')).toBe(false); /* sin 角 ni 霊 */
  });
  it('pactos y recursos', () => {
    const { curseTama } = load(['CURSE_T', 'curseTama'], 'curseTama', 'var RUN={kg:{pact:{c:"fast",left:2}}};');
    expect(curseTama()).toBe(1.25);
    const o = load(['MTR'], 'MTR');
    expect(o.MTR.drip).toBe(0.25);
    expect(o.MTR.varB).toBe(2);
    expect(js).toContain('e.drip?MTR.drip:1');
  });
});

describe('c2-3 dioses', () => {
  it('santuarios siempre en suelo transitable y siempre 2', () => {
    const deps = `const P={x:0,z:0,y:0},WB=v=>v+20;const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const rand=(a,b)=>a+Math.random()*(b-a);
      /* mundo: tejado a 6 m salvo una franja a ras de suelo */
      const pointBox=()=>null;const groundAt=(x,y,z)=>(Math.abs(x)<3?(y>=6?6:0):6>y+.55?0:6);`;
    const { hokSpot } = load(['HOKS', 'hokSpot'], 'hokSpot', deps);
    for (let i = 0; i < 40; i++) { const q = hokSpot([]); expect(q.y).toBeLessThan(1.01); }
    expect(src.get('kgWaveStart')).toContain('hokSpot');
    expect(src.get('kgWaveStart')).not.toContain('groundAt(x,30,z)');
  });
  it('dados: el dios se cambia y prefiere los que abren dúo o fusión', () => {
    const deps = `const KAMI_IDS=['a','b','c'],KOFFK='wave';const DUO={x:{a:'a',b:'b'}};const FUS={};const FUS_IDS=[];
      const kgHas=k=>k==='b';let RUN={kg:{duo:{},fus:{}}};`;
    const { kgRerollKami, kamiOpens } = load(['kgRerollKami', 'kamiOpens'], 'kgRerollKami,kamiOpens', deps);
    expect(kamiOpens('a')).toBe(true);
    expect(kamiOpens('c')).toBe(false);
    let toA = 0, same = 0;
    for (let i = 0; i < 400; i++) { const G = { hok: [{ ka: 'c' }], hokSel: 0 }; kgRerollKami(G); if (G.hok[0].ka === 'c') same++; if (G.hok[0].ka === 'a') toA++; }
    expect(same).toBe(0);
    expect(toA).toBeGreaterThan(200); /* 'a' pesa 4 contra 1 */
  });
  it('Inari desde la oleada 1 y ataque rediseñado', () => {
    const { INARI } = load(['INARI'], 'INARI');
    expect(INARI.spd).toBe(0.25);
    expect(INARI.every).toBe(4);
    expect(src.get('kgOfferList') || js).not.toContain("filter(k=>k!=='inari')");
    expect(js).toContain('SM.spd*=1+INARI.spd*I(');
  });
  it('anti-jefe: tabla', () => {
    const { ABOSS, BOSSK } = load(['BOSSK', 'ABOSS'], 'ABOSS,BOSSK');
    expect(ABOSS.fujin).toBe(0.65);
    expect(ABOSS.discord.spd).toBe(0.2);
    expect(ABOSS.discord.post).toBe(1.2);
    expect(ABOSS.rai).toBe(0.45);
    expect(ABOSS.hachi).toBe(0.12);
    expect(ABOSS.yukiIcd).toBe(3.5);
    expect(ABOSS.kagu).toBe(0.15);
    expect(ABOSS.moon.r).toBe(2.2);
    expect(ABOSS.moon.k).toBe(0.35);
    expect(Object.keys(BOSSK)).toContain('omukade');
  });
  it('Fūjin: lo inmune al empuje recibe +65 % de daño', () => {
    const deps = `const stOK=e=>!(e.yr>0);const KAMI={fujin:{c:'#fff'}};let dealt=[];const kgDeal=(e,a)=>dealt.push(a);let launched=0;const kgKnock=()=>{launched++};`;
    const o = load(['BOSSK', 'ABOSS', 'fujinPush'], 'fujinPush,dealt:()=>dealt,launched:()=>launched', deps.replace('let dealt=[]', 'var dealt=[]'));
    o.fujinPush({ alive: true, kind: 'ooni' }, 10, 2);
    expect(o.dealt()[0]).toBeCloseTo(6.5);
    o.fujinPush({ alive: true }, 10, 2);
    expect(o.launched()).toBe(1);
  });
  it('Yuki: 3,5 s de enfriamiento tras descongelar', () => {
    const deps = `let time=10;const stOK=()=>true;const KG_={};const kgSt=e=>e.ks;const sparks=()=>{};`;
    const { kgFreeze } = load(['kgFreeze'], 'kgFreeze', deps);
    const e = { ks: { frz: 0 }, frzIcd: 20, stun: 0, vx: 0, vz: 0, x: 0, y: 0, z: 0 };
    kgFreeze(e, 1.5);
    expect(e.ks.frz).toBe(0);
    e.frzIcd = 5; kgFreeze(e, 1.5);
    expect(e.ks.frz).toBe(1.5);
    expect(js).toContain('e.frzIcd=time+ABOSS.yukiIcd');
  });
  it('Raijin rebota en el jefe, Hachiman tiene tope, Kagutsuchi y discordia están enganchados', () => {
    expect(src.get('kgBolt')).toContain('ABOSS.rai');
    expect(src.get('kgWoundPop')).toContain('ABOSS.hachi');
    expect(src.get('kgHurtMod')).toContain('ABOSS.kagu');
    expect(src.get('kgCharm')).toContain('disT');
    expect(src.get('bpoAdd')).toContain('ABOSS.discord.post');
    expect(js).toContain('S.disT>time&&(S.disK');
    expect(src.get('kgHitDmg')).toContain('moonCut(e,d)');
  });
  it('fusiones vampíricas: +2 cada 8 golpes con tope de 6 por segundo', () => {
    const deps = `let time=100;const P={hp:1,hpMax:100,fhN:0};`;
    const o = load(['ABOSS', 'fusHeal'], 'fusHeal,P', deps);
    for (let i = 0; i < 8 * 10; i++) o.fusHeal();
    expect(o.P.hp).toBe(1 + 6);
    expect(js).toContain('if(f.F.heal)fusHeal()');
    expect(js).not.toContain('P.hp+f.F.heal');
  });
});
