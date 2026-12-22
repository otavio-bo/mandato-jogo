// Painéis de pessoas: retratos, oposição, regiões, campanha e líderes de fora.
import * as M from './motor.js'; import * as G from './governo.js'; import * as Q from './politica.js'; import * as Li from './lideres.js';
import { mulher } from './nomes.js'; import { U, E, nf, usd, pc, barra } from './estado.js'; import { bt, dt } from './paineis.js';

// ---------- retrato desenhado a partir do nome ----------
const TINTA = ['#22302e', '#4a372a', '#7d8481', '#33271f', '#5d4a38', '#9b9f9a'], ROUPA = ['#2c4a63', '#5b3a4c', '#3c5a45', '#4b4f58', '#6b4a2f', '#33505a'], FUNDO = ['#dce5dd', '#e6e0d3', '#d8e2e8', '#e8dcd8', '#dfe0ea'];
export const CABELO = ['Curto', 'De lado', 'Longo', 'Médio', 'Coque', 'Cacheado'], TOM = ['Escuro', 'Castanho', 'Grisalho', 'Café', 'Castanho claro', 'Branco'];
export const corCab = i => TINTA[i];
export function rosto(nome, t = 56, r = U.S && nome === U.S.g.perfil.nome ? U.S.g.perfil.ros : null) { // r: [cabelo, cor, óculos] escolhidos pela pessoa
  let h = 7; for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0; const p = (n, k) => Math.floor(h / k) % n, cab = TINTA[r ? r[1] : p(6, 3)], c = r ? r[0] : mulher(nome) ? [2, 3, 4, 5, 2, 3][p(6, 17)] : [0, 1, 0, 1, 5, 0][p(6, 17)], W = Math.round(t * .84), larg = 8.6 + p(3, 41) * .5;
  const tras = { 2: '<path d="M12.6 23C11 7 37 7 35.4 23L37 41H11z"/>', 3: '<path d="M12.4 24C10.6 8 37.4 8 35.6 24L36 32H12z"/>', 4: '<circle cx="24" cy="8" r="4.6"/>' }[c] || '';
  const frente = ['<path d="M14.6 21C13.6 9.6 34.4 9.6 33.4 21 32 16.4 29 15 24 15S16 16.4 14.6 21z"/>', '<path d="M14.4 22C13 8.6 31 6.8 34 15c.5 3 .1 5-.4 7-.6-4.6-2.6-6.6-5.6-7-5 2-9.5 1.2-11.8 2.2-1.2 1.6-1.5 3-1.8 4.8z"/>', '<path d="M14.6 22C14 10 34 10 33.4 22 31 16 27 14.8 23 14.8 20 15.5 16.5 17 14.6 22z"/>', '<path d="M14.4 21C14 10 34 10 33.6 21c-2-1.8-17-1.8-19.2 0z"/>', '<path d="M14.6 21C14 10.4 34 10.4 33.4 21 31 15.6 28 14.6 24 14.6S17 15.6 14.6 21z"/>', '<circle cx="17" cy="15" r="4"/><circle cx="21.5" cy="12" r="4.3"/><circle cx="26.5" cy="12" r="4.3"/><circle cx="31" cy="15" r="4"/>'][c];
  return `<svg class="rosto" width="${W}" height="${t}" viewBox="0 0 48 57" aria-hidden="true"><rect width="48" height="57" fill="${FUNDO[p(5, 7)]}"/><path d="M48 0v57H20z" fill="#fff" opacity=".45"/><g fill="${cab}">${tras}</g><path d="M5 57c0-12 8-16.5 19-16.5S43 45 43 57z" fill="${ROUPA[p(6, 53)]}"/><path d="M5 57c0-12 8-16.5 17-16.5L18 57z" fill="#000" opacity=".2"/><path d="M20 33h8v8.5l-4 4-4-4z" fill="#cbbfab"/><path d="M19.5 41l4.5 5 4.5-5 2.5 2.5-7 9-7-9z" fill="#fbfaf6"/><ellipse cx="${24 - larg}" cy="25" rx="1.7" ry="2.6" fill="#d3c7b3"/><ellipse cx="${24 + larg}" cy="25" rx="1.7" ry="2.6" fill="#efe6d6"/><ellipse cx="24" cy="24" rx="${larg}" ry="11.5" fill="#ddd2bf"/><ellipse cx="25.3" cy="23.8" rx="${larg - 1.3}" ry="11.2" fill="#f6f0e4"/><path d="M24.4 25.5l1.3 3.2-1.9.3" fill="none" stroke="#a8977d" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19.5" cy="28.5" r="1.8" fill="#e3a48c" opacity=".35"/><circle cx="29.2" cy="28.5" r="1.8" fill="#e3a48c" opacity=".35"/><g fill="${cab}">${frente}</g><g stroke="#22302e" stroke-width="1.2" fill="none" stroke-linecap="round"><path d="M20 24.5v.6M28 24.5v.6" stroke-width="2"/><path d="M18.3 21.5h3.2M26.5 21.5h3.2M21.5 ${30 + p(2, 97) * .4}q2.5 ${p(3, 71) * .9}  5 0"/>${(r ? r[2] : p(10, 29) < 3) ? '<circle cx="20" cy="24.8" r="2.9"/><circle cx="28" cy="24.8" r="2.9"/><path d="M22.9 24.5h2.2"/>' : ''}</g></svg>`;
}
export const pessoa = (n, x, extra = '') => `<div class="pessoa">${rosto(n)}<div><b>${E(n)}</b><span>${E(x)}</span>${extra}</div></div>`;

