// Guerra vista de quem governa: arsenal, comando, ordens de batalha, operações, economia de guerra e o balanço de cada conflito.
// O motor resolve as batalhas; aqui ficam os fatores do lado do jogador (ganchos combate, frota e mobiliza).
import * as M from './motor.js'; import * as G from './governo.js'; import { nomeNovo } from './nomes.js'; import './economia.js';
const { D, rnd, noticia, gancho } = M, { CENA, EXTRA, usd } = G, N = S => S.n[S.eu], cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), arr = (x, d = 1) => +x.toFixed(d), nf = x => Math.round(x).toLocaleString('pt-BR');
const certo = msg => ({ ok: true, msg }), erro = msg => ({ ok: false, msg });

// ---------- arsenal ----------
export const ARMA = { // c: preço de cada um em dólares, d: dias de entrega, min: menor pedido
  bli: { n: 'Blindados', c: 9e6, d: 150, min: 10, x: 'Abrem caminho nas batalhas por terra' },
  avi: { n: 'Aviões de combate', c: 8e7, d: 240, min: 4, x: 'Quem domina o céu perde menos gente' },
  nav: { n: 'Navios de guerra', c: 6.5e8, d: 420, min: 1, x: 'Levam tropas pelo mar e fazem bloqueio' },
  dro: { n: 'Drones', c: 1.5e5, d: 60, min: 100, x: 'Baratos, atingem longe e acabam rápido' },
  aa: { n: 'Baterias antiaéreas', c: 2.2e8, d: 200, min: 1, x: 'Derrubam aviões, mísseis e drones' },
};
// Valores aproximados por país: blindados, aviões, navios, drones, baterias. Os outros saem do tamanho e do gasto do exército.
const TAB = 'USA 4600 2600 230 9000 70|CHN 4800 2300 290 9000 220|RUS 3500 1300 190 30000 230|IND 4200 700 75 2500 90|PAK 2500 420 25 900 40|KOR 2200 480 80 900 45|PRK 4300 500 90 500 60|JPN 450 330 90 300 40|UKR 1100 110 2 60000 40|GBR 220 170 30 800 8|FRA 220 270 38 1200 10|DEU 320 210 21 600 12|ITA 200 200 32 400 10|ESP 320 160 25 200 8|POL 800 110 8 1500 14|TUR 2200 290 48 4000 25|GRC 1200 220 25 200 20|ISR 1300 320 14 3000 25|IRN 1900 300 40 8000 45|SAU 1000 380 16 500 35|EGY 3600 420 30 500 60|DZA 1800 230 25 400 45|MAR 900 90 8 300 10|BRA 290 75 14 200 4|ARG 230 30 14 60 2|CHL 240 80 12 80 5|COL 10 20 12 150 2|VEN 170 35 5 150 12|PER 150 40 14 40 3|MEX 40 6 10 100 1|CAN 75 85 16 100 2|AUS 60 100 17 300 4|IDN 330 70 34 150 5|VNM 1400 75 25 200 25|THA 400 90 14 100 4|TWN 900 380 30 1500 30|SGP 170 100 10 200 6|MYS 48 30 14 40 2|MMR 400 90 10 500 6|IRQ 400 60 0 100 4|ARE 350 130 11 400 12|QAT 120 90 7 100 8|ETH 300 35 0 150 6|NGA 200 35 8 200 2|ZAF 170 14 7 100 2|SDN 300 40 0 400 4|SWE 110 95 12 200 6|FIN 200 60 8 150 8|NOR 36 50 10 100 4|NLD 18 40 11 150 4|ROU 320 40 7 150 8|BLR 500 60 0 200 15|KAZ 300 100 0 60 12|AZE 400 30 4 400 14|SYR 500 20 0 200 5|PHL 10 12 8 40 3|CUB 300 20 2 10 8|PRT 34 28 5 60 2|BEL 0 45 2 60 2|DNK 44 30 5 80 2|CHE 130 55 0 50 6|AUT 56 15 0 30 1'.split('|').reduce((o, l) => { const [id, ...v] = l.split(' '); o[id] = v.map(Number); return o; }, {});
export function base0(S, j) {
  const t = TAB[D.p[j].id], K = Object.keys(ARMA); if (t) return Object.fromEntries(K.map((k, i) => [k, t[i]]));
  const n = S.n[j], h = n.t0 / 1.2, r = Math.sqrt(cl(n.cs / 3e4, .1, 3)); if (h < 1500) return { bli: 0, avi: 0, nav: D.mar[j] && h > 0 ? 1 : 0, dro: 0, aa: 0 };
  return { bli: Math.round(h * .0028), avi: Math.round(h * .00045 * r), nav: D.mar[j] ? Math.max(1, Math.round(h * .00011 * r)) : 0, dro: Math.round(h * .0024 * r), aa: Math.round(h / 24000 * r) };
}
export function arsenal(S, j) { // quanto cada país tem hoje
  if (j === S.eu) return S.g.arm ??= base0(S, j); const n = S.n[j], f = cl(M.total(S, j) / Math.max(1, n.t0 / 1.2), .12, 1.3) * (1 - (S.g.dano?.[j] || 0) / 100), b = base0(S, j); for (const k in b) b[k] = Math.round(b[k] * f); return b;
}
const precoF = S => cl(N(S).cs / 9e4, .4, 1) * (N(S).infa > 50 ? 1.35 : 1);
const redondo = x => { const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
export const lote = (S, k) => Math.max(ARMA[k].min, redondo(Math.max(1, base0(S, S.eu)[k] * .1))), custoArma = (S, k) => lote(S, k) * ARMA[k].c * precoF(S);
export const prazoArma = (S, k) => Math.round(ARMA[k].d * [1, .65, .4][S.g.eg || 0]);
export const semMar = (S, k) => k === 'nav' && !N(S).ts.some(t => D.mar[t]);
export function encomendar(S, k) {
  const g = S.g, c = custoArma(S, k), l = lote(S, k); g.ped ??= []; if (semMar(S, k)) return erro('Seu país não tem saída para o mar.'); if (g.ped.filter(p => p.k === k).length >= 3) return erro('As fábricas já têm três pedidos desses na fila.'); if (N(S).din < c) return erro('Falta dinheiro no tesouro.');
  N(S).din -= c; g.ped.push({ k, n: l, d: S.dia + prazoArma(S, k) }); G.mexe(S, { mil: 2, jovens: -.6 }); return certo(`Pedido feito: ${nf(l)} ${ARMA[k].n.toLowerCase()}. Chegam em ${prazoArma(S, k)} dias.`);
}
EXTRA.armas = S => { if (!S.g.arm) return 0; const b = base0(S, S.eu); let v = 0; for (const k in ARMA) v += Math.max(0, S.g.arm[k] - b[k]) * ARMA[k].c * precoF(S) * .045 / 12; return v; }; // manter o que foi comprado custa por mês

// ---------- comando ----------
export const ESTILO = {
  ousado: { n: 'Ataca sem medo', x: 'Avança mais rápido e perde mais soldados', pa: 1.08, av: 1.2, ba: 1.25 },
  cauto: { n: 'Poupa vidas', x: 'Avança devagar e perde bem menos soldados', av: .88, ba: .72 },
  tecnico: { n: 'Confia na tecnologia', x: 'Tira o máximo de aviões e drones', ar: 1.6 },
  povo: { n: 'Ídolo da tropa', x: 'Os quartéis adoram. Um dia pode querer o seu cargo', pa: 1.06, mil: 1.2 },
  logis: { n: 'Mestre da logística', x: 'Leva muito mais tropas pelo mar', tr: 1.4 },
};
const novoGen = (S, us = [], e) => { const l = Object.keys(ESTILO); e ??= l[Math.floor(rnd(S) * l.length)]; return { n: nomeNovo(D.p[S.eu], () => rnd(S), [S.g.perfil.nome, S.g.op?.n || '', ...us]), e, h: 2 + Math.floor(rnd(S) * 3) + (rnd(S) < .15 ? 1 : 0), d: S.dia }; };
export const general = S => S.g.gen ??= novoGen(S);
export function indicados(S) { const g = S.g; if (!g.genc) { const l = Object.keys(ESTILO).filter(e => e !== general(S).e).sort(() => rnd(S) - .5).slice(0, 3), us = [g.gen.n]; g.genc = l.map(e => { const x = novoGen(S, us, e); us.push(x.n); return x; }); } return g.genc; }
export function trocaGeneral(S, i) { const g = S.g, x = indicados(S)[i]; if (!x) return erro('Escolha um dos nomes.'); if (M.falta(S, 'gen')) return erro(`O comando mudou há pouco. Espere ${M.falta(S, 'gen')} dias.`); if (g.cap < 4) return erro('Falta capital político. São precisos 4.'); M.espera(S, 'gen', 90); g.cap -= 4; const v = g.gen; g.gen = { ...x, d: S.dia }; g.genc = null; G.mexe(S, { mil: v.e === 'povo' ? -8 : -3 }); noticia(S, `${x.n} assume o comando das Forças Armadas.`, 'eu'); return certo(`${x.n} assume o comando no lugar de ${v.n}.`); }

// ---------- forças no campo ----------
const parte = (x, y) => { const a = Math.pow(Math.max(0, x) + .5, .75), b = Math.pow(Math.max(0, y) + .5, .75); return a / (a + b); };
export function ceu(S, j, emCasa) { // quanto do céu é seu, de 0 a 1; quem joga em casa conta com as baterias
  const a = arsenal(S, S.eu), b = arsenal(S, j), q = N(S).q, w = S.n[j].q, ar = ESTILO[general(S).e].ar || 1; return parte(a.avi * q * (1 + (ar - 1) * .5) + (emCasa ? a.aa * 4 * q : 0), b.avi * w + (emCasa ? 0 : b.aa * 4 * w));
}
export const ORDEM = { // f força, av avanço, ba baixas suas, bd baixas deles, civ risco para civis
  nor: { n: 'Avançar com cuidado', x: 'Ritmo e perdas normais', f: 1, av: 1, ba: 1, bd: 1 }, ofe: { n: 'Atacar com tudo', x: 'Muito mais rápido, com quase o dobro de baixas', f: 1.08, av: 1.4, ba: 1.85, bd: 1.35 },
  cer: { n: 'Cercar e esperar', x: 'Metade do ritmo e metade das baixas', f: 1, av: .55, ba: .5, bd: .8 }, bom: { n: 'Bombardear antes', x: 'Poupa seus soldados, mata civis, e o mundo condena', f: 1.14, av: 1.15, ba: .62, bd: 1.25, civ: 1 },
}, DEFENDE = {
  nor: { n: 'Segurar a linha', x: 'Ritmo e perdas normais', f: 1, av: 1, ba: 1, bd: 1 }, con: { n: 'Contra-atacar', x: 'Empurra o inimigo, com mais baixas dos dois lados', f: 1.1, av: .7, vo: 1.6, ba: 1.55, bd: 1.6 },
  len: { n: 'Recuar lutando', x: 'Entrega terreno e salva soldados', f: 1, av: 1.3, ba: .5, bd: .8 }, cid: { n: 'Defender casa por casa', x: 'O inimigo trava, e a cidade sofre', f: 1.22, av: .7, ba: 1.1, bd: 1.2, civ: 1.4 },
};
const rivalDe = (S, k) => { const T = S.t[k], b = S.bat[k]; if (T.dono !== S.eu) return T.dono; const l = Object.keys(b?.l || {}).map(Number); return l.sort((x, y) => b.l[y] - b.l[x])[0]; };
export function fator(S, j, ata) { // quanto arsenal e comando mudam a sua força contra j
  const a = arsenal(S, S.eu), b = arsenal(S, j), q = N(S).q, w = S.n[j].q, e = ESTILO[general(S).e]; return cl((1 + (ceu(S, j, !ata) - .5) * .42 * (e.ar || 1) + (parte(a.bli * q, b.bli * w) - .5) * .2 + (parte(a.dro, b.dro) - .5) * .2 * (e.ar || 1)) * (e.pa || 1) * (1 + (general(S).h - 3) * .03), .65, 1.5);
}
gancho.combate = (S, k) => {
  const b = S.bat[k], e = S.eu, ata = !!b.l[e], j = rivalDe(S, k); if (j == null) return null; const g = S.g, T = S.t[k], st = ESTILO[general(S).e], O = (ata ? ORDEM : DEFENDE)[b.ord] || ORDEM.nor, f = fator(S, j, ata) * O.f, c = ceu(S, j, !ata), a = arsenal(S, e); let tot = 0; for (const i in b.l) tot += b.l[i]; const p = ata ? b.l[e] / tot : 1;
  a.avi = Math.max(0, a.avi * (1 - .0011 * (1 - c) * O.ba)); a.bli = Math.max(0, a.bli * (1 - .0014 * O.ba)); a.dro = Math.max(0, a.dro * .9965); g.dano ??= {}; g.dano[j] = arr(cl((g.dano[j] || 0) + .09 * c, 0, 75), 2);
  if (O.civ) { g.civ = (g.civ || 0) + Math.min(T.pop * 4e-7, 60) * O.civ; T.pib *= 1 - .0011 * O.civ; if (ata) N(S).infa = Math.min(100, N(S).infa + .11); } else g.civ = (g.civ || 0) + Math.min(T.pop * 5e-8, 8);
  const m = x => 1 + (x - 1) * p, ba = O.ba * (st.ba || 1); return ata ? { pa: m(f), pd: 1, av: m(O.av * (st.av || 1)), vo: 1, ba: m(ba), bd: m(O.bd) } : { pa: 1, pd: f, av: O.av, vo: O.vo || 1, ba: O.bd, bd: ba };
};
gancho.frota = S => { const b = base0(S, S.eu).nav, a = arsenal(S, S.eu).nav; return (b ? cl(a / b, .35, 3) : 1 + a * .2) * (ESTILO[general(S).e].tr || 1); };
gancho.mobiliza = S => [1, 1.3, 1.7][S.g.eg || 0];
export function ordenar(S, k, o) { const b = S.bat[k]; if (!b) return erro('Essa batalha já acabou.'); b.ord = o; return certo(`Nova ordem: ${(b.l[S.eu] ? ORDEM : DEFENDE)[o].n.toLowerCase()}.`); }
const minhas = S => Object.keys(S.bat).filter(k => S.bat[k].l[S.eu] || S.t[k].dono === S.eu), todas = (S, at, df) => { for (const k of minhas(S)) S.bat[k].ord = S.bat[k].l[S.eu] ? at : df; };

// ---------- operações ----------
export const OPG = {
  bases: { n: 'Atacar as bases aéreas', x: 'Destrói aviões e baterias no chão', cd: 25, q: S => arsenal(S, S.eu).avi >= 4, sem: 'Faltam aviões', p: (S, j) => cl(ceu(S, j) * 1.15 + .08, .08, .92), f: (S, j) => { machuca(S, j, 11); const a = arsenal(S, S.eu); a.avi *= .985; tira(S, j, .02); return 'As pistas deles estão em chamas.'; }, r: (S, j) => { const a = arsenal(S, S.eu), v = Math.max(1, Math.round(a.avi * .05)); a.avi = Math.max(0, a.avi - v); S.n[j].mor += 3; return v === 1 ? 'A defesa deles derrubou um avião seu.' : `A defesa deles derrubou ${v} aviões seus.`; } },
  depos: { n: 'Drones contra os depósitos', x: 'Queima munição e combustível deles', cd: 18, q: S => arsenal(S, S.eu).dro >= 60, sem: 'Faltam drones', p: (S, j) => { const a = arsenal(S, S.eu), b = arsenal(S, j); return cl(.35 + parte(a.dro, b.aa * 60 + b.dro) * .55, .1, .9); }, g: S => { const a = arsenal(S, S.eu); a.dro *= .86; }, f: (S, j) => { machuca(S, j, 6); tira(S, j, .025); S.n[j].mor -= 3; return 'Os depósitos explodiram, e a frente deles ficou sem munição.'; }, r: () => 'Quase todos os drones foram derrubados no caminho.' },
  luz: { n: 'Derrubar a rede elétrica', x: 'O povo deles pressiona pela paz. O mundo condena', cd: 40, q: S => arsenal(S, S.eu).dro + arsenal(S, S.eu).avi * 20 >= 100, sem: 'Faltam aviões e drones', p: (S, j) => cl(ceu(S, j) + .2, .12, .9), f: (S, j) => { for (const t of S.n[j].ts) S.t[t].pib *= .975; S.n[j].wx = Math.min(100, S.n[j].wx + 8); N(S).infa += 6; S.g.civ = (S.g.civ || 0) + 120; for (let k = 0; k < D.N; k++) if (k !== S.eu && k !== j) M.mudaRel(S, S.eu, k, -1); return 'Metade do país ficou no escuro. A ONU chamou o ataque de crime.'; }, r: S => { N(S).infa += 2; return 'Os mísseis caíram longe das usinas.'; } },
  radio: { n: 'Rádio e panfletos', x: 'Convida os soldados deles a desistir', cd: 30, q: () => true, p: (S, j) => cl(.45 + S.n[j].wx * .008, .3, .9), f: (S, j) => { S.n[j].mor -= 5; S.n[j].wx = Math.min(100, S.n[j].wx + 4); tira(S, j, .015); return 'Centenas de soldados deles largaram as armas.'; }, r: () => 'Ninguém deu ouvidos.' },
  forca: { n: 'Missão das forças especiais', x: 'Tenta capturar um comandante deles', cd: 60, q: S => M.total(S, S.eu) > 2000, sem: 'Seu exército é pequeno demais', p: (S, j) => cl(.3 + (N(S).q - S.n[j].q) * .14 + (general(S).h - 3) * .04, .12, .7), f: (S, j) => { S.n[j].mor -= 10; S.n[j].wx = Math.min(100, S.n[j].wx + 7); G.mexe(S, { mil: 5, apos: 2, media: 2 }); noticia(S, 'Forças especiais capturam um comandante inimigo.', 'eu', 1); return 'Missão cumprida, e todos voltaram.'; }, r: S => { S.g.fila.push({ d: S.dia + 3, id: 'gw_presos', a: {} }); return 'A equipe foi cercada, e parte dela caiu nas mãos do inimigo.'; } },
};
const machuca = (S, j, v) => { const d = S.g.dano ??= {}; d[j] = arr(cl((d[j] || 0) + v, 0, 80), 2); }, tira = (S, j, v) => { for (const t of S.n[j].ts) if (S.bat[t] || t === j) S.t[t].g = Math.round(S.t[t].g * (1 - v)); };
export const podeOp = (S, k) => OPG[k].q(S) ? '' : OPG[k].sem;
export function operacao(S, k, j) {
  const o = OPG[k], id = `og${k}${j}`; if (!M.guerra(S, S.eu, j)) return erro('Vocês não estão em guerra.'); if (M.falta(S, id)) return erro(`Prepare de novo em ${M.falta(S, id)} dias.`); if (!o.q(S)) return erro(o.sem + '.'); M.espera(S, id, o.cd); const p = o.p(S, j); o.g?.(S); return rnd(S) < p ? certo(o.f(S, j)) : erro(o.r(S, j));
}
export const podeBloquear = (S, j) => { const a = arsenal(S, S.eu).nav * N(S).q, b = arsenal(S, j).nav * S.n[j].q; return !S.n[j].ts.some(t => D.mar[t]) ? 'Eles não têm litoral' : a < 1 ? 'Você não tem navios' : a < b * .8 ? 'A marinha deles é mais forte' : ''; };
export function bloquear(S, j) { const b = S.g.bloq ??= {}; if (b[j]) { delete b[j]; return certo('Seus navios voltam para casa. O bloqueio acabou.'); } const x = podeBloquear(S, j); if (x) return erro(x + '.'); b[j] = S.dia; N(S).infa += 3; noticia(S, `Sua marinha fecha os portos ${M.de(j)}.`, 'eu', 1); return certo('Bloqueio em vigor. A economia deles vai sentir todo mês.'); }

// ---------- economia de guerra ----------
export const ECON = [['Vida normal', 'A guerra fica com os militares'], ['Mobilização parcial', 'Armas chegam em dois terços do prazo e o país cresce menos'], ['Economia de guerra', 'Armas e recrutas em massa. Falta produto nas lojas']];
export const podeMobilizar = S => M.inimigos(S, S.eu).length > 0 || !!S.g.am || (S.g.eg || 0) > 0;
export function mobilizar(S, m) { const g = S.g, v = g.eg || 0, c = Math.max(0, m - v) * 4; if (m === v) return erro('O país já está assim.'); if (!podeMobilizar(S)) return erro('Isso só vale em guerra ou sob ameaça.'); if (M.falta(S, 'eg')) return erro(`O país ainda está se adaptando. Espere ${M.falta(S, 'eg')} dias.`); if (g.cap < c) return erro(`Falta capital político. São precisos ${c}.`); g.cap -= c; g.eg = m; M.espera(S, 'eg', 30); noticia(S, m > v ? `O país entra em ${ECON[m][0].toLowerCase()}.` : m ? 'O país alivia o esforço de guerra.' : 'O país volta à vida normal.', 'eu', 1); return certo(`Em vigor: ${ECON[m][0].toLowerCase()}.`); }
{ const antes = EXTRA.cresce; EXTRA.cresce = S => [...(antes?.(S) || []), ['Esforço de guerra', -[0, .8, 2.3][S.g.eg || 0]]]; }

// ---------- dia e mês ----------
EXTRA.dia.push(S => {
  const g = S.g, e = S.eu; if (g.ped?.length) for (const p of g.ped.filter(p => p.d <= S.dia)) { g.ped.splice(g.ped.indexOf(p), 1); arsenal(S, e)[p.k] += p.n; noticia(S, `Entrega ao exército: ${nf(p.n)} ${ARMA[p.k].n.toLowerCase()}.`, 'eu'); }
  const ini = M.inimigos(S, e); if (!ini.length && !g.gu) return; g.gu ??= {}; for (const j of ini) g.gu[j] ??= { at: S.gue.some(q => q.por == null && q.a === e && q.b === j) ? 1 : 0, d: S.dia, b: N(S).baixas, t: N(S).ts.length, c: g.civ || 0, w: S.n[j].baixas };
  for (const j of Object.keys(g.gu)) if (!ini.includes(+j)) { const x = g.gu[j]; delete g.gu[j]; if (g.bloq) delete g.bloq[j]; const m = S.dec.find(d => d.k === 'fimg'), r = { d: S.dia - x.d, b: Math.round(N(S).baixas - x.b), w: Math.round(S.n[j].baixas - x.w), t: N(S).ts.length - x.t, c: Math.round((g.civ || 0) - x.c), at: x.at, v: x.v }; if (!M.vivo(S, +j)) { const c = base0(S, +j), a = arsenal(S, e); for (const k in c) a[k] += Math.round(c[k] * .12); } if (S.dia - x.d < 12) continue; if (m) { m.l.push(+j); m.r.w += r.w; m.r.at &&= r.at; m.r.v ||= r.v; } else S.dec.push({ k: 'fimg', l: [+j], r }); if (r.b < 1000 && (r.t > 0 || r.w > r.b * 3)) g.leve = 1; }
  if (!ini.length) { g.gu = null; g.fr = 0; if (g.eg) { g.eg = 0; noticia(S, 'Com a paz, o país volta à vida normal.', 'eu'); } return; }
  if (minhas(S).length) { if (!g.fr) g.fr = S.dia + 20; else if (g.fr <= S.dia && !S.dec.length) { g.fr = S.dia + 50; S.dec.push({ k: 'frente' }); } }
});
EXTRA.mes.push(S => {
  const g = S.g, e = S.eu, ini = M.inimigos(S, e), st = ESTILO[g.gen?.e]; if (st?.mil) G.mexe(S, { mil: st.mil }); if (g.dano) for (const j in g.dano) { g.dano[j] = arr(g.dano[j] * .94 - .4); if (g.dano[j] <= 0) delete g.dano[j]; } if (!ini.length) return;
  if (g.eg) { g.ind.infl = arr(g.ind.infl + [0, .1, .28][g.eg], 2); G.mexe(S, g.eg > 1 ? { media: -2.2, jovens: -2.4, baixa: -1.6, emp: -1.5, mil: 1.5 } : { media: -.8, jovens: -1, mil: .8 }); }
  const segurou = [];
  for (const j of ini) {
    if (g.bloq?.[j]) { if (podeBloquear(S, j)) { delete g.bloq[j]; noticia(S, `O bloqueio contra ${M.o(j)} foi rompido.`, 'eu', 1); } else { for (const t of S.n[j].ts) S.t[t].pib *= .986; S.n[j].wx = Math.min(100, S.n[j].wx + 2.5); S.n[j].din -= M.pibDe(S, j) * .002; } }
    const b = arsenal(S, j), perto = M.dist(e, j) < 3500 || b.nav > 25; if (!perto || b.avi + b.dro / 40 < 5 || rnd(S) > .55) continue; const passa = 1 - ceu(S, j, true), T = S.t[e]; if (T.dono !== e) continue;
    if (rnd(S) < passa * .9) { T.pib *= 1 - .006 * passa; g.civi = (g.civi || 0) + Math.round(20 + rnd(S) * 160 * passa); N(S).wx = Math.min(100, N(S).wx + 2 * passa); G.mexe(S, { baixa: -2 * passa, media: -2 * passa, mil: -1 }); noticia(S, `Mísseis e drones ${M.de(j)} atingem cidades do seu país.`, 'eu', 1); if (rnd(S) < .3) g.fila.push({ d: S.dia + 1, id: 'gw_capital', a: { j } }); } else segurou.push(M.de(j));
  }
  if (segurou.length) noticia(S, `Sua defesa antiaérea derruba ${segurou.length > 3 ? `ataques de ${segurou.length} países` : segurou.length > 1 ? `ataques ${segurou.slice(0, -1).join(', ')} e ${segurou.at(-1)}` : `um ataque ${segurou[0]}`}.`, 'eu');
});

// ---------- conversas ----------
const vez = (S, l) => l[Math.floor(S.dia / 50) % l.length]; // os relatórios vêm a cada 50 dias: nunca o mesmo texto duas vezes seguidas
export function conselho(S) { // [texto, opção] o que o comando pensa da guerra
  const b = minhas(S).map(k => ({ k, r: S.bat[k].r, av: S.bat[k].av, at: !!S.bat[k].l[S.eu], j: rivalDe(S, k) })).filter(x => x.j != null), g = general(S); if (!b.length) return ['A frente está calma.', 1]; const p = b[0], c = ceu(S, p.j, !p.at), ruim = b.filter(x => x.at ? x.r < .8 : x.r > 1.25).length;
  if (ruim > b.length / 2) return [vez(S, p.at ? ['Estamos gastando gente boa num ataque que não anda.', 'Tomamos a mesma colina três vezes. Eles também.', 'Posso continuar, mas alguém vai ter que explicar isso às famílias.'] : ['Eles são mais fortes. Precisamos de tropas ou de um acordo.', 'Recuamos mais um pouco. Sem reforço, vai ser assim de novo.', 'Minha gente luta bem. O que falta é gente.']), p.at ? 2 : g.e === 'ousado' ? 0 : 3]; if (c < .35) return [vez(S, ['O céu é deles. Sem aviões e baterias, cada passo custa caro.', 'Só andamos de noite. De dia, os drones deles enxergam tudo.']), 2]; if (N(S).wx > 35) return [vez(S, ['Os soldados estão cansados, e as famílias também.', 'Tem soldado que não vê os filhos há meses. Isso pesa.']), g.e === 'ousado' ? 0 : 3];
  if (g.e === 'ousado' || c > .65) return [vez(S, c > .65 ? ['O céu é nosso. É hora de apertar.', 'Nossos aviões voam sem resposta. Dá para ir mais rápido.', 'Eles já não levantam voo. Só falta a sua ordem.'] : ['Eles estão cambaleando. Me deixe atacar.', 'Achei um ponto fraco na linha deles. Quero ir agora.']), 0]; return [vez(S, ['Estamos no caminho certo. Só não podemos ter pressa.', 'Avançamos devagar e perdemos pouca gente. Eu manteria assim.', 'A linha aguenta. O plano está funcionando.']), 1];
}
CENA.frente = S => {
  const e = S.eu, b = minhas(S), ini = M.inimigos(S, e), g = S.g, gen = general(S), [t, rec] = conselho(S); if (!b.length || !ini.length) return { cena: 'Sala de guerra', t: 'A frente ficou calma', x: 'Nenhuma batalha em andamento hoje.', o: [['Seguir', { cap: 1 }]] };
  const j = rivalDe(S, b[0]) ?? ini[0], x = Object.values(g.gu || {})[0], c = Math.round(ceu(S, j, S.t[b[0]].dono === e) * 100);
  return { cena: 'Sala de guerra', t: 'Relatório da frente', x: `${gen.n}, no comando: “${t}”`, tab: [...b.slice(0, 3).map(k => { const y = S.bat[k], at = !!y.l[e]; return [at ? `Seu avanço ${M.em(+k)}` : `Avanço inimigo ${M.em(+k)}`, `${Math.round(y.av)}%`, at ? '' : 'neg']; }), ['Controle do céu', `${c}%`, c < 40 ? 'neg' : ''], ['Suas baixas nesta guerra', nf(N(S).baixas - (x?.b || 0)), ''], ['Cansaço do país com a guerra', `${Math.round(N(S).wx)}%`, N(S).wx > 35 ? 'neg' : '']],
    m: 'def', rec, o: [['Apertar em todas as frentes', { g: { mil: 3 }, fn: () => { todas(S, 'ofe', 'con'); return 'As tropas receberam ordem de atacar com tudo.'; } }, 'Mais rápido e com mais baixas'], ['Manter o plano', { cap: 1, fn: () => 'O plano segue como está.' }], ['Poupar soldados', { g: { mil: -1, baixa: 2 }, wx: -3, fn: () => { todas(S, 'cer', 'len'); return 'As tropas vão cercar, recuar quando preciso e esperar.'; } }, 'Mais lento e com menos baixas'], [`Propor um cessar-fogo ${M.ao(j)}`, { g: { mil: -3, jovens: 3 }, fn: () => M.pedirPaz(S, e, j, 'atual').msg }, 'Cada lado fica com o que ocupa']] };
};
CENA.fimg = (S, d) => {
  const r = d.r, l = d.l, nomes = l.length > 3 ? `${l.length} países` : l.map(M.o).join(' e '), meses = Math.max(1, Math.round(r.d / 30)), ganhou = r.t > 0 || (r.t === 0 && (!!r.v || (!r.at && r.w > r.b * 1.3))), perdeu = r.t < 0;
  return { cena: 'Fim da guerra', t: perdeu ? 'A guerra acabou, e doeu' : ganhou ? 'A guerra acabou, e você venceu' : 'A guerra acabou', x: `${meses === 1 ? 'Foi um mês' : `Foram ${meses} meses`} de combate contra ${nomes}.${r.at && !ganhou && !perdeu ? ' As fronteiras terminaram onde estavam.' : ''} O país espera um gesto seu.`, tab: [['Suas baixas', nf(r.b), ''], ['Baixas do inimigo', nf(r.w), ''], ['Civis mortos, estimativa', nf(r.c), r.c > 5000 ? 'neg' : ''], ['Territórios', r.t > 0 ? `+${r.t}` : r.t < 0 ? `−${-r.t}` : 'Sem mudança', r.t < 0 ? 'neg' : '']], m: 'def', rec: perdeu ? 1 : ganhou ? 0 : 1,
    o: [[perdeu ? 'Fazer um discurso de resistência' : 'Desfile da vitória', { pib: -.03, g: perdeu ? { mil: 4, apos: 2, jovens: -3 } : ganhou ? { mil: 7, apos: 5, trab: 2, jovens: -2 } : { mil: 3, media: -4 }, mundo: -1 }], ['Memorial para quem morreu', { pib: -.04, a: 2, g: { mil: 3 }, wx: -12 }], ['Dinheiro para veteranos e viúvas', { pib: -.25, g: { mil: 6, baixa: 4, apos: 2 }, wx: -8 }], ['Virar a página sem cerimônia', { g: { mil: -5, jovens: 2 } }]] };
};
