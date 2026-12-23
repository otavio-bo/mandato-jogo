// Regras do jogo, sem nada de tela: roda no navegador e no Node (ver testes/simular.mjs).
// Um "dia" é a unidade de tempo. Cada nação fecha o mês num dia diferente (i % 30).
// S = estado salvo (só JSON). D = dados fixos do mundo.

export const D = {};
// governo.js pendura aqui as regras detalhadas do país do jogador (S.g); os outros países usam a versão simples.
export const gancho = {};
const meuGoverno = (S, i) => i === S.eu && S.g && gancho.orcamento;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ALIADO = 1, COMERCIO = 2, SANCAO = 4, GUERRA = 8;

const SEM_MAR = 'AFG AND ARM AUT AZE BLR BTN BOL BWA BFA BDI CAF TCD CZE SWZ ETH HUN KAZ XKX KGZ LAO LSO LIE LUX MWI MLI MDA MNG NPL NER MKD PRY RWA SMR SRB SVK SSD CHE TJK TKM UGA UZB VAT ZMB ZWE'.split(' ');
const AM_SUL = 'ARG BOL BRA CHL COL ECU GUY PRY PER SUR URY VEN'.split(' ');
export const REGIOES = ['África', 'América do Norte e Central', 'América do Sul', 'Ásia', 'Europa', 'Oceania'];
// Estimativas para o que falta nas fontes
const ESTIMADO = { TWN: { tropas: 169000 }, LBY: { tropas: 40000 }, XKX: { tropas: 3500 }, SYC: { tropas: 500 }, SYR: { tropas: 100000 }, PRK: { pib: 25e9 }, VAT: { pib: 3e8 }, RWA: { q: 1.3 } }; // q: preparo da tropa, quando o gasto em dólar engana
const BLOCO_REL = { OTAN: 35, 'União Europeia': 25, AUKUS: 40, 'OTSC (bloco da Rússia)': 35, 'Organização de Xangai': 8, BRICS: 12, Mercosul: 35, Caricom: 35, 'Conselho do Golfo': 30, 'Liga Árabe': 15, ASEAN: 25, 'Aliança do Sahel': 45, CEDEAO: 20, SADC: 20, 'África Oriental': 8, 'Fórum do Pacífico': 30 };
const DEFESA_MUTUA = ['OTAN', 'OTSC (bloco da Rússia)', 'AUKUS', 'Conselho do Golfo', 'Aliança do Sahel'];
const PARES = `RUS UKR -95|ISR IRN -95|ISR PSE -95|ISR LBN -75|ISR SYR -65|ISR YEM -70|IND PAK -85|CHN TWN -70|KOR PRK -85|JPN PRK -70|USA IRN -85|USA PRK -75|USA RUS -50|USA CHN -40|USA VEN -45|USA CUB -55|ARM AZE -65|ETH ERI -65|RWA COD -80|RWA BDI -65|UGA RWA -30|THA KHM -70|DZA MAR -70|GRC TUR -35|CYP TUR -60|VEN GUY -65|CHN IND -40|CHN PHL -45|CHN JPN -35|PAK AFG -65|SAU YEM -55|ARE YEM -45|SAU IRN -40|ETH EGY -45|ETH SDN -35|ETH SOM -30|SRB XKX -70|SDN ARE -60|RUS GEO -65|RUS POL -70|RUS EST -70|RUS LVA -70|RUS LTU -70|RUS FIN -60|RUS GBR -65|RUS FRA -50|RUS DEU -50|RUS MDA -50|BLR UKR -60|BLR POL -55|TUR SYR -20|TUR ISR -50|MLI DZA -35|NER BEN -30|SDN SSD -30|SDN TCD -40|COL VEN -20|BLZ GTM -25|ARG GBR -25|BOL CHL -20|USA ISR 80|USA GBR 85|USA CAN 45|RUS BLR 85|RUS PRK 65|CHN PRK 45|CHN PAK 65|CHN RUS 50|TUR AZE 80|PAK SAU 60|IRN YEM 20|IRN RUS 40|IND RUS 40|USA TWN 55|JPN KOR 25|USA SAU 45|USA EGY 35|EGY SAU 40|FRA GRC 65|BRA ARG 25|BRA PRT 55|PRT AGO 40|PRT MOZ 40`;
const PACTOS = 'USA ISR|RUS PRK|CHN PRK|TUR AZE|PAK SAU'.split('|').map(x => x.split(' '));

export const TIPO = {
  Expansionista: { guerra: .020, rel: 12, inf: .3, alia: 70 },
  Intervencionista: { guerra: .015, rel: -18, inf: .35, alia: 55 },
  'Rival de fronteira': { guerra: .012, rel: -15, inf: .5, alia: 55 },
  Fortaleza: { guerra: .001, rel: -45, inf: .5, alia: 45 },
  Comerciante: { guerra: 0, rel: -99, inf: 1.1, alia: 45 },
  Diplomata: { guerra: 0, rel: -99, inf: .9, alia: 32 },
  'Pacífico': { guerra: 0, rel: -99, inf: 1, alia: 38 },
  'Em crise': { guerra: .001, rel: -50, inf: 1.4, alia: 35 },
  Cauteloso: { guerra: .001, rel: -50, inf: 1.2, alia: 40 },
};

export function carregar(paises, mapa) {
  D.p = paises.map(p => ({ ...p, ...(ESTIMADO[p.id] || {}) }));
  D.N = D.p.length; D.ix = Object.fromEntries(D.p.map((p, i) => [p.id, i]));
  D.m = mapa.p.map(x => ({ cap: x[6], area: x[7], viz: x[9] }));
  D.mar = D.p.map(p => !SEM_MAR.includes(p.id));
  D.reg = D.p.map(p => p.cont === 'Américas' ? (AM_SUL.includes(p.id) ? 'América do Sul' : 'América do Norte e Central') : p.cont);
  const N = D.N, r = D.rel0 = new Int8Array(N * N); D.al0 = [];
  const eua = D.ix.USA, oc = D.p.map(p => p.blocos.includes('OTAN') || p.blocos.includes('Pacto com os EUA'));
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const a = D.p[i], b = D.p[j]; let v = 5 + (D.reg[i] === D.reg[j] ? 5 : 0), al = false;
    for (const k of a.blocos) if (b.blocos.includes(k)) { v += BLOCO_REL[k] || 0; if (DEFESA_MUTUA.includes(k)) al = true; }
    if ((i === eua && b.blocos.includes('Pacto com os EUA')) || (j === eua && a.blocos.includes('Pacto com os EUA'))) { v += 45; al = true; }
    for (const [x, y] of [[i, j], [j, i]]) if (oc[x]) v += { RUS: -45, BLR: -40, PRK: -50, IRN: -35, CHN: -15 }[D.p[y].id] || 0;
    if (PACTOS.some(([x, y]) => (x === a.id && y === b.id) || (x === b.id && y === a.id))) al = true;
    r[i * N + j] = r[j * N + i] = cl(v, -95, 90); if (al) D.al0.push([i, j]);
  }
  for (const s of PARES.split('|')) { const [a, b, v] = s.split(' '), i = D.ix[a], j = D.ix[b]; r[i * N + j] = r[j * N + i] = +v; }
}