// ---------- oposição ----------
export function oposicao() {
  const S = U.S, g = S.g; if (!g.op) return ''; const o = g.op, T = Q.TEMA[o.t], v = Math.round(G.pesquisa(S));
  return `<section id="oposicao"><h3>Oposição</h3>${pessoa(o.n, Q.papelOp(S))}<div><div class="ind"><span>Força</span>${barra(o.f, 100, 'r')}<b>${nf(o.f)}</b><em></em></div></div><p class="sub">Oposição ${Q.forcaOp(o.f)}. O assunto preferido hoje: ${T.n}.${G.temVoto(S) && !g.el ? ` Se a eleição fosse hoje, você teria ${v}% dos votos.` : ''}</p><div class="grade">${Object.entries(Q.CONTRA).filter(([, c]) => !c.q || c.q(S)).map(([k, c]) => { const f = M.falta(S, 'op-' + k); return bt('contra', c.n, { x: f ? `De novo em ${f} dias` : c.x + (c.cap ? `. Usa ${c.cap} de capital` : ''), off: f > 0 || g.cap < (c.cap || 0), d: `data-k="${k}"` }); }).join('')}</div></section>`;
}

// ---------- regiões ----------
export function regioes() {
  const S = U.S, g = S.g, ag = g.ag > S.dia;
  return `<section id="regioes"><h3>Regiões do país</h3>${G.regioes(S).map((r, i) => { const a = G.aprovRegiao(S, r), fv = M.falta(S, 'rv' + i), fb = M.falta(S, 'rb' + i), cl_ = r.m > 4 ? 'O clima é bom' : r.m < -4 ? 'O clima é ruim' : 'O clima é normal';
    return `<details class="gr" data-k="r-${i}" ${U.abertos.has('r-' + i) ? 'open' : ''}><summary><b>${E(r.n)}</b><span>${nf(a)}%</span>${barra(a, 100, a < 35 ? 'r' : '')}<small>${nf(r.p * 100)}% da população. ${cl_}</small></summary><div>${pessoa(r.gv.n, `Governa a região. ${Q.LADO[r.gv.l]}`)}<div class="grade">${bt('regv', 'Visitar', { x: fv ? `De novo em ${fv} dias` : ag ? 'Sua agenda está cheia' : 'Ocupa cinco dias da agenda', off: fv > 0 || ag, d: `data-i="${i}"` })}${bt('regb', 'Mandar verba', { v: usd(Q.custoRegiao(S, i)), x: fb ? `De novo em ${fb} dias` : 'O clima melhora', off: fb > 0, d: `data-i="${i}"` })}</div></div></details>`; }).join('')}</section>`;
}

