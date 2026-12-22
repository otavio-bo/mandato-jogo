// Jeitos diferentes de começar a partida, e a pandemia, que é um cenário com regras próprias.
import * as M from './motor.js'; import * as G from './governo.js';
const { D, rnd, noticia, vivo } = M, { CENA, EXTRA } = G, N = S => S.n[S.eu], cl = (x, a, b) => Math.max(a, Math.min(b, x)), arr = (x, d = 1) => +x.toFixed(d), n1 = x => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const ix = id => D.ix[id], humor = (S, v) => { for (const k in S.g.gr) { const x = S.g.gr[k]; x.m = cl(x.m + v, -30, 30); x.h = cl(x.h + v * .6, 0, 100); } N(S).apr = G.media(S); }, marca = (S, id, dias, a = {}) => S.g.fila.push({ d: S.dia + dias, id, a });
const vizinhoForte = S => { let m = -1, q = 0; for (let j = 0; j < D.N; j++) if (j !== S.eu && vivo(S, j) && !M.aliado(S, S.eu, j)) { const v = M.poder(S, j) * (1.2 - M.rel(S, S.eu, j) / 100) / Math.pow(M.dist(S.eu, j) + 600, 1.3) * (D.m[S.eu].viz.includes(j) ? 2.5 : 1); if (v > q) { q = v; m = j; } } return m; };

export const CENARIO = {
  normal: { n: 'O mundo como está', x: 'Janeiro de 2027, sem nenhuma grande crise.' },
  crise: { n: 'Crise econômica', x: 'O país está em recessão, com desemprego e dívida em alta.', f: S => { const g = S.g, i = g.ind; g.mun.cre = .4; N(S).bon -= 4.5; i.des = arr(i.des * 1.25 + 2.5); g.div *= 1.18; N(S).din *= .3; i.infl = arr(i.infl + 2); g.anc += 1.5; humor(S, -7); return 'As lojas estão vazias, e todo mundo conhece alguém que perdeu o emprego.'; } },
  pandemia: { n: 'Pandemia', x: 'Um vírus novo se espalha. Você decide entre fechar, abrir e vacinar.', f: S => { S.g.pan = { c: 1.2, v: 0, m: 0, i: 0, o: 0, d: S.dia, vac: S.dia + 290 + Math.floor(rnd(S) * 120), r: 1, q: S.dia + 6 }; S.g.mun.cre = 0; return 'Os primeiros casos já chegaram às capitais.'; } },
  fria: { n: 'Nova guerra fria', x: 'Estados Unidos e China dividiram o mundo, e os dois querem você.', f: S => { const a = ix('USA'), b = ix('CHN'), p = [a, b].filter(k => k !== S.eu); M.mudaRel(S, a, b, -90); for (let k = 0; k < D.N; k++) if (k !== a && k !== b && k !== S.eu) { const d = M.rel(S, k, a) - M.rel(S, k, b); if (Math.abs(d) > 12) M.mudaRel(S, k, d > 0 ? b : a, -28); } if (p.length === 2) for (const [q, i] of [[45, 0], [330, 1], [760, 0]]) marca(S, 'pressao', q, { j: p[i], z: p[1 - i] }); S.g.mun.cre = 2.2; return 'Cada país está escolhendo de que lado fica.'; } },
  rachado: { n: 'País rachado', x: 'Você venceu por um fio. O Congresso é hostil, e as ruas estão cheias.', f: S => { const g = S.g; humor(S, -9); g.cap = 22; for (const b of g.bl) if (!b.eu) b.hum = cl(b.hum - 26, -100, 100); if (g.op) g.op.f = 74; g.opf = 74; for (const r of G.regioes(S)) r.m = arr(r.i < 0 ? -11 : 2); marca(S, 'protesto', 60); return 'Metade do país não aceita você no cargo.'; } },
  ameaca: { n: 'Guerra na porta', x: 'O vizinho mais forte junta tropas perto da sua fronteira.', f: S => { const j = vizinhoForte(S); if (j < 0) return ''; M.mudaRel(S, S.eu, j, -45); S.g.vem = { j, d: S.dia + 50 }; return `Os satélites mostram movimento estranho ${M.em(j)}.`; } },
  petroleo: { n: 'Choque do petróleo', x: 'O barril passou de US$ 160. Quem produz ganha, e quem compra sofre.', f: S => { S.g.mun.oleo = 165; S.g.mun.cre = 1.4; S.g.anc += D.p[S.eu].r.petro > 4 ? .3 : 1.6; return 'As filas nos postos dobram o quarteirão.'; } },
};
export function aplicaCenario(S, k) { const c = CENARIO[k]; if (!c?.f) return; S.g.cen = k; const t = c.f(S); if (t) noticia(S, t, 'eu', 1); }

