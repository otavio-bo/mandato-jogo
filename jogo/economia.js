// Setores da economia e comércio com o resto do mundo. Só regras; a tela fica em paineis2.js.
// As fatias de cada setor são estimativas (agropecuária, indústria, energia e mineração, turismo e tecnologia em % do PIB).
import * as M from './motor.js'; import * as G from './governo.js';
const { D, rnd, noticia, pibDe, popDe, vivo } = M, { EXTRA } = G;
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), arr = (x, d = 1) => +x.toFixed(d), ok = msg => ({ ok: true, msg }), erro = msg => ({ ok: false, msg });

export const SETOR = {
  campo: { n: 'Agro e alimentos', x: 'Lavoura, criação e pesca', gr: { campo: 2.2, jovens: -.4 } },
  ind: { n: 'Indústria', x: 'Fábricas e construção', gr: { trab: 1.5, emp: 1 } },
  ene: { n: 'Energia e mineração', x: 'Petróleo, luz e minérios', gr: { emp: 1.4, trab: .6, jovens: -1.2 } },
  tur: { n: 'Turismo', x: 'Hotéis, viagens e cultura', gr: { media: .7, trab: .7 } },
  tec: { n: 'Tecnologia', x: 'Programas, chips e pesquisa', gr: { jovens: 1.5, media: .6 } },
  ser: { n: 'Comércio e serviços', x: 'Lojas, bancos e transporte', gr: { emp: .8, media: .8 } },
};
export const NIVEL = ['Sem incentivo', 'Leve', 'Médio', 'Forte'], CUSTO = [0, 1, 2.2, 3.6], FORCA = [0, 2, 3.4, 4.4];
const T = { // campo, indústria, energia, turismo, tecnologia
  USA: [1, 14, 4, 3, 10], CHN: [7, 31, 6, 4, 9], IND: [17, 20, 5, 5, 8], BRA: [7, 16, 7, 4, 5], DEU: [1, 25, 3, 4, 6], JPN: [1, 25, 3, 4, 7], GBR: [1, 14, 3, 5, 8], FRA: [2, 15, 3, 8, 6], ITA: [2, 21, 3, 8, 4], CAN: [2, 16, 9, 4, 6], KOR: [2, 31, 3, 3, 12], RUS: [4, 19, 16, 2, 4], AUS: [3, 13, 14, 5, 5], ESP: [3, 17, 3, 13, 4], MEX: [4, 28, 5, 8, 3], IDN: [13, 26, 12, 4, 3], TUR: [6, 25, 4, 9, 3], SAU: [2, 16, 28, 6, 2], ARG: [7, 20, 6, 4, 4], ZAF: [3, 17, 10, 4, 3], NGA: [22, 14, 9, 1, 4], EGY: [12, 24, 9, 8, 3], THA: [9, 30, 5, 14, 3], VNM: [12, 32, 5, 7, 6], PHL: [9, 25, 4, 7, 7], MYS: [8, 26, 11, 7, 8], POL: [3, 27, 4, 3, 5], UKR: [9, 17, 6, 1, 5], IRN: [12, 20, 20, 2, 3], ISR: [1, 16, 3, 2, 18], TWN: [1, 35, 2, 3, 20], SGP: [.1, 22, 2, 5, 11], CHE: [1, 24, 2, 3, 9], NLD: [2, 15, 3, 4, 8], SWE: [1, 20, 4, 3, 9], NOR: [2, 12, 25, 4, 5], PRT: [2, 17, 3, 15, 4], GRC: [4, 12, 4, 18, 3], CHL: [4, 17, 16, 3, 3], COL: [9, 18, 8, 4, 3], PER: [7, 20, 14, 4, 2], NZL: [6, 17, 3, 7, 5], IRL: [1, 33, 2, 3, 19], ARE: [1, 18, 18, 12, 5], QAT: [.3, 17, 38, 5, 2], KWT: [.5, 12, 42, 1, 2], PAK: [23, 18, 4, 2, 3], BGD: [11, 32, 3, 1, 2], ETH: [35, 22, 3, 3, 1], KEN: [21, 14, 4, 5, 4], MAR: [11, 22, 5, 8, 3], MDV: [5, 8, 2, 40, 1], BHS: [1, 9, 2, 38, 1], ATG: [2, 14, 2, 36, 1], LCA: [2, 9, 3, 38, 1], SYC: [3, 8, 2, 32, 1], CPV: [5, 13, 3, 24, 2], FJI: [9, 14, 3, 25, 1], JAM: [8, 14, 4, 22, 2], HRV: [3, 17, 3, 17, 5], ISL: [5, 15, 6, 14, 6], CUB: [3, 20, 3, 9, 2], KHM: [17, 34, 3, 11, 1], VAT: [0, 5, 1, 48, 1], MCO: [0, 12, 1, 26, 4], SMR: [0, 30, 2, 17, 4], AND: [1, 10, 3, 33, 4],
};
const ric = S => cl(Math.log10(Math.max(G.pib(S) / Math.max(1, popDe(S, S.eu)), 800) / 800) / 2, 0, 1);
export function setores(S) { // cria na primeira vez; partidas antigas também ganham
  const g = S.g; if (g.set) return g.set; const p = D.p[S.eu], r = p.r, q = ric(S), t = T[p.id]?.map(x => x / 100) || [cl(.32 * Math.pow(1 - q, 1.3) * (.5 + (100 - r.urb) / 80) + .01, .003, .42), .1 + .09 * q, cl(r.petro / 100 * .95 + .03, .02, .6), .035, .012 + .05 * q * q];
  const k = Math.min(1, .8 / t.reduce((a, b) => a + b, 0)), f = t.map(x => x * k); f.push(1 - f.reduce((a, b) => a + b, 0)); g.set = Object.fromEntries(Object.keys(SETOR).map((n, i) => [n, { p: arr(f[i], 5), i: 0, v: 0 }])); g.saf = 0; return g.set;
}