// ---------- campanha ----------
function curva(l) { // a intenção de voto mês a mês, com a linha dos 50%
  if (l.length < 3) return ''; const W = 360, H = 112, v = l.map(x => x[1]), hi = Math.max(56, ...v) + 2, lo = Math.min(44, ...v) - 2, x = i => 4 + i / (l.length - 1) * (W - 58), y = q => 8 + (hi - q) / (hi - lo) * (H - 32);
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sua intenção de voto foi de ${nf(v[0])}% para ${nf(v.at(-1))}%"><path d="M4 ${y(50)}H${W - 54}" stroke="var(--sub)" stroke-dasharray="3 3"/><path d="M${l.map((q, i) => x(i).toFixed(1) + ' ' + y(q[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--eu)"/><circle cx="${x(l.length - 1)}" cy="${y(v.at(-1))}" r="4" fill="var(--eu)" stroke="var(--papel)" stroke-width="2"/><text x="${W - 46}" y="${y(v.at(-1)) + 5}" class="fim">${nf(v.at(-1))}%</text><text x="4" y="${H - 5}">${dt(l[0][0], { month: 'short', year: 'numeric' })}</text><text x="${W - 46}" y="${y(50) + (Math.abs(y(50) - y(v.at(-1))) < 16 ? 18 : 4)}">50%</text><text x="${W - 54}" y="${H - 5}" text-anchor="end">${dt(l.at(-1)[0], { month: 'short', year: 'numeric' })}</text></svg>`;
}
export function cam() {
  const S = U.S, g = S.g, e = g.el; if (!e) return '<section><p>A campanha acabou.</p></section>'; const v = G.pesquisa(S), f = Q.fundo(S), ag = g.ag > S.dia, eu = e.suc || g.perfil.nome, d = g.man.fim - S.dia, reg = G.regioes(S).map((r, i) => [r, i, G.votoRegiao(S, r, e.x)]);
  const acao = (k, i) => { const a = Q.CAMP[k], w = M.falta(S, 'cm' + k); return bt('camp', a.n, { x: w ? `De novo em ${w} dias` : a.x, v: a.c ? `Caixa −${a.c}` : '', off: w > 0 || f < a.c || (a.dias && ag), d: `data-k="${k}"${i != null ? ` data-i="${i}"` : ''}` }); };
  return `<section><div class="placar duelo"><div>${rosto(eu, 62)}<b>${pc(v, 0)}</b><span>${E(eu)}</span></div><div>${rosto(e.riv.n, 62)}<b>${pc(100 - Math.round(v), 0)}</b><span>${E(e.riv.n)}</span></div></div>${barra(v)}<p class="sub">Faltam ${nf(d)} dias para a eleição.${e.onde ? ` O rival fez campanha há pouco nesta região: ${E(e.onde)}.` : ''}</p>${curva((g.pesq || []).slice(-18))}</section>
<section><div class="ind"><span>Caixa</span>${barra(f)}<b>${nf(f)}</b><em></em></div>${ag ? `<p class="sub">Você tem compromissos por mais ${g.ag - S.dia} dias.</p>` : ''}<fieldset class="op"><legend>A mensagem da campanha</legend>${Object.entries(Q.MSG).map(([k, m]) => `<label><input type="radio" name="msg" value="${k}" ${(e.msg || 'futuro') === k ? 'checked' : ''}><span><b>${m.n}</b><small>${m.x}</small></span></label>`).join('')}</fieldset></section>
<section id="camreg"><h3>Região por região</h3><p class="sub">Vence quem somar mais votos no país inteiro.</p>${reg.map(([r, i, x]) => `<details class="gr" data-k="c-${i}" ${U.abertos.has('c-' + i) ? 'open' : ''}><summary><b>${E(r.n)}</b><span>${nf(x)}%</span>${barra(x, 100, x < 50 ? 'r' : '')}<small>${nf(r.p * 100)}% dos votos do país</small></summary><div><div class="grade">${acao('comicio', i)}${acao('rua', i)}</div></div></details>`).join('')}</section>
<section><h3>No país inteiro</h3><div class="grade">${['tv', 'redes', 'jantar', 'vaquinha', 'treino'].filter(k => !Q.CAMP[k].q || Q.CAMP[k].q(S)).map(k => acao(k)).join('')}</div></section>`;
}

// ---------- líder de outro país ----------
export function lider(d) {
  const S = U.S, l = Q.lider(S, d), f = M.falta(S, 'lg' + d), w = M.guerra(S, S.eu, d), am = S.g.am?.j === d;
  return `<section id="lider">${pessoa(l.n, `${l.c}. ${Q.jeito(S, d)}. ${Li.nomeLinha(Li.linha(S, d)).replace(/^./, x => x.toUpperCase())}, linha ${Li.combina(S, d)}`)}${am ? `<p class="neg"><b>Ameaça atacar você em ${Math.max(0, S.g.am.d - S.dia)} dias.</b></p>` : ''}${w ? '' : `<div class="ac">${bt('liga', 'Ligar agora', { x: f ? `De novo em ${f} dias` : 'O tom certo faz diferença', off: f > 0 })}</div>`}</section>`;
}