// ---------- utilidades ----------
export const rnd = S => { let t = S.seed = (S.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const nome = i => D.p[i].nome;
const SEM_ART = 'PRT AGO MOZ CPV ISR CUB AND MCO SMR LUX SGP TWN TLS HND SLV TTO KNA LCA VCT BRB GRD DMA BLZ ATG MLT CYP FJI KIR NRU PLW WSM TON TUV VUT OMN BGD MMR BRN BFA BWA RWA UGA GHA MDG MUS SWZ STP'.split(' ');
const PLURAL = { USA: 'os', ARE: 'os', NLD: 'os', PHL: 'as', MDV: 'as', BHS: 'as', MHL: 'as', SLB: 'as', COM: 'as', SYC: 'as' };
const FEM = 'GIN GNQ GNB PNG COG COD PRK KOR ZAF CIV BIH MKD NZL'.split(' '), MASC = 'KEN KHM CAN PAN'.split(' ');
export const artigo = i => { const { id, nome } = D.p[i]; return PLURAL[id] || (SEM_ART.includes(id) ? '' : FEM.includes(id) || (/a$/.test(nome) && !MASC.includes(id)) ? 'a' : 'o'); };
export const o = i => (artigo(i) ? artigo(i) + ' ' : '') + nome(i);
export const O = i => { const t = o(i); return t[0].toUpperCase() + t.slice(1); };
export const ao = i => ({ '': 'a ', o: 'ao ', a: 'à ', os: 'aos ', as: 'às ' })[artigo(i)] + nome(i);
export const de = i => ({ '': 'de ', o: 'do ', a: 'da ', os: 'dos ', as: 'das ' })[artigo(i)] + nome(i);
export const em = i => ({ '': 'em ', o: 'no ', a: 'na ', os: 'nos ', as: 'nas ' })[artigo(i)] + nome(i);
export const vb = (i, s, p) => PLURAL[D.p[i].id] ? p : s;
export const rel = (S, i, j) => S.rel[i * D.N + j];
export const mudaRel = (S, i, j, d) => { if (i !== j) S.rel[i * D.N + j] = S.rel[j * D.N + i] = Math.round(cl(rel(S, i, j) + d, -100, 100)); };
const tem = (S, i, j, f) => (S.fl[i * D.N + j] & f) !== 0;
const liga = (S, i, j, f, v) => { for (const k of [i * D.N + j, j * D.N + i]) S.fl[k] = v ? S.fl[k] | f : S.fl[k] & ~f; };
export const aliado = (S, i, j) => tem(S, i, j, ALIADO);
export const comercio = (S, i, j) => tem(S, i, j, COMERCIO);
export const sancao = (S, i, j) => tem(S, i, j, SANCAO); // recíproca: os dois lados perdem
export const guerra = (S, i, j) => tem(S, i, j, GUERRA);
export const inimigos = (S, i) => { const o = []; for (const g of S.gue) if (g.a === i) o.push(g.b); else if (g.b === i) o.push(g.a); return o; };
export const aliados = (S, i) => { const o = []; for (let j = 0; j < D.N; j++) if (S.n[j].ts.length && aliado(S, i, j)) o.push(j); return o; };
export const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
export const vivo = (S, i) => S.n[i].ts.length > 0;
export const ogivas = (S, i) => D.p[i].ogivas || (i === S.eu && S.g?.bomba ? 1 : 0);
const FMT = [0, 1, 2, 3].map(d => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: d })); export const num = (v, d = 3) => FMT[d].format(v); // criar o formato uma vez só é muito mais rápido
export const noticia = (S, t, k = 'mundo', g = 0) => { S.news.unshift({ d: S.dia, t, k, g }); if (S.news.length > 150) S.news.length = 150; };
export const dist = (i, j) => { const [a, b] = D.m[i].cap, [c, d] = D.m[j].cap, R = Math.PI / 180, h = Math.sin((d - b) * R / 2) ** 2 + Math.cos(b * R) * Math.cos(d * R) * Math.sin((c - a) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };

export function pibDe(S, i) { let s = 0; for (const t of S.n[i].ts) s += S.t[t].pib; return s; }
export function popDe(S, i) { let s = 0; for (const t of S.n[i].ts) s += S.t[t].pop; return s; }
export function tropas(S, i) { // [guarnições, em marcha, em batalha, em treino]
  let g = 0, m = 0, b = 0, r = 0; for (const t of S.n[i].ts) g += S.t[t].g; for (const x of S.mov) if (x.i === i) m += x.n;
  for (const k in S.bat) b += S.bat[k].l[i] || 0; for (const x of S.n[i].tr) r += x[0]; return [g, m, b, r];
}
export const total = (S, i) => tropas(S, i).reduce((a, b) => a + b, 0);
export const poder = (S, i) => { const [g, m, b] = tropas(S, i); return (g + m + b) * S.n[i].q; };
export const teto = (S, i) => Math.max(S.n[i].t0, popDe(S, i) * .025);
export const custoMil = (S, i) => total(S, i) * S.n[i].cs * S.n[i].mil * (inimigos(S, i).length ? 1.4 : 1); // por ano
export const transporte = (S, i) => { let u = 0; for (const x of S.mov) if (x.i === i && x.mar) u += x.n; return Math.max(0, Math.round((4000 * (total(S, i) > 5000 ? 1 : .1) + total(S, i) * S.n[i].cs / 2.2e6) * frota(S, i) - u)); };
const frota = (S, i) => !S.g ? 1 : i === S.eu ? gancho.frota?.(S) ?? 1 : S.g.bloq?.[i] ? .3 : 1; // navios comprados e bloqueios mudam o transporte

export function orcamento(S, i) {
  if (meuGoverno(S, i)) return gancho.orcamento(S);
  const n = S.n[i]; let P = 0, Pe = 0; for (const t of n.ts) { const T = S.t[t]; P += T.pib; Pe += T.pib * (t === i ? 1 : 1 - T.agit / 125); }
  let com = 0; for (let j = 0; j < D.N; j++) if (comercio(S, i, j) && vivo(S, j)) com += Math.min(P, pibDe(S, j)) * .004;
  const o = { pib: P, impostos: Pe * n.imp / 12, comercio: Math.min(com, P * .03) / 12, exercito: custoMil(S, i) / 12, social: Pe * n.soc / 12, infra: Pe * n.inf / 12, maquina: P * .05 / 12, juros: n.din < 0 ? -n.din * .06 / 12 : 0 };
  o.saldo = o.impostos + o.comercio - o.exercito - o.social - o.infra - o.maquina - o.juros; return o;
}
export function crescimento(S, i) {
  if (meuGoverno(S, i)) return gancho.crescimento(S);
  const n = S.n[i], pc = pibDe(S, i) / Math.max(1, popDe(S, i)), ric = cl(Math.log10(Math.max(pc, 800) / 800) / 2); let sanc = 0;
  for (let j = 0; j < D.N; j++) if (sancao(S, i, j) && vivo(S, j)) sanc += pibDe(S, j) / S.pibMundo;
  const div = n.din < 0 ? -n.din / pibDe(S, i) : 0;
  return 4.4 - 3 * ric + (n.inf - .03) * 70 - Math.max(0, n.imp - n.i0) * 20 + Math.max(0, n.i0 - n.imp) * 8 - sanc * 6 - (div > .6 ? 2 : 0) - (n.apr < 25 ? 1.5 : 0) - (S.bat[i] ? 10 : 0) + n.bon;
}
export function alvoAprovacao(S, i) {
  if (meuGoverno(S, i)) return gancho.alvo(S);
  const n = S.n[i];
  return cl(52 + (n.i0 - n.imp) * 190 + (n.soc - n.s0) * 140 + cl(crescimento(S, i), -6, 6) * 1.5 - n.wx * .5 + (D.p[i].es - 50) * .12 + n.mor, 0, 100);
}
export function perigo(S, i, eu = S.eu) { // 0 a 100: o quanto essa nação ameaça o jogador
  if (!vivo(S, i) || i === eu) return 0; const p = D.p[i];
  const viz = fronteira(S, i, eu), perto = viz ? 1.15 : D.reg[i] === D.reg[eu] ? 1 : p.tipo === 'Intervencionista' ? .95 : .7;
  const f = cl(poder(S, i) / Math.max(2000, poder(S, eu)) / 2);
  let v = (p.ag * .45 + f * 35 + cl(-rel(S, i, eu), 0, 100) * .3) * perto; if (aliado(S, i, eu)) v *= .25; if (guerra(S, i, eu)) v = Math.max(v, 60) + 20; return Math.round(cl(v, 0, 100));
}
export const fronteira = (S, i, j) => S.n[i].ts.some(t => D.m[t].viz.some(v => S.t[v].dono === j));

// ---------- começo ----------
export function criar({ eu, meta = 'regiao', dif = 1, seed = Date.now() | 0 }) {
  const N = D.N, S = { v: 2, dia: 0, eu, meta, dif, seed, rel: Array.from(D.rel0), fl: new Array(N * N).fill(0), gue: [], mov: [], bat: {}, inf: {}, esp: {}, news: [], dec: [], hist: [], fim: null, pibMundo: 1 };
  S.t = D.p.map((p, i) => ({ dono: i, pib: p.pib || 1e8, pop: p.pop || 1000, g: p.tropas || 0, fort: p.tipo === 'Fortaleza' ? 2 : p.tipo === 'Em crise' ? 0 : 1, agit: 0 }));
  S.n = D.p.map((p, i) => {
    const T = S.t[i], pc = T.pib / T.pop, ric = cl(Math.log10(Math.max(pc, 800) / 800) / 2), usd = p.mil_usd || 0;
    const cs = T.g && usd ? Math.max(400, Math.min(usd, .12 * T.pib) / T.g) : pc * 1.5 + 2000, real = T.g && usd ? usd / T.g : cs;
    const mil = T.g * cs / T.pib; let i0 = .16 + .22 * ric, s0 = i0 - mil - .083; if (s0 < .04) { s0 = .04; i0 = s0 + mil + .083; }
    return { ts: [i], din: T.pib * .03, imp: i0, i0, soc: s0, s0, inf: .03, mil: 1, q: p.q || +cl((real / 50000) ** .3, .45, 2.4).toFixed(2), cs, apr: cl(38 + p.es * .25, 30, 62), wx: 0, infa: 0, mor: 0, bon: 0, tr: [], t0: T.g * 1.2, cr: 0, baixas: 0, ruim: 0 };
  });
  for (const [a, b] of D.al0) liga(S, a, b, ALIADO, true);
  S.pibMundo = S.t.reduce((a, t) => a + t.pib, 0);
  if (eu != null) noticia(S, `Você assume a presidência ${de(eu)}.`, 'eu');
  registra(S); return S;
}
function registra(S) { if (S.eu == null) return; const n = S.n[S.eu]; S.hist.push([S.dia, Math.round(pibDe(S, S.eu) / 1e6), Math.round(n.apr), n.ts.length, ...(S.g && gancho.linha ? gancho.linha(S) : [])]); if (S.hist.length > 400) S.hist.splice(1, 1); }

// ---------- diplomacia ----------
const erro = msg => ({ ok: false, msg }), certo = msg => ({ ok: true, msg });
export const espera = (S, chave, dias) => { const f = S.esp[chave]; if (f && f > S.dia) return f - S.dia; S.esp[chave] = S.dia + dias; return 0; };
export const falta = (S, chave) => Math.max(0, (S.esp[chave] || 0) - S.dia);

export function custoRelacao(S, i) { return Math.max(1e7, pibDe(S, i) * .0004); }
export function melhorar(S, i, j) {
  const n = S.n[i], c = custoRelacao(S, i), k = `r${i}-${j}`; if (guerra(S, i, j)) return erro('Vocês estão em guerra.'); if (falta(S, k)) return erro(`Espere ${falta(S, k)} dias para uma nova missão diplomática.`); if (n.din < c) return erro('Falta dinheiro no tesouro.');
  espera(S, k, 30); n.din -= c; const g = D.p[j].tipo === 'Diplomata' ? 13 : D.p[j].tipo === 'Expansionista' ? 5 : 9; mudaRel(S, i, j, g); return certo(`A relação com ${o(j)} subiu ${g} pontos.`);
}
export function acordo(S, i, j) {
  if (comercio(S, i, j)) return erro('O acordo já existe.'); if (guerra(S, i, j) || sancao(S, i, j)) return erro('Não dá para negociar com sanções ou guerra.');
  const min = D.p[j].tipo === 'Comerciante' ? 0 : 12; if (rel(S, i, j) < min) return erro(`${O(j)} ${vb(j, 'recusou', 'recusaram')}: a relação precisa chegar a ${min}.`);
  const k = `c${i}-${j}`; if (falta(S, k)) return erro(`Negociação em pausa por ${falta(S, k)} dias.`); espera(S, k, 60);
  liga(S, i, j, COMERCIO, true); mudaRel(S, i, j, 6); if (i === S.eu) noticia(S, `Acordo comercial assinado com ${o(j)}.`, 'eu'); return certo(`Acordo comercial assinado com ${o(j)}.`);
}
export function respostaAlianca(S, i, j) {
  const min = TIPO[D.p[j].tipo].alia; if (guerra(S, i, j)) return 'Vocês estão em guerra.'; if (S.n[i].infa > 40) return 'Sua fama de agressor assusta.'; if (rel(S, i, j) < min) return `A relação precisa chegar a ${min}.`;
  if (inimigos(S, i).some(k => aliado(S, j, k))) return 'Você está em guerra com um aliado deles.'; return '';
}
export function aliar(S, i, j) {
  if (aliado(S, i, j)) return erro('Vocês já são aliados.'); const r = respostaAlianca(S, i, j); if (r) return erro(`${O(j)} ${vb(j, 'recusou', 'recusaram')}. ${r}`);
  liga(S, i, j, ALIADO, true); mudaRel(S, i, j, 12); if (i === S.eu || j === S.eu) noticia(S, `${O(i)} e ${o(j)} assinam aliança militar.`, 'eu'); return certo(`Aliança militar assinada com ${o(j)}.`);
}
export function romper(S, i, j) { if (!aliado(S, i, j)) return erro('Não há aliança.'); liga(S, i, j, ALIADO, false); mudaRel(S, i, j, -35); S.n[i].infa += 3; noticia(S, `${O(i)} ${vb(i, 'rompe', 'rompem')} a aliança com ${o(j)}.`, i === S.eu || j === S.eu ? 'eu' : 'mundo'); return certo('Aliança rompida.'); }
export const autorSancao = (S, i, j) => S.esp[`autor${Math.min(i, j)}-${Math.max(i, j)}`];
export function sancionar(S, i, j, quieto) {
  if (sancao(S, i, j)) { liga(S, i, j, SANCAO, false); mudaRel(S, i, j, 8); return certo('Sanções retiradas.'); }
  if (aliado(S, i, j)) return erro('Rompa a aliança antes.'); S.esp[`autor${Math.min(i, j)}-${Math.max(i, j)}`] = i; liga(S, i, j, SANCAO, true); liga(S, i, j, COMERCIO, false); mudaRel(S, i, j, -25); if (!quieto) noticia(S, `${O(i)} ${vb(i, 'impõe', 'impõem')} sanções ${ao(j)}.`, i === S.eu || j === S.eu ? 'eu' : 'mundo'); return certo('Sanções impostas. As duas economias crescem menos.');
}
export const influencia = (S, i, j) => S.inf[i * D.N + j] || 0;
export const custoInfluencia = (S, i, j) => Math.max(2e7, pibDe(S, j) * .03 * (1 + influencia(S, i, j) / 50));
export const ganhoInfluencia = (S, i, j) => Math.max(2, Math.round(7 * TIPO[D.p[j].tipo].inf * (1 + rel(S, i, j) / 150) * (S.n[j].apr < 35 ? 1.4 : 1)));
export function faltaInfluencia(S, i, j) { const g = ganhoInfluencia(S, i, j); let v = influencia(S, i, j), n = 0, c = 0; for (; v < 100; v += g, n++) c += Math.max(2e7, pibDe(S, j) * .03 * (1 + v / 50)); return { n, c }; } // quantos investimentos e quanto dinheiro até 100%
export function podeComprar(S, i, j) {
  if (ogivas(S, j)) return 'Potência nuclear não se vende.'; if (guerra(S, i, j)) return 'Vocês estão em guerra.'; if (D.reg[i] !== D.reg[j] && !fronteira(S, i, j)) return 'Só funciona com países da sua região ou da sua fronteira.'; if (rel(S, i, j) < -10) return 'A relação precisa ser de pelo menos −10.'; if (pibDe(S, i) < pibDe(S, j) * 2) return 'Sua economia precisa ser o dobro da deles.'; return '';
}
export function comprar(S, i, j) {
  const e = podeComprar(S, i, j); if (e) return erro(e); const k = `i${i}-${j}`, c = custoInfluencia(S, i, j), n = S.n[i]; if (falta(S, k)) return erro(`Espere ${falta(S, k)} dias para investir de novo.`); if (n.din < c) return erro('Falta dinheiro no tesouro.');
  espera(S, k, 15); n.din -= c; const g = ganhoInfluencia(S, i, j), v = Math.min(100, influencia(S, i, j) + g); S.inf[i * D.N + j] = v; mudaRel(S, i, j, 1);
  return certo(v >= 100 ? `Influência completa: ${o(j)} ${vb(j, 'aceita', 'aceitam')} se unir a você.` : `Influência sobre ${o(j)}: ${v}%.`);
}
export function anexar(S, i, j) {
  if (influencia(S, i, j) < 100) return erro('A influência ainda não chegou a 100%.'); const e = podeComprar(S, i, j); if (e) return erro(e);
  for (const t of [...S.n[j].ts]) { passaTerritorio(S, t, i); S.t[t].agit = 22; } S.n[i].infa += 5; for (let k = 0; k < D.N; k++) if (k !== i) mudaRel(S, i, k, -2);
  noticia(S, `${O(j)} se ${vb(j, 'une', 'unem')} ${ao(i)} sem guerra.`, i === S.eu ? 'eu' : 'mundo', 1); return certo(`${O(j)} agora ${vb(j, 'faz', 'fazem')} parte do seu território.`);
}

// ---------- guerra ----------
function emGuerra(S, a, b, por) { if (a === b || guerra(S, a, b)) return; S.gue.push({ a, b, d: S.dia, por: por ?? null }); liga(S, a, b, GUERRA, true); liga(S, a, b, ALIADO | COMERCIO, false); }
export function previsaoAliados(S, a, b) { return aliados(S, b).filter(k => k !== a && !aliado(S, k, a)); }
export const tregua = (S, a, b) => falta(S, `t${Math.min(a, b)}-${Math.max(a, b)}`);
export function declarar(S, a, b) {
  if (a === b || !vivo(S, b)) return erro('Alvo inválido.'); if (guerra(S, a, b)) return erro('A guerra já começou.'); if (aliado(S, a, b)) return erro('Rompa a aliança antes de atacar.'); if (tregua(S, a, b)) return erro(`Há uma trégua em vigor por mais ${tregua(S, a, b)} dias.`);
  const antes = rel(S, a, b), eu = a === S.eu || b === S.eu; emGuerra(S, a, b); mudaRel(S, a, b, -60); S.n[a].infa += antes > -50 ? 10 : 5; S.n[a].mor += antes < -70 ? 3 : -7; S.n[b].mor += 6;
  for (let k = 0; k < D.N; k++) if (k !== a && k !== b && vivo(S, k)) mudaRel(S, a, k, aliado(S, k, b) ? -25 : antes > -50 ? -4 : -2);
  noticia(S, `${O(a)} ${vb(a, 'declara', 'declaram')} guerra ${ao(b)}.`, eu ? 'eu' : 'guerra', 1);
  const dentro = []; for (const k of previsaoAliados(S, a, b)) { if (k === S.eu) { S.dec.push({ k: 'aliado', p: [a, b] }); continue; } if (rnd(S) < (D.p[k].tipo === 'Pacífico' ? .45 : .85)) { emGuerra(S, k, a, b); dentro.push(k); } }
  if (dentro.length) noticia(S, `${dentro.length === 1 ? O(dentro[0]) + vb(dentro[0], ' entra', ' entram') : dentro.length <= 3 ? lista(dentro.map(nome)) + ' entram' : dentro.length + ' aliados entram'} na guerra ao lado ${de(b)}.`, eu ? 'eu' : 'guerra', 1);
  for (const k of aliados(S, a)) if (k !== S.eu && !guerra(S, k, b) && !aliado(S, k, b) && rnd(S) < (TIPO[D.p[k].tipo].guerra > .01 ? .25 : 0) + (rel(S, k, a) > 75 ? .2 : 0)) { emGuerra(S, k, b, a); noticia(S, `${O(k)} ${vb(k, 'apoia', 'apoiam')} ${o(a)} na guerra.`, eu ? 'eu' : 'guerra'); }
  return certo(`Guerra declarada contra ${o(b)}.`);
}
function encerra(S, g) {
  S.gue.splice(S.gue.indexOf(g), 1); liga(S, g.a, g.b, GUERRA, false); S.esp[`t${Math.min(g.a, g.b)}-${Math.max(g.a, g.b)}`] = S.dia + 365;
  for (const k in S.bat) for (const x of [g.a, g.b]) { const b = S.bat[k], d = S.t[k].dono; if (b?.l[x] && (d === g.a || d === g.b)) volta(S, +k, x); }
}
export function paz(S, a, b, quieto) {
  const g = S.gue.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)); if (!g) return; if (S.g && g.b === S.eu && S.t[S.eu].dono === S.eu) S.g.defendeu = 1; encerra(S, g);
  for (const x of S.gue.filter(x => (x.por === a && (x.a === b || x.b === b)) || (x.por === b && (x.a === a || x.b === a)))) encerra(S, x);
  mudaRel(S, a, b, 15); if (!quieto) noticia(S, `${O(a)} e ${o(b)} assinam a paz.`, a === S.eu || b === S.eu ? 'eu' : 'guerra', 1);
}
const lutando = (S, a, b) => Object.keys(S.bat).some(k => (S.t[k].dono === a && S.bat[k].l[b]) || (S.t[k].dono === b && S.bat[k].l[a])) || S.mov.some(m => (m.i === a && S.t[m.a].dono === b) || (m.i === b && S.t[m.a].dono === a));
export function querPaz(S, j, i) { // j aceita paz com i?
  const g = S.gue.find(x => (x.a === i && x.b === j) || (x.a === j && x.b === i)); if (!g) return false; const d = S.dia - g.d;
  return (d > 60 && !lutando(S, i, j)) || S.n[j].wx > 28 || (d > 30 && poder(S, j) < poder(S, i) * .4) || d > 900;
}
export function chancePaz(S, j, i, termo = 'atual') { // j aceita os termos de i?
  if (termo === 'atual') return querPaz(S, j, i); const f = poder(S, j) / Math.max(1, poder(S, i)), ocupa = S.n[i].ts.some(t => t === j) || Object.keys(S.bat).some(k => S.t[k].dono === j && S.bat[k].l[i] && S.bat[k].av > 45);
  if (termo === 'reparacao' || termo === 'desarme') return (ocupa && f < 1) || f < .3 || (S.n[j].wx > 35 && f < .8); return querPaz(S, j, i) || f < 1.6 || S.n[j].wx > 10;
}
export function pedirPaz(S, i, j, termo = 'atual') {
  const k = `p${i}-${j}`; if (falta(S, k)) return erro(`Tente de novo em ${falta(S, k)} dias.`); const c = termo === 'ceder' ? pibDe(S, i) * .02 : 0; if (c && S.n[i].din < c) return erro('Falta dinheiro para pagar a indenização.'); espera(S, k, 20);
  if (!chancePaz(S, j, i, termo)) return erro(`${O(j)} ${vb(j, 'recusou', 'recusaram')} a proposta. ${termo === 'reparacao' || termo === 'desarme' ? 'Eles não se sentem derrotados.' : 'Eles ainda acreditam que podem vencer.'}`);
  if (termo === 'reparacao') { const v = pibDe(S, j) * .04; S.n[i].din += v; S.n[j].din -= v; S.n[i].mor += 4; } if (termo === 'desarme') { for (const t of S.n[j].ts) S.t[t].g = Math.round(S.t[t].g * .45); S.n[j].q = Math.max(.45, +(S.n[j].q - .15).toFixed(2)); S.n[j].tr = []; S.n[j].t0 *= .6; S.n[i].mor += 4; } if (c) { S.n[i].din -= c; S.n[j].din += c; S.n[i].mor -= 5; }
  if (i === S.eu && S.g?.gu?.[j] && ['reparacao', 'desarme'].includes(termo)) S.g.gu[j].v = 1; paz(S, i, j); return certo(termo === 'reparacao' ? 'Paz assinada, e eles pagam pelos danos da guerra.' : termo === 'desarme' ? 'Paz assinada. Metade do exército deles vai para casa.' : termo === 'ceder' ? 'Paz assinada em troca de uma indenização.' : 'Paz assinada. As terras conquistadas ficam com quem as ocupa.');
}