// ---------- comércio exterior ----------
let LIN = { eu: -1 }; const linha = S => { if (LIN.eu !== S.eu) { const e = S.eu, b = D.p[e].blocos || []; LIN = { eu: e, d: D.p.map((p, j) => j === e ? 0 : Math.pow(M.dist(e, j) + 500, -.95) * Math.sqrt(Math.min(130, p.comercio || 50) / 45) * (p.id === 'CHN' && /América do Sul|África|Oriente|Oceania|Pacífico|Sudeste/.test(D.reg[e]) ? 1.9 : 1) * ((p.blocos || []).some(x => b.includes(x)) ? 1.35 : 1) * (D.m[e].viz.includes(j) ? 1.3 : 1)) }; } return LIN.d; };
const fator = (S, j) => M.guerra(S, S.eu, j) ? 0 : M.sancao(S, S.eu, j) ? .12 : (M.comercio(S, S.eu, j) ? 1.3 : 1) * (M.rel(S, S.eu, j) < 0 ? Math.max(.12, 1 + M.rel(S, S.eu, j) / 105) : 1 + M.rel(S, S.eu, j) / 350);
export function parceiros(S) { // [[país, fatia do comércio hoje, fator]] e quanto o comércio total mudou desde a posse
  const d = linha(S), l = []; let a = 0, b = 0; for (let j = 0; j < D.N; j++) if (j !== S.eu && vivo(S, j)) { const w = d[j] * Math.pow(pibDe(S, j), .85), f = fator(S, j); a += w * f; b += w; l.push([j, w * f, f, w]); }
  for (const x of l) { x[1] = a ? x[1] / a : 0; x[3] = b ? x[3] / b : 0; } l.sort((x, y) => y[1] - x[1]); return { l, ab: b ? a / b : 1 };
}
export const abertura = S => { const q = parceiros(S), g = S.g; g.ab0 ??= arr(q.ab, 4); return (q.ab / g.ab0 - 1) * 100; };
export function comercioExterior(S) { // o que pesa no crescimento: [ganho com acordos, perda com sanções e guerras]
  let g = 0, p = 0; for (const [j, , f, w] of parceiros(S).l) { if (f < .2) p += w; else if (M.comercio(S, S.eu, j)) g += w; } return [Math.min(.9, g * 1.1), -Math.min(7, p * 6)];
}