// ---------- pandemia ----------
export const MEDIDA = [['Tudo aberto', 'A economia respira, e o vírus também'], ['Regras parciais', 'Máscara, teste e menos gente por lugar'], ['Tudo fechado', 'Segura o vírus e derruba o comércio']];
export function medida(S, m) { const p = S.g.pan; if (!p) return { ok: false, msg: 'A pandemia já passou.' }; if (m === p.m) return { ok: false, msg: 'Essa regra já está valendo.' }; if (M.falta(S, 'med')) return { ok: false, msg: `Mudar toda hora confunde as pessoas. Espere ${M.falta(S, 'med')} dias.` }; M.espera(S, 'med', 20); p.m = m; return { ok: true, msg: `Nova regra em vigor: ${MEDIDA[m][0].toLowerCase()}.` }; }
export const custoVacina = S => G.pib(S) * .0035;
export function vacinar(S) { const p = S.g.pan, c = custoVacina(S); if (!p || p.vac > S.dia) return { ok: false, msg: 'A vacina ainda não existe.' }; if (p.r > 2.5) return { ok: false, msg: 'Você já comprou todas as doses disponíveis.' }; if (N(S).din < c) return { ok: false, msg: 'Falta dinheiro no tesouro.' }; N(S).din -= c; p.r += .8; G.mexe(S, { apos: 4, media: 2, baixa: 2 }); return { ok: true, msg: 'Mais doses compradas. A vacinação acelera.' }; }
const leitos = p => Math.round(cl(p.c / 7 * 100, 1, 260));
EXTRA.mes.push(S => {
  const g = S.g, p = g.pan; if (!p) return; if (!M.falta(S, 'variante') && S.dia - p.d > 120 && rnd(S) < .16) { M.espera(S, 'variante', 240); p.i = arr(p.i * .55); p.w = arr((p.w || 1) * 1.14, 2); noticia(S, 'Uma variante mais contagiosa do vírus se espalha.', 'mundo', 1); }
  const R = [2.35, 1.36, .66][p.m] * (p.w || 1) * (1 - p.v * .0082) * (1 - Math.min(.8, p.i * .0075)); p.c = arr(cl(p.c * R * (.88 + rnd(S) * .24) + .06, 0, 28), 2); p.i = arr(Math.min(100, p.i + p.c), 1);
  const mo = p.c * 1000 * .0042 * (1.45 - g.ind.sau / 100) * (p.c > 7 ? 1.7 : 1) * (1 - p.v * .006); p.o = arr(p.o + mo); if (p.vac <= S.dia) p.v = arr(Math.min(92, p.v + (2.2 + G.comp(S, 'sau') * .9 + g.ind.sau * .03) * p.r)); if (p.vac <= S.dia && !p.av) { p.av = 1; noticia(S, 'A primeira vacina contra o vírus foi aprovada.', 'mundo', 1); noticia(S, 'As primeiras doses chegam ao país.', 'eu', 1); }
  N(S).bon = cl(N(S).bon - [0, .24, .62][p.m] - p.c * .035, -7, 3); g.ind.sau = cl(g.ind.sau - p.c * .16, 0, 100); if (p.m === 2) g.ind.edu = cl(g.ind.edu - .25, 0, 100);
  G.mexe(S, { emp: [0, -1.2, -3.6][p.m], jovens: [0, -.6, -2.4][p.m], baixa: [0, -.3, -2][p.m], apos: -mo * .05 + p.m * .8, media: -mo * .035, trab: -mo * .03 - p.m * .5 });
  if (p.vac + 90 < S.dia && p.c < .45 && p.v > 50) { g.pan = null; g.panv = arr(p.o); G.mexe(S, G.todos(p.o < 150 ? 7 : 3)); noticia(S, 'Fim da emergência: a pandemia está controlada no país.', 'eu', 1); g.feitos.push({ d: S.dia, t: `A pandemia acabou, com ${Math.round(p.o)} mortes por 100 mil habitantes` }); }
});
EXTRA.dia.push(S => {
  const g = S.g, p = g.pan; if (p && p.q <= S.dia && !S.dec.length) { p.q = S.dia + 60; S.dec.push({ k: 'pan' }); }
  if (g.vem && g.vem.d <= S.dia) { const j = g.vem.j; g.vem = null; if (vivo(S, j) && !M.guerra(S, S.eu, j) && !M.aliado(S, S.eu, j)) { delete S.esp['am' + j]; M.gancho.ameaca(S, j); } }
});
CENA.pan = S => {
  const g = S.g, p = g.pan; if (!p) return { cena: 'Pandemia', t: 'A emergência acabou', x: 'Os hospitais voltaram ao normal.', o: [['Seguir', { a: 1 }]] };
  const mes = Math.floor((S.dia - p.d) / 30) + 1, tem = p.vac <= S.dia, muda = m => ({ fn: () => { p.m = m; M.espera(S, 'med', 20); }, ...[{ g: { emp: 4, jovens: 3, apos: -4 } }, { g: { emp: 1, apos: 1 } }, { g: { apos: 4, emp: -5, jovens: -3 } }][m] }), l = leitos(p);
  return { cena: 'Comitê da pandemia', t: `Mês ${mes} da pandemia`, x: l > 100 ? 'Não há mais vagas nos hospitais. Os médicos pedem uma decisão.' : tem ? 'A vacina existe. Agora é uma corrida contra o tempo.' : p.c < 1 ? 'Os casos caíram, e todos perguntam quando a vida volta ao normal.' : 'Os casos sobem toda semana. O comitê espera a sua palavra.', m: 'sau', rec: l > 80 && !tem ? 2 : p.c < 1 ? 0 : 1, tab: [['Pessoas doentes agora', `${n1(p.c)}%`, p.c > 4 ? 'neg' : ''], ['Leitos ocupados', `${l}%`, l > 100 ? 'neg' : ''], ['Mortes por 100 mil habitantes', n1(p.o), ''], ['Pessoas vacinadas', tem ? `${n1(p.v)}%` : 'Ainda sem vacina', '']],
    o: [...MEDIDA.map(([n, x], m) => [m === p.m ? `Manter: ${n.toLowerCase()}` : n, m === p.m ? { cap: 1 } : muda(m), x]), ...(tem && p.r <= 2.5 ? [['Comprar mais vacinas', { pib: -.35, g: { apos: 4, media: 2, baixa: 2 }, fn: () => { p.r += .8; } }, 'As regras continuam como estão']] : [])] };
};
