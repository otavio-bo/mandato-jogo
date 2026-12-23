// Eleições nos outros países: quem governa muda, a linha política muda, e a relação com você muda junto.
import * as M from './motor.js'; import * as G from './governo.js'; import { lider } from './politica.js'; import './economia.js';
const { D, rnd, noticia, vivo, O, o: O_, de, em } = M, { CENA, EXTRA } = G, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sorte = n => { let t = Math.imul(n | 0, 1597334677) ^ 3812015801; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const linha = (S, i, q = S.g.tr?.[i] || 0) => (sorte((S.g.sm ?? 7) % 1e6 + i * 613 + q * 104729) - .5) * 2.6; // -1,3 esquerda · 1,3 direita
export const nomeLinha = v => v < -.8 ? 'esquerda' : v < -.3 ? 'centro-esquerda' : v <= .3 ? 'centro' : v <= .8 ? 'centro-direita' : 'direita';
const longe = (S, v) => Math.abs(v - S.g.perfil.pos[0]), gosto = (S, v) => 9 - longe(S, v) * 9; // quem pensa parecido se entende melhor
export const combina = (S, i) => { const l = longe(S, linha(S, i)); return l < .6 ? 'parecida com a sua' : l < 1.3 ? 'diferente da sua' : 'oposta à sua'; };
const vizinho = (S, k) => S.n[S.eu].ts.some(t => D.m[t].viz.some(v => S.t[v].dono === k)), grandes = S => [...Array(D.N).keys()].filter(k => k !== S.eu && vivo(S, k)).sort((a, b) => M.pibDe(S, b) - M.pibDe(S, a)).slice(0, 12);
function troca(S, k, q) { // instala o governo novo e devolve quanto a relação mudou
  const a = gosto(S, linha(S, k)), g = S.g; (g.tr ??= {})[k] = q ?? (g.tr[k] || 0) + 1; const v = Math.round((gosto(S, linha(S, k)) - a) * .9); if (!M.guerra(S, S.eu, k)) M.mudaRel(S, S.eu, k, v); return v;
}
CENA.lnovo = (S, d, c) => {
  const j = c.j, l = lider(S, j), v = linha(S, j), op = longe(S, v) > 1.2; return { cena: 'Eleição no exterior', quem: [l.n, `${l.c}, ${M.nome(j)}. Linha: ${nomeLinha(v)}`], t: `Novo governo ${em(j)}`, x: `${l.n} venceu a eleição ${em(j)}, com uma linha ${combina(S, j)}. ${d.v > 3 ? 'A relação já começou melhor.' : d.v < -3 ? 'Os primeiros discursos falaram mal de você.' : 'Ainda ninguém sabe o que esperar.'}`, m: 'rel', rec: 0,
    o: [['Ligar para dar os parabéns', { r: 6, cap: -1 }], ['Convidar para uma visita com tapete vermelho', { r: 12, pib: -.01, g: { media: 1 } }], op ? ['Criticar o resultado em público', { r: -14, g: { [S.g.perfil.pos[0] > 0 ? 'emp' : 'trab']: 3 }, cap: 2 }] : ['Esperar os primeiros atos', { cap: 1 }]] };
};
CENA.linter = (S, d, c) => {
  const j = c.j, g = S.g, q0 = g.tr?.[j] || 0; let bom = q0 + 1, mau = q0 + 1; for (let q = q0 + 1; q < q0 + 14; q++) { if (longe(S, linha(S, j, q)) < longe(S, linha(S, j, bom))) bom = q; if (longe(S, linha(S, j, q)) > longe(S, linha(S, j, mau))) mau = q; }
  const nome = q => { const t = g.tr; g.tr = { ...t, [j]: q }; const n = lider(S, j).n; g.tr = t; return n; }, A = nome(bom), B = nome(mau), vence = (q, t) => { const v = troca(S, j, q); noticia(S, `${q === bom ? A : B} vence a eleição ${em(j)}.`, 'mundo', 1); return `${t} Relação ${v >= 0 ? '+' : '−'}${Math.abs(v)}.`; };
  return { cena: 'Eleição no exterior', t: `Uma eleição que mexe com você`, x: `${O(j)} ${M.vb(j, 'vota', 'votam')} em três semanas. ${A} é de ${nomeLinha(linha(S, j, bom))} e pensa como você. ${B} promete rever todos os acordos com o seu país.`, m: 'rel', rec: 2, tab: [[A, `${d.p}% nas pesquisas`, 'pos'], [B, `${100 - d.p}% nas pesquisas`, 'neg']], o: [
    ['Mandar ajuda em segredo', { pib: -.02, sorte: [() => .62 + (G.comp(S, 'rel') - 3) * .05, { fn: () => vence(rnd(S) < cl(d.p / 100 + .28, 0, .95) ? bom : mau, 'Ninguém descobriu nada.') }, { infa: 3, mundo: -3, g: { media: -3 }, fn: () => { const t = vence(mau, 'O dinheiro foi rastreado até o seu governo.'); M.mudaRel(S, S.eu, j, -14); return t; } }] }, 'Se descobrirem, a crise é grande'],
    [`Elogiar ${A} em público`, { cap: -2, fn: () => { const w = rnd(S) < cl(d.p / 100 + .06, 0, .95); const t = vence(w ? bom : mau, w ? 'O seu apoio ajudou um pouco.' : 'O seu apoio virou arma do outro lado.'); if (!w) M.mudaRel(S, S.eu, j, -7); return t; } }, 'Ajuda pouco e deixa claro o seu lado'], ['Não se meter', { mundo: 1, fn: () => vence(rnd(S) < d.p / 100 ? bom : mau, 'Eles decidiram sozinhos.') }]] };
};
// próxima eleição nacional de verdade, em ano e mês; os outros países recebem uma data fixa por partida, sempre com o mandato certo
const VOTA = { USA: 2811, BRA: 3010, FRA: 2704, DEU: 2902, GBR: 2908, CAN: 2910, AUS: 2805, JPN: 3002, KOR: 3006, MEX: 3006, ARG: 2710, IND: 2905, IDN: 2902, ITA: 2710, ESP: 2707, PRT: 2909, POL: 2710, ZAF: 2905, NGA: 2702, CHL: 2911, COL: 3006, PER: 3104, BOL: 3008, ECU: 2902, URY: 2910, PRY: 2804, ISR: 3010, PHL: 2805, TWN: 2801, KEN: 2708, GRC: 2706, SWE: 3009, NOR: 2909, FIN: 2704, NLD: 2910, BEL: 2906, AUT: 2909, CHE: 2710, HUN: 3004, CZE: 2910, NZL: 2911, CRI: 3002, PAN: 2905, GTM: 2706, HND: 2911, DOM: 2805, GHA: 2812, MYS: 2801 };
const MESES = 30.42, prazo = k => D.p[k].r.ter * 365;
export function diaVoto(S, k) { // quantos dias faltam para a próxima eleição do país k, contando de hoje (0 = neste mês)
  const v = VOTA[D.p[k].id], d0 = v ? Math.round(((Math.floor(v / 100) - 27) * 12 + v % 100 - .5) * MESES) : 45 + Math.floor(sorte((S.g.sm ?? 7) % 1e6 + k * 271) * prazo(k)), x = S.dia - d0; return x < 0 ? -x : (prazo(k) - x % prazo(k)) % prazo(k);
}
EXTRA.mes.push(S => {
  const g = S.g, gr = grandes(S); if (S.dia < 45) return; let cena = null; for (let k = 0; k < D.N; k++) {
    if (k === S.eu || !vivo(S, k) || D.p[k].r.reg !== 'd' || diaVoto(S, k) >= 30 || S.bat[k]) continue; // com o país invadido, ninguém vota
    const fica = S.n[k].apr > 52 && rnd(S) < .45; const perto = vizinho(S, k) || M.aliado(S, S.eu, k) && gr.includes(k), alvo = perto || gr.includes(k) || M.guerra(S, S.eu, k);
    if (alvo && !cena && !S.dec.length && !G.cedo(S) && !M.guerra(S, S.eu, k) && !M.falta(S, 'linter') && (perto || gr.indexOf(k) < 8)) { M.espera(S, 'linter', 500); cena = { k: 'linter', a: { j: k }, p: 38 + Math.floor(rnd(S) * 25) }; continue; }
    if (fica) { if (alvo) noticia(S, `${lider(S, k).n} vence a eleição ${em(k)} e continua no poder.`, 'mundo', perto ? 1 : 0); continue; }
    const v = troca(S, k); if (alvo) { noticia(S, `${lider(S, k).n} vence a eleição ${em(k)}. A linha é ${combina(S, k)}.`, 'mundo', perto ? 1 : 0); if (!cena && !S.dec.length && !G.cedo(S) && !M.falta(S, 'lnovo') && !M.guerra(S, S.eu, k)) { M.espera(S, 'lnovo', 170); cena = { k: 'lnovo', a: { j: k }, v }; } }
  } if (cena) S.dec.push(cena);
});