export function rota(S, i, o, a) { // como a tropa de i vai de o até a; null se não dá
  if (o === a || S.t[o].dono !== i) return null; const d = dist(o, a), viz = D.m[o].viz.includes(a), dono = S.t[a].dono, amigo = dono === i || aliado(S, i, dono);
  if (viz) return { mar: false, dias: Math.round(2 + Math.min(d, 2500) / (amigo ? 220 : 130)) }; if (dono === i) return { mar: false, dias: Math.round(4 + d / 400) };
  if (D.mar[o] && D.mar[a]) return { mar: true, dias: Math.round(5 + d / 700) }; return null;
}
export function origens(S, i, a) { // melhores bases para alcançar a
  return S.n[i].ts.filter(o => S.t[o].g > 0 && !S.bat[o]).map(o => ({ o, r: rota(S, i, o, a) })).filter(x => x.r).sort((x, y) => (x.r.mar - y.r.mar) || S.t[y.o].g - S.t[x.o].g);
}
export function defesa(S, a) { const T = S.t[a], n = S.n[T.dono]; return Math.max(T.g, T.pop * .0004 + 50) * n.q * (1 + .15 * T.fort) * (T.dono === a ? 1.3 : 1.1) * (ogivas(S, T.dono) ? 1.3 : 1); }
export function mover(S, i, o, a, n) {
  n = Math.floor(n); const r = rota(S, i, o, a); if (!r) return erro('Não há caminho por terra ou mar.'); const dono = S.t[a].dono, amigo = dono === i || aliado(S, i, dono);
  if (!amigo && !guerra(S, i, dono)) return erro(`Declare guerra ${ao(dono)} antes de atacar.`); if (n < 1 || n > S.t[o].g) return erro('Tropas insuficientes nessa base.'); if (r.mar && n > transporte(S, i)) return erro(`Seus navios e aviões levam no máximo ${transporte(S, i)} soldados agora.`);
  S.t[o].g -= n; S.mov.push({ i, o, a, n, d0: S.dia, d1: S.dia + r.dias, mar: r.mar }); return certo(`${n.toLocaleString('pt-BR')} soldados a caminho. Chegam em ${r.dias} dias.`);
}
function casa(S, i, n, onde) { // devolve n soldados a algum território próprio
  if (n < 1) return; const ts = S.n[i].ts; if (!ts.length) return; let m = ts.includes(i) && !S.bat[i] ? i : ts[0], md = 1e9; if (onde != null) for (const t of ts) if (!S.bat[t] && dist(t, onde) < md) { md = dist(t, onde); m = t; }
  if (onde == null) { S.t[m].g += n; return; } S.mov.push({ i, o: onde, a: m, n: Math.floor(n), d0: S.dia, d1: S.dia + Math.round(3 + dist(onde, m) / 500), mar: false });
}
function volta(S, k, i) { const b = S.bat[k]; if (!b?.l[i]) return; casa(S, i, b.l[i], +k); delete b.l[i]; if (!Object.keys(b.l).length) delete S.bat[k]; }
export function recuar(S, i, k) { if (!S.bat[k]?.l[i]) return erro('Você não tem tropas nessa batalha.'); volta(S, k, i); S.n[i].mor -= 3; return certo('Suas tropas estão voltando para casa.'); }