// ---------- o que ajuda e o que atrapalha cada setor ----------
const imagem = S => { let r = 0, m = 0; for (let k = 0; k < D.N; k++) if (k !== S.eu && vivo(S, k)) { r += M.rel(S, S.eu, k) - D.rel0[S.eu * D.N + k]; m++; } return m ? r / m : 0; };
export function motivosSetor(S, k) { // [[motivo, pontos por ano, é novo para o crescimento do país]]
  const g = S.g, i = g.ind, z = g.ind0, t = g.tax, u = g.tax0, q = setores(S)[k], l = [], add = (n, v, x) => { if (Math.abs(v) >= .05) l.push([n, cl(v, -12, 12), x ? 1 : 0]); }, jur = i.juros - i.infl - (z.juros - z.infl), oleo = g.mun.oleo / 75 - 1, com = g.ab1 || 0;
  if (k === 'campo') { add('Safra deste ano', g.saf || 0, 1); add('Estradas e portos', (i.inf - z.inf) * .12); add('Juros', -jur * .3); add('Tarifa de importação', (t.imp - u.imp) * 14); add('Natureza conservada', (i.amb - z.amb) * .05); add('Vendas para fora', com * .08); }
  if (k === 'ind') { add('Juros', -jur * .4); add('Imposto das empresas', -(t.emp - u.emp) * 30); add('Preço da energia', -oleo * 2.5); add('Infraestrutura', (i.inf - z.inf) * .1); add('Tarifa de importação', (t.imp - u.imp) * 8); add('Vendas para fora', com * .1); }
  if (k === 'ene') { add('Preço do petróleo', oleo * (D.p[S.eu].r.petro > 4 ? 7 : 1.5)); add('Regras ambientais', -(i.amb - z.amb) * .06); add('Vendas para fora', com * .08); }
  if (k === 'tur') { add('Segurança', (i.seg - z.seg) * .18); add('Imagem no mundo', imagem(S) * .22 - S.n[S.eu].infa * .07, 1); add(S.bat[S.eu] ? 'Guerra em casa' : 'País em guerra', S.bat[S.eu] ? -12 : M.inimigos(S, S.eu).length ? -4 : 0, 1); add('Aeroportos e estradas', (i.inf - z.inf) * .08); add('Natureza conservada', (i.amb - z.amb) * .06); }
  if (k === 'tec') { add('Educação', (i.edu - z.edu) * .2); add('Verba da ciência', (g.gas.cie - g.gas0.cie) * 5); add('Liberdade', (i.lib - z.lib) * .07); add('Imposto das empresas', -(t.emp - u.emp) * 20); add('Fábrica nacional de chips', g.prontas.includes('chips') ? 4 : 0); }
  if (k === 'ser') { add('Bolso das famílias', (S.n[S.eu].cr - g.pot) * .5); add('Inflação', -(i.infl - z.infl) * .15); add('Desemprego', -(i.des - z.des) * .5); add('Imposto sobre consumo', -(t.cons - u.cons) * 35); }
  add('Seu incentivo', FORCA[q.i], 1); add('Acontecimentos recentes', q.e || 0, 1); return l.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
}
export const ritmo = (S, k) => cl(S.n[S.eu].cr + motivosSetor(S, k).reduce((a, x) => a + x[1], 0) * .6, -18, 16);
export const custoSetor = (S, k, i = setores(S)[k].i) => setores(S)[k].p * CUSTO[i]; // % do PIB por ano
export const incentivos = S => S.g.set ? Object.keys(SETOR).reduce((a, k) => a + custoSetor(S, k), 0) : 0;
export const forcaSetores = S => S.g.set ? cl(Object.keys(SETOR).reduce((a, k) => a + S.g.set[k].p * motivosSetor(S, k).reduce((b, x) => b + (x[2] ? x[1] : 0), 0), 0) * .28, -1.6, 1.6) : 0;
export function incentivar(S, k, i) {
  const q = setores(S)[k]; i = cl(Math.round(i), 0, 3); if (i === q.i) return erro('O setor já está nesse nível.'); if (M.falta(S, 'inc' + k)) return erro(`Espere ${M.falta(S, 'inc' + k)} dias para mudar de novo.`);
  const sobe = i > q.i, gr = {}; for (const n in SETOR[k].gr) gr[n] = SETOR[k].gr[n] * (i - q.i) * (sobe ? 1.2 : 2); G.mexe(S, gr); q.i = i; M.espera(S, 'inc' + k, 60); return ok(sobe ? `${SETOR[k].n}: incentivo ${NIVEL[i].toLowerCase()} em vigor.` : i ? `Incentivo reduzido: ${SETOR[k].n.toLowerCase()}.` : `Fim do incentivo: ${SETOR[k].n.toLowerCase()}.`);
}
EXTRA.gasto = S => incentivos(S);
EXTRA.cresce = S => { const [a, b] = comercioExterior(S); return [['Acordos comerciais', a], ['Sanções e guerras com clientes', b], ['Setores da economia', forcaSetores(S)]]; };
EXTRA.grupo = (S, k) => { let v = 0; if (S.g.set) for (const n in SETOR) v += (SETOR[n].gr[k] || 0) * S.g.set[n].i * Math.min(1.6, .5 + S.g.set[n].p * 5); return ['Incentivos aos setores', v]; };
EXTRA.mes.push(S => {
  const g = S.g, s = setores(S); g.ab1 = arr(abertura(S), 2); const m = M.dataDe(S.dia).getMonth(); if (m === 1 && !M.falta(S, 'safra')) { M.espera(S, 'safra', 300); g.saf = arr(cl((rnd(S) + rnd(S) - 1) * 5 + (g.ind.amb - g.ind0.amb) * .03, -5, 5)); if (s.campo.p > .05 && Math.abs(g.saf) > 2) noticia(S, g.saf > 0 ? 'A safra deste ano deve ser uma das maiores da história.' : 'A seca castiga as lavouras, e a safra deste ano vai cair.', 'eu', 1); }
  let t = 0; const cr = S.n[S.eu].cr; for (const k in s) { const q = s[k], r = ritmo(S, k); q.v = arr(r); q.p = Math.max(.0001, q.p * (1 + (r - cr) / 1200)); t += q.p; q.e = Math.abs(q.e || 0) < .1 ? 0 : arr(q.e * .94, 2); } for (const k in s) s[k].p = arr(s[k].p / t, 5);
  g.ind.amb = cl(g.ind.amb - (s.campo.i + s.ene.i) * .03, 0, 100);
});