function chega(S, m) {
  const T = S.t[m.a]; if (!vivo(S, m.i)) return; if (T.dono === m.i || aliado(S, m.i, T.dono)) { T.g += m.n; return; }
  if (!guerra(S, m.i, T.dono)) { casa(S, m.i, m.n, m.a); return; }
  let b = S.bat[m.a]; if (!b) { b = S.bat[m.a] = { l: {}, av: 0, pa: 0, pd: 0, d: S.dia, r: 1 }; T.g = Math.max(T.g, Math.round(T.pop * .0004) + 50); if (m.i === S.eu || T.dono === S.eu) noticia(S, `Começa a batalha: tropas ${de(m.i)} chegam ${ao(m.a)}.`, 'eu', 1); }
  b.l[m.i] = (b.l[m.i] || 0) + m.n;
}
export const tamanho = a => 10 + Math.sqrt(D.m[a].area) / 45;
const PADRAO = { pa: 1, pd: 1, av: 1, vo: 1, ba: 1, bd: 1 }; // sem gancho, ninguém tem vantagem extra
function batalha(S, k) {
  const b = S.bat[k], T = S.t[k], d = T.dono, nd = S.n[d], la = Object.keys(b.l).map(Number); let pa = 0, na = 0; for (const i of la) { pa += b.l[i] * S.n[i].q * (.8 + S.n[i].mil * .2); na += b.l[i]; }
  T.g += Math.round(Math.min(T.pop * 1.2e-5, teto(S, d) * .004) * (nd.apr / 50)); // voluntários
  const fx = S.g && (b.l[S.eu] || d === S.eu) && gancho.combate?.(S, k) || PADRAO; pa *= fx.pa; const pd = defesa(S, k) * (.8 + nd.mil * .2) * fx.pd, r = b.r = pa / Math.max(1, pd), z = .85 + rnd(S) * .3;
  const pdD = Math.min(T.g, T.g * .003 * cl(r, .3, 3) * z * fx.bd), pdA = na * .003 * cl(1 / r, .05, 3) * z * fx.ba;
  T.g = Math.max(0, Math.round(T.g - pdD)); b.pd += pdD; nd.baixas += pdD; nd.wx = Math.min(100, nd.wx + pdD / popDe(S, d) * 2500);
  for (const i of la) { const x = pdA * b.l[i] / na; b.l[i] = Math.max(0, Math.round(b.l[i] - x)); b.pa += x; S.n[i].baixas += x; S.n[i].wx = Math.min(100, S.n[i].wx + x / popDe(S, i) * 2500); if (b.l[i] < 20) delete b.l[i]; }
  T.pib *= 1 - .0006; b.av = cl(b.av + cl((r - 1) * 1.3, -2.5, 2.2) * (r > 1 ? fx.av : fx.vo) * 10 / tamanho(k), 0, 100);
  if (!Object.keys(b.l).length) { delete S.bat[k]; if (d === S.eu || la.includes(S.eu)) noticia(S, `${O(d)} ${vb(d, 'resiste', 'resistem')}: ataque ${ao(k)} fracassou.`, 'eu', 1); return; }
  if (b.av >= 100) return conquista(S, k);
  if (b.av <= 0 && r < .65 && S.dia - b.d > 15) for (const i of la) if (i !== S.eu) volta(S, k, i);
  if (!S.bat[k] && d === S.eu) noticia(S, `O ataque ${ao(k)} foi repelido.`, 'eu', 1);
}
function passaTerritorio(S, t, w) {
  const T = S.t[t], d = T.dono, nd = S.n[d]; nd.ts.splice(nd.ts.indexOf(t), 1); T.dono = w; S.n[w].ts.push(t); if (S.bat[t]) { for (const i of Object.keys(S.bat[t].l).map(Number)) casa(S, i, S.bat[t].l[i], t); delete S.bat[t]; }
  if (!nd.ts.length) { // nação deixa de existir
    S.n[w].din += Math.max(0, nd.din) * .5; nd.din = 0; for (const g of S.gue.filter(g => g.a === d || g.b === d)) { S.gue.splice(S.gue.indexOf(g), 1); liga(S, g.a, g.b, GUERRA, false); for (const k in S.bat) for (const x of [g.a, g.b]) if (x !== d && S.t[k]?.dono === d) volta(S, +k, x); }
    for (const g of S.gue.filter(g => g.por === d)) encerra(S, g); S.mov = S.mov.filter(m => m.i !== d); for (const k in S.bat) { delete S.bat[k].l[d]; if (!Object.keys(S.bat[k].l).length) delete S.bat[k]; } nd.tr = [];
    for (let k = 0; k < D.N; k++) liga(S, d, k, ALIADO | COMERCIO | SANCAO, false); if (d === S.eu) S.fim = { k: 'conquistado', por: w };
  }
}
export function conquista(S, k) {
  const b = S.bat[k], T = S.t[k], d = T.dono, nd = S.n[d], l = b.l, lider = x => S.gue.some(g => g.por == null && ((g.a === +x && g.b === d) || (g.b === +x && g.a === d))), w = l[k] ? k : +Object.keys(l).sort((x, y) => lider(y) - lider(x) || l[y] - l[x])[0], sobra = T.g; if (w !== S.eu && k !== S.eu && d === k && w !== k && TIPO[D.p[w].tipo].guerra < .02) return derruba(S, k, w); delete S.bat[k]; T.g = 0;
  passaTerritorio(S, k, w); T.g = l[w]; for (const i in l) if (+i !== w) casa(S, +i, l[i], k); if (nd.ts.length) casa(S, d, sobra * .4, k);
  T.agit = w === k ? 5 : 62; T.pib *= .88; T.fort = Math.max(0, T.fort - 1); if (w !== k) { S.n[w].infa += 8 + T.pib / S.pibMundo * 150; for (let j = 0; j < D.N; j++) if (j !== w && vivo(S, j)) mudaRel(S, w, j, -3); } S.n[w].mor += 6; if (nd.ts.length) nd.mor -= 12; else S.n[w].wx *= .7; // vencer alivia
  noticia(S, w === k ? `${O(k)} ${vb(k, 'recupera', 'recuperam')} seu território.` : `${O(w)} ${vb(w, 'conquista', 'conquistam')} ${o(k)}${d !== k ? `, que estava sob controle ${de(d)}` : ''}.`, w === S.eu || d === S.eu ? 'eu' : 'guerra', 1);
}
function derruba(S, k, w) { // o vencedor troca o governo e vai embora, sem anexar
  const T = S.t[k], n = S.n[k]; for (const i of Object.keys(S.bat[k].l).map(Number)) casa(S, i, S.bat[k].l[i], k); delete S.bat[k];
  for (const g of S.gue.filter(g => g.a === k || g.b === k)) { const x = g.a === k ? g.b : g.a; if (S.gue.includes(g)) paz(S, x, k, true); }
  T.g = Math.round(T.g * .4 + T.pop * .0003); T.pib *= .9; Object.assign(n, { apr: 45, mor: 0, wx: 20, ruim: 0 }); mudaRel(S, w, k, 90); S.n[w].infa += 6; gancho.novoLider?.(S, k);
  noticia(S, `${O(w)} ${vb(w, 'derruba', 'derrubam')} o governo ${de(k)} e ${vb(w, 'coloca', 'colocam')} aliados no poder.`, w === S.eu ? 'eu' : 'guerra', 1);
}
export function liberta(S, t, w) { // o jogador devolve um país conquistado, com governo novo
  const T = S.t[t], n = S.n[t], resto = T.g; T.g = 0; passaTerritorio(S, t, t); if (S.n[w].ts.length) casa(S, w, resto, t);
  T.g = Math.round(T.pop * .0004 + 200); T.agit = 0; delete T.pol; Object.assign(n, { din: T.pib * .01, imp: n.i0, soc: n.s0, inf: .03, mil: 1, apr: 50, wx: 0, infa: 0, mor: 6, bon: 0, tr: [], ruim: 0 }); gancho.novoLider?.(S, t);
  S.esp[`t${Math.min(w, t)}-${Math.max(w, t)}`] = S.dia + 1500;
}
export const abreComercio = (S, i, j) => liga(S, i, j, COMERCIO, true);
export const soltaA = (S, i, j) => liga(S, i, j, ALIADO, false);
export const aliaA = (S, i, j) => { liga(S, i, j, ALIADO, true); liga(S, i, j, SANCAO, false); };
function socorro(S) { // países amigos mandam armas e dinheiro a quem foi atacado
  for (const g of S.gue) { if (g.por != null || !vivo(S, g.a) || !vivo(S, g.b)) continue; const { a, b } = g; if (S.n[b].infa > 35) continue; let v = 0, q = 0;
    for (let k = 0; k < D.N; k++) if (k !== a && k !== b && vivo(S, k) && rel(S, k, b) > 20 && rel(S, k, a) < 0) { const p = pibDe(S, k); v += p; q++; if (k !== S.eu) S.n[k].din -= p * .0002; }
    if (!q) continue; const f = Math.min(1, v / S.pibMundo * 2), n = S.n[b]; n.din += Math.min(v * .0002, pibDe(S, b) * .02); n.q = Math.min(Math.max(n.q, 2.2), +(n.q + .014 * f).toFixed(3));
    if (b === S.eu && f > .05 && !falta(S, 'socorro')) { espera(S, 'socorro', 180); noticia(S, `${q === 1 ? 'Um país amigo manda' : q + ' países amigos mandam'} armas e dinheiro para a sua defesa.`, 'eu', 1); } }
}
function revolta(S, t) {
  const T = S.t[t], d = T.dono, resto = Math.round(T.g * .7), n = S.n[t]; T.g = 0; const vivoAntes = n.ts.length > 0;
  passaTerritorio(S, t, t); if (S.n[d].ts.length) casa(S, d, resto, t); T.g = Math.round(T.pop * .0006 + 200); T.agit = 0; if (!vivoAntes) Object.assign(n, { din: T.pib * .01, imp: n.i0, soc: n.s0, inf: .03, mil: 1, apr: 58, wx: 0, infa: 0, mor: 10, bon: 0, tr: [] }); mudaRel(S, d, t, -80); S.esp[`t${Math.min(d, t)}-${Math.max(d, t)}`] = S.dia + 240; if (guerra(S, d, t)) paz(S, d, t, true);
  S.n[d].mor -= 6; noticia(S, `Revolta ${em(t)}: o povo expulsa as tropas ${de(d)} e volta a ser independente.`, d === S.eu ? 'eu' : 'guerra', 1);
}

// ---------- exército ----------
export const custoRecruta = (S, i, n) => n * S.n[i].cs * .5;
export const vagas = (S, i) => Math.max(0, Math.floor(Math.min(teto(S, i) - total(S, i), Math.max(S.n[i].t0 * .2, popDe(S, i) * .0015) * (S.gue.some(g => g.b === i && g.por == null) ? 1.8 : 1) * (i === S.eu && S.g ? (S.g.leis.militar ? 1.5 : 1) * (gancho.mobiliza?.(S) ?? 1) : 1) - tropas(S, i)[3])));
export function recrutar(S, i, n) { n = Math.floor(n); if (n < 1) return erro('Escolha quantos soldados.'); if (n > vagas(S, i)) return erro(`Os quartéis só recebem mais ${vagas(S, i).toLocaleString('pt-BR')} recrutas agora.`); const c = custoRecruta(S, i, n); if (S.n[i].din < c) return erro('Falta dinheiro no tesouro.'); S.n[i].din -= c; S.n[i].tr.push([n, S.dia + 45]); return certo(`${n.toLocaleString('pt-BR')} recrutas em treino por 45 dias.`); }
export function dispensar(S, i, t, n) { n = Math.floor(n); if (S.t[t].dono !== i || S.bat[t]) return erro('Não dá para dispensar tropas aqui.'); n = Math.min(n, S.t[t].g); S.t[t].g -= n; return certo(`${n.toLocaleString('pt-BR')} soldados dispensados.`); }
export const custoModernizar = (S, i) => Math.max(5e6, total(S, i) * S.n[i].cs * .35);
export function modernizar(S, i) { const n = S.n[i], c = custoModernizar(S, i), k = `m${i}`; if (n.q >= 3) return erro('Seu exército já tem o melhor equipamento possível.'); if (falta(S, k)) return erro(`Entrega em andamento: faltam ${falta(S, k)} dias.`); if (n.din < c) return erro('Falta dinheiro no tesouro.'); espera(S, k, 60); n.din -= c; n.q = +(n.q + .07).toFixed(2); n.cs *= 1.03; return certo('Novo equipamento entregue às tropas.'); }
export const custoForte = (S, t) => Math.max(5e7, S.t[t].pib * .004) * (S.t[t].fort + 1);
export function fortificar(S, i, t) { const T = S.t[t], c = custoForte(S, t); if (T.dono !== i) return erro('O território não é seu.'); if (T.fort >= 5) return erro('Defesa no nível máximo.'); if (S.n[i].din < c) return erro('Falta dinheiro no tesouro.'); S.n[i].din -= c; T.fort++; return certo(`Defesa ${de(t)} no nível ${T.fort}.`); }
export const custoPacificar = (S, t) => Math.max(1e7, S.t[t].pib * .015);
export function pacificar(S, i, t) { const T = S.t[t], c = custoPacificar(S, t); if (T.dono !== i || T.agit <= 0) return erro('Não é preciso.'); if (falta(S, `a${t}`)) return erro(`Programa em andamento por ${falta(S, `a${t}`)} dias.`); if (S.n[i].din < c) return erro('Falta dinheiro no tesouro.'); espera(S, `a${t}`, 20); S.n[i].din -= c; T.agit = Math.max(0, T.agit - 14); return certo(`A agitação ${em(t)} caiu para ${Math.round(T.agit)}%.`); }
// Como o território ocupado é governado: 'mil' ocupação militar, 'aut' autonomia, 'int' integração
export const POLITICA = { mil: { nec: 1, imp: 1, ag: .4 }, aut: { nec: .4, imp: .35, ag: -2.4 }, int: { nec: .8, imp: .75, ag: -1.2 } };
export const precisaTropas = (S, t) => Math.max(200, Math.round(S.t[t].pop * .0014 * POLITICA[S.t[t].pol || 'mil'].nec));

// ---------- decisões que nascem da diplomacia (as do governo ficam em governo.js) ----------
const N0 = S => S.n[S.eu];
export function decisao(S, d) { // monta título, texto e opções de uma decisão pendente
  if (d.k === 'aliado') return { t: `${O(d.p[1])} ${vb(d.p[1], 'pede', 'pedem')} socorro`, x: `${O(d.p[0])} ${vb(d.p[0], 'atacou', 'atacaram')} ${o(d.p[1])}, seu aliado. Você vai cumprir o tratado?`, o: [['Entrar na guerra', `Guerra contra ${o(d.p[0])}`], ['Abandonar o aliado', 'A aliança acaba e o mundo confia menos em você']] };
  if (d.k === 'paz') return { t: `${O(d.p)} ${vb(d.p, 'propõe', 'propõem')} paz`, x: 'Se aceitar, cada lado fica com o que ocupa hoje e há trégua de um ano.', o: [['Aceitar a paz', 'A guerra termina'], ['Continuar a guerra', 'Seu povo se cansa mais']] };
  if (d.k === 'alianca') return { t: `${O(d.p)} ${vb(d.p, 'propõe', 'propõem')} aliança`, x: 'Se um for atacado, o outro é chamado para defender.', o: [['Assinar', 'Vocês viram aliados militares'], ['Recusar', 'A relação esfria um pouco']] };
  return gancho.decisao?.(S, d);
}
export function decidir(S, n) {
  const d = S.dec.shift(); if (!d) return; if (S.g) S.g.ult = S.dia; const e = S.eu;
  if (d.k === 'aliado') { const [a, b] = d.p; if (n === 0) { if (vivo(S, a) && vivo(S, b) && guerra(S, a, b)) { emGuerra(S, e, a, b); mudaRel(S, e, a, -50); mudaRel(S, e, b, 15); noticia(S, `${O(e)} ${vb(e, 'entra', 'entram')} na guerra para defender ${o(b)}.`, 'eu', 1); } } else { liga(S, e, b, ALIADO, false); mudaRel(S, e, b, -40); for (const k of aliados(S, e)) mudaRel(S, e, k, -10); } }
  else if (d.k === 'paz') { if (n === 0 && guerra(S, e, d.p)) paz(S, e, d.p); else N0(S).wx += 2; }
  else if (d.k === 'alianca') { if (n === 0) { if (!guerra(S, e, d.p) && vivo(S, d.p)) { liga(S, e, d.p, ALIADO, true); mudaRel(S, e, d.p, 12); noticia(S, `Aliança militar assinada com ${o(d.p)}.`, 'eu'); } } else mudaRel(S, e, d.p, -6); }
  else return gancho.decidir?.(S, d, n);
}

// ---------- computador ----------
function potAliados(S, j, i) { let s = 0; for (const k of aliados(S, j)) if (k !== i && !aliado(S, k, i)) s += Math.min(poder(S, k), fronteira(S, k, i) ? 1e12 : transporte(S, k) * S.n[k].q); return s; }
export const cambio = { s: 'US$', t: 1 }; // moeda em que o dinheiro aparece; as contas são sempre em dólar
// ajustes da partida; quem salvou antes deles continua com a dificuldade e o realismo que escolheu
export const aj = (S, k) => S.aj?.[k] ?? (k === 'povo' || k === 'mundo' ? S.dif ?? 1 : k === 'eco' ? 1 : k === 'ritmo' ? S.real || 2 : k === 'ver' ? (S.real > 2 ? 0 : 1) : S.real === 1 ? 0 : 1);
export const difDe = a => { const m = Math.log2(a.povo * a.mundo * a.eco) / 3; return m < -.5 ? .5 : m > .5 ? 2 : 1; };
function iaGuerra(S, i) {
  const p = D.p[i], T = TIPO[p.tipo]; if (S.dia < 90 || !T.guerra || inimigos(S, i).length || S.n[i].apr < 25 || rnd(S) > T.guerra * 1.5 * aj(S, 'mundo') * (p.ag / 80)) return;
  const alvo = new Set(); for (const t of S.n[i].ts) for (const v of D.m[t].viz) if (S.t[v].dono !== i) alvo.add(S.t[v].dono);
  if (p.tipo === 'Intervencionista' || p.tipo === 'Expansionista') for (let j = 0; j < D.N; j++) if (vivo(S, j) && D.mar[i] && D.mar[j] && dist(i, j) < (p.tipo === 'Expansionista' ? 2500 : 13000) && rel(S, i, j) < -25) alvo.add(j);
  const op = []; for (const j of alvo) {
    if (j === i || aliado(S, i, j) || falta(S, `t${Math.min(i, j)}-${Math.max(i, j)}`)) continue; const r = rel(S, i, j), infa = S.n[j].infa; if (r > T.rel + (infa > 50 ? 15 : 0)) continue;
    if (ogivas(S, j) && !(p.ogivas && r < -80 && rnd(S) < .12)) continue; if (aliados(S, j).some(k => k !== i && ogivas(S, k)) && rnd(S) > .07) continue; // guarda-chuva nuclear
    if (j === S.eu && S.dia < 240) continue;
    const terra = fronteira(S, i, j), meu = terra ? poder(S, i) * .8 : Math.min(poder(S, i) * .6, transporte(S, i) * S.n[i].q), dele = S.n[j].ts.reduce((s, t) => s + defesa(S, t), 0) + potAliados(S, j, i) * .5; if (meu / dele > 1.35) op.push([j, r - Math.min(3, meu / dele) * 5 - infa * .3]);
  }
  if (!op.length) return; op.sort((a, b) => a[1] - b[1]); const j = op[0][0]; if (j === S.eu && aj(S, 'mundo') < .9 && rnd(S) > .4) return; if (j === S.eu && gancho.ameaca) return gancho.ameaca(S, i); declarar(S, i, j);
  if (S.n[j].infa > 55) for (let k = 0; k < D.N; k++) if (k !== i && k !== S.eu && vivo(S, k) && !aliado(S, k, j) && !guerra(S, k, j) && rel(S, k, j) < -35 && D.p[k].fo > 40 && TIPO[D.p[k].tipo].guerra > 0 && rnd(S) < .35 * aj(S, 'mundo')) { emGuerra(S, k, j, i); noticia(S, `${O(k)} ${vb(k, 'entra', 'entram')} na coalizão contra ${o(j)}.`, j === S.eu ? 'eu' : 'guerra', 1); }
}
function iaOrdens(S, i) {
  const ini = inimigos(S, i); if (!ini.length) return; const n = S.n[i], lider = S.gue.some(g => (g.a === i || g.b === i) && g.por == null);
  for (const t of [...n.ts]) { // reforça quem está sob ataque
    if (S.bat[t] && S.bat[t].r > .8) for (const o of n.ts) if (o !== t && !S.bat[o] && S.t[o].g > 1500 && !S.mov.some(m => m.i === i && m.a === t)) { mover(S, i, o, t, S.t[o].g * .5); break; }
  }
  for (const o of [...n.ts]) {
    const T = S.t[o]; if (S.bat[o] || T.g < 400) continue; const livre = Math.max(0, T.g - (o !== i ? precisaTropas(S, o) : T.g * .35)); if (livre < 300) continue; let m = null, mr = 0;
    for (const a of D.m[o].viz) if (ini.includes(S.t[a].dono)) { const ja = S.bat[a]?.l[i] || 0, vem = S.mov.filter(x => x.a === a && x.i === i).reduce((s, x) => s + x.n, 0), r = (livre + ja + vem) * n.q / defesa(S, a); if (r > mr) { mr = r; m = a; } }
    if (m != null && mr > 1.1) { mover(S, i, o, m, livre); continue; }
    if (!D.mar[o] || (!lider && rnd(S) > .25)) continue; const cap = Math.min(transporte(S, i), livre * .8); if (cap < 300) continue; m = null; mr = 0;
    for (const j of ini) for (const a of S.n[j].ts) if (D.mar[a]) { let q = cap * n.q; if (S.bat[a]) for (const k in S.bat[a].l) q += S.bat[a].l[k] * S.n[k].q; for (const x of S.mov) if (x.a === a && x.i === i) q += x.n * n.q; const r = q / defesa(S, a) / (1 + dist(o, a) / 20000); if (r > mr) { mr = r; m = a; } }
    if (m != null && mr > 1.05) mover(S, i, o, m, cap);
  }
}
function iaMes(S, i) {
  const n = S.n[i], P = pibDe(S, i), T = total(S, i), g = inimigos(S, i).length > 0, p = D.p[i], tp = p.tipo;
  if (n.apr < 35) { n.imp = Math.max(n.i0 - .05, n.imp - .006); n.soc += .003; } else if (n.din < 0) n.imp = Math.min(n.i0 + .05, n.imp + .006);
  n.mil = g ? 1.2 : n.din < 0 ? .85 : 1; if (n.din < -P * .15 && !g) { const k = n.ts.find(t => !S.bat[t] && S.t[t].g > 500); if (k != null) S.t[k].g = Math.round(S.t[k].g * .97); n.soc = Math.max(.03, n.soc - .003); }
  if (g || (n.din > P * .05 && (p.ag > 45 || tp === 'Fortaleza') && T < teto(S, i) * .8)) { const q = Math.round(Math.max(T * (g ? .05 : .015), g ? popDe(S, i) * .0003 : 0)), c = custoRecruta(S, i, q); if (q > 0 && T + q < teto(S, i) && n.din - c > -P * .4) { n.din -= c; n.tr.push([q, S.dia + 45]); } }
  if (n.din > P * .07 && n.q < 2.8 && rnd(S) < .3) modernizar(S, i); if (n.din > P * .12) { n.din -= P * .01; n.bon = Math.min(1.5, n.bon + .1); }
  for (const t of n.ts) if (t !== i && S.t[t].agit > 45 && n.din > custoPacificar(S, t) * 2) pacificar(S, i, t);
  if (!g) iaGuerra(S, i); if (guerraAtiva(S, i)) return;
  if (rnd(S) < (tp === 'Diplomata' ? .1 : tp === 'Comerciante' ? .07 : .02)) { const j = Math.floor(rnd(S) * D.N); if (j !== i && vivo(S, j)) { if (j !== S.eu) acordo(S, i, j); if (rel(S, i, j) > 55 && !aliado(S, i, j) && !respostaAlianca(S, i, j) && !respostaAlianca(S, j, i)) { if (j === S.eu) { if (!S.dec.some(d => d.k === 'alianca')) S.dec.push({ k: 'alianca', p: i }); } else if (D.reg[i] === D.reg[j]) aliar(S, i, j); } } }
  if (tp === 'Comerciante' && n.din > P * .04 && rnd(S) < .12) { const v = [...new Set(n.ts.flatMap(t => D.m[t].viz.map(x => S.t[x].dono)))].filter(j => j !== i && j !== S.eu && !podeComprar(S, i, j) && !aliado(S, i, j) && n.din > custoInfluencia(S, i, j) * 2); if (v.length) { const j = v[Math.floor(rnd(S) * v.length)]; comprar(S, i, j); if (influencia(S, i, j) >= 100) anexar(S, i, j); } }
}
const guerraAtiva = (S, i) => inimigos(S, i).length > 0;

// ---------- passagem do tempo ----------
function mes(S, i) {
  const n = S.n[i]; if (!n.ts.length) return; const o = orcamento(S, i), eu = i === S.eu; n.din += o.saldo; const g = n.cr = crescimento(S, i);
  for (const t of n.ts) { const T = S.t[t]; T.pib *= 1 + g / 1200; T.pop *= 1.0007; if (t !== i) { const nec = precisaTropas(S, t); T.agit = cl(T.agit + (T.g < nec ? 7 * (1 - T.g / nec) : -2.2) + Math.max(0, n.imp - n.i0) * 30 - (n.soc - n.s0) * 15 + (T.pol ? POLITICA[T.pol].ag : 0), 0, 100); } }
  for (const t of [...n.ts]) if (t !== i && S.t[t].agit >= 100 && !S.bat[t] && n.ts.includes(t)) revolta(S, t); if (!n.ts.length) return;
  if (!(eu && S.g) && n.din < -o.pib * .9) { n.din = -o.pib * .3; n.mor -= 22; n.bon -= 3; noticia(S, `${O(i)} ${vb(i, 'dá', 'dão')} calote na dívida.`, eu ? 'eu' : 'mundo', 1); }
  if (!(eu && S.g)) n.apr = cl(n.apr + (alvoAprovacao(S, i) - n.apr) * .15, 0, 100); n.mor *= .9; n.bon *= .96; n.infa = Math.max(0, n.infa - .7);
  const ini = inimigos(S, i); if (ini.length) n.wx = Math.min(100, n.wx + .9 * cl(.2 + Math.max(...ini.map(j => poder(S, j))) / Math.max(1, poder(S, i)) * 1.4, .25, 1) * (eu ? aj(S, 'povo') < .9 ? .6 : aj(S, 'povo') > 1.2 ? 1.25 : 1 : 1)); else n.wx = Math.max(0, n.wx - 2.5); // guerra pequena cansa pouco
  for (let j = i + 1; j < D.N; j++) { const k = i * D.N + j, a = S.rel[k], b = D.rel0[k], mal = Math.max(0, n.infa - 30, S.n[j].infa - 30) / 20; if (guerra(S, i, j)) continue; mudaRel(S, i, j, (a > b + 1 ? (aliado(S, i, j) ? 0 : -.5) : a < b - 1 ? .5 : 0) * (rnd(S) < .5 ? 2 : 0) - mal); }
  let ns = 0, ult = 0; if (n.infa > 60) for (let x = 0; x < 3; x++) { const j = Math.floor(rnd(S) * D.N); if (j !== i && j !== S.eu && vivo(S, j) && rel(S, i, j) < -35 && !sancao(S, i, j) && !aliado(S, i, j) && !guerra(S, i, j)) { sancionar(S, j, i, true); ns++; ult = j; } }
  else if (n.infa < 25) for (let j = 0; j < D.N; j++) if (j !== S.eu && i !== S.eu && sancao(S, i, j) && rnd(S) < .1) sancionar(S, j, i);
  else if (i === S.eu && sancao(S, i, j) && autorSancao(S, i, j) !== S.eu && rel(S, i, j) > -20 && rnd(S) < .1) { sancionar(S, j, i); noticia(S, `${O(j)} ${vb(j, 'retira', 'retiram')} as sanções contra você.`, 'eu'); }
  if (eu && ns) noticia(S, ns === 1 ? `${O(ult)} ${vb(ult, 'impõe', 'impõem')} sanções contra você.` : `${ns} países impõem sanções contra você.`, 'eu');
  if (eu && S.g) gancho.mes(S, o); else if (n.apr < 12) { n.ruim++; if (eu && n.ruim >= 3) S.fim = { k: 'queda' }; else if (!eu && n.ruim >= 3) { n.apr = 42; n.mor = 8; n.imp = n.i0; n.soc = Math.max(n.soc, n.s0); n.ruim = 0; S.t[n.ts[0]].g = Math.round(S.t[n.ts[0]].g * .9); noticia(S, `Cai o governo ${de(i)}.`, 'mundo', 1); } } else n.ruim = 0;
  if (!eu) return iaMes(S, i);
  registra(S); vitoria(S);
}
export function progresso(S) {
  if ((S.meta === 'legado' || S.meta === 'economia' && S.alvo) && S.g) return gancho.progresso(S);
  const ts = S.n[S.eu].ts; if (S.meta === 'mundo') return { t: 'Controlar metade dos países do mundo', v: ts.length, m: Math.ceil(D.N / 2) };
  if (S.meta === 'economia') { const r = S.n.map((_, i) => i).filter(i => vivo(S, i)).sort((a, b) => pibDe(S, b) - pibDe(S, a)).indexOf(S.eu) + 1; return { t: 'Virar a maior economia do mundo', v: r, m: 1, pos: true }; }
  const R = D.reg[S.eu]; return { t: `Controlar 60% dos países: ${R}`, v: ts.filter(t => D.reg[t] === R).length, m: Math.ceil(D.reg.filter(x => x === R).length * .6) };
}
function vitoria(S) { if (S.livre || S.meta === 'legado') return; const p = progresso(S); if (p.pos ? p.v <= p.m && S.dia > 360 : p.v >= p.m) S.fim = { k: 'vitoria' }; }

export function passaDia(S) {
  if (S.fim) return; S.dia++; if (S.g) gancho.dia?.(S); if (S.fim) return;
  if (S.mov.length) { const ch = S.mov.filter(m => m.d1 <= S.dia); if (ch.length) { S.mov = S.mov.filter(m => m.d1 > S.dia); for (const m of ch) chega(S, m); } }
  for (const k of Object.keys(S.bat)) if (S.bat[k]) batalha(S, +k);
  for (let i = 0; i < D.N; i++) {
    const n = S.n[i]; if (n.tr.length && n.tr[0][1] <= S.dia) { const [q] = n.tr.shift(); if (n.ts.length) S.t[n.ts.includes(i) ? i : n.ts[0]].g += q; }
    if (i !== S.eu && i % 6 === S.dia % 6 && n.ts.length && S.gue.length) iaOrdens(S, i);
    if (i % 30 === S.dia % 30) mes(S, i); if (S.fim) return;
  }
  if (S.dia % 30 === 0) { S.pibMundo = S.t.reduce((a, t) => a + t.pib, 0); socorro(S);
    for (const g of [...S.gue]) { if (g.por != null || !S.gue.includes(g)) continue; const x = querPaz(S, g.a, g.b), y = querPaz(S, g.b, g.a);
      if (g.a === S.eu || g.b === S.eu) { const o = g.a === S.eu ? g.b : g.a; if (querPaz(S, o, S.eu) && rnd(S) < .3 && !falta(S, 'ofp' + o) && !S.dec.some(d => d.k === 'paz')) { espera(S, 'ofp' + o, 150); S.dec.push({ k: 'paz', p: o }); } }
      else if (S.dia - g.d > 90 && x && y && rnd(S) < .35) paz(S, g.a, g.b); }
  }
}
export function dataDe(dia) { return new Date(2027, 0, 1 + dia); }
