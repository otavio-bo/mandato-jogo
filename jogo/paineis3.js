// Painéis da guerra: comando, arsenal, economia de guerra, ordens de batalha e operações.
import * as M from './motor.js'; import * as G from './governo.js'; import * as W from './guerra.js';
import { U, E, nf, usd, pc, barra } from './estado.js'; import { bt, dob } from './paineis.js'; import { pessoa } from './gente.js'; import { jaViu, viu } from './guarda.js';
const HAB = ['', 'Inexperiente', 'Comum', 'Competente', 'Muito competente', 'Brilhante'];

export function comando() {
  const S = U.S, g = W.general(S), e = W.ESTILO[g.e], f = M.falta(S, 'gen');
  return `<section id="comando"><h3>Quem comanda as tropas</h3>${pessoa(g.n, `${HAB[g.h]}. ${e.n}`)}<p class="sub">${e.x}.</p>${dob('gen', 'Trocar o comando', f ? `${f} dias` : 'Usa 4 de capital', `<div class="li2">${W.indicados(S).map((x, i) => `<div class="tram">${pessoa(x.n, `${HAB[x.h]}. ${W.ESTILO[x.e].n}`)}<p class="sub">${W.ESTILO[x.e].x}.</p>${bt('general', 'Nomear', { off: f > 0 || S.g.cap < 4, x: f ? `Espere ${f} dias` : S.g.cap < 4 ? 'Falta capital político' : '', d: `data-i="${i}"` })}</div>`).join('')}</div>`)}</section>`;
}
export function armas() {
  const S = U.S, a = W.arsenal(S, S.eu), p = S.g.ped || [];
  return `<section id="arsenal"><h3>Arsenal</h3><p class="sub">Toque para encomendar. Os números são aproximados.</p>${Object.entries(W.ARMA).filter(([k]) => !W.semMar(S, k) || a[k] > 0).map(([k, x]) => { const v = p.filter(y => y.k === k), l = W.lote(S, k), c = W.custoArma(S, k), sem = W.semMar(S, k);
    return `<details class="gr" data-k="w-${k}" ${U.abertos.has('w-' + k) ? 'open' : ''}><summary><b>${x.n}</b><span>${nf(Math.round(a[k]))}</span><small>${v.length ? `Mais ${nf(v.reduce((s, y) => s + y.n, 0))} a caminho, a primeira entrega em ${Math.max(1, Math.min(...v.map(y => y.d)) - S.dia)} dias` : x.x}</small></summary><div>${v.length ? `<p class="sub">${x.x}.</p>` : ''}${sem ? '<p class="sub">Seu país não tem saída para o mar.</p>' : bt('encomenda', `Encomendar ${nf(l)}`, { v: usd(c), x: v.length >= 3 ? 'A fila das fábricas está cheia' : `Entrega em ${W.prazoArma(S, k)} dias`, off: v.length >= 3 || S.n[S.eu].din < c, d: `data-k="${k}"` })}</div></details>`; }).join('')}</section>`;
}
export function esforco() {
  const S = U.S; if (!W.podeMobilizar(S)) return ''; const v = S.g.eg || 0;
  return `<section id="esforco"><fieldset class="op"><legend>Esforço de guerra</legend>${W.ECON.map(([n, x], i) => `<label><input type="radio" name="esf" value="${i}" ${v === i ? 'checked' : ''}><span><b>${n}</b><small>${x}${i > v ? `. Usa ${(i - v) * 4} de capital` : ''}</small></span></label>`).join('')}</fieldset></section>`;
}
export function ordens(k) { // as escolhas de quem comanda, dentro da carta da batalha
  const S = U.S, b = S.bat[k], at = !!b.l[S.eu]; if (!at && S.t[k].dono !== S.eu) return ''; const l = at ? W.ORDEM : W.DEFENDE, o = l[b.ord] ? b.ord : 'nor', j = at ? S.t[k].dono : +Object.keys(b.l).sort((x, y) => b.l[y] - b.l[x])[0], c = W.ceu(S, j, !at) * 100;
  return `<div class="ind"><span>Céu sob controle</span>${barra(c, 100, c < 40 ? 'r' : '')}<b>${nf(c)}%</b><em></em></div><label class="campo" for="ord-${k}"><span>Ordem para as tropas</span><select id="ord-${k}" data-ord="${k}">${Object.entries(l).map(([q, x]) => `<option value="${q}" ${q === o ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label><p class="sub">${l[o].x}.</p>`;
}
export function operacoes(j) {
  const S = U.S, blo = S.g.bloq?.[j], nao = W.podeBloquear(S, j), a = W.arsenal(S, S.eu), b = W.arsenal(S, j), c = W.ceu(S, j) * 100;
  return `<section id="operg"><h3>Operações de guerra</h3><div class="rol"><table class="comp"><thead><tr><th scope="col">Arsenal</th><th scope="col">Você</th><th scope="col">Eles</th></tr></thead><tbody>${Object.entries(W.ARMA).map(([k, x]) => `<tr><th scope="row">${x.n}</th><td>${nf(Math.round(a[k]))}</td><td>${nf(b[k])}</td></tr>`).join('')}</tbody></table></div><div class="ind"><span>Céu sob controle</span>${barra(c, 100, c < 40 ? 'r' : '')}<b>${nf(c)}%</b><em></em></div><div class="grade">${Object.entries(W.OPG).map(([k, o]) => { const f = M.falta(S, `og${k}${j}`), n = W.podeOp(S, k); return bt('opg', o.n, { x: n || (f ? `De novo em ${f} dias` : `${o.x}. Chance: ${nf(o.p(S, j) * 100)}%`), off: !!n || f > 0, d: `data-k="${k}"` }); }).join('')}${bt('bloq', blo ? 'Encerrar o bloqueio' : 'Bloqueio naval', { x: blo ? 'Os portos deles estão fechados' : nao || 'Fecha os portos deles e corta reforços pelo mar', off: !blo && !!nao })}</div></section>`;
}

// ---------- dicas na hora certa: cada uma aparece uma vez e some quando a pessoa sai da área ----------
const DICA = {
  guerra: ['exe', S => M.inimigos(S, S.eu).length > 0, 'Sua primeira guerra', 'Cada batalha aceita uma ordem sua. Na página do inimigo ficam as operações, o bloqueio naval e a paz. Olhe o cansaço de guerra: quando ele sobe, o povo cobra.'],
  ciencia: ['obr', S => S.dia > 25 && !S.g.sci?.p, 'O laboratório está esperando', 'Abra “Pesquisa do país”, logo abaixo, e escolha um tema. A primeira descoberta leva cerca de um ano.'],
  terr: ['exe', S => S.n[S.eu].ts.length > 1, 'Um território novo é só o começo', 'Toque nele na lista no fim desta página. Quem governa, as tropas e as suas decisões mudam a integração. Com 100%, ou com um referendo vencido, ele vira parte do país.'],
  armas: ['exe', S => S.dia > 20 && !M.inimigos(S, S.eu).length, 'Prepare antes de precisar', 'Aviões e navios demoram meses para chegar. Quem comanda as tropas também muda o resultado das batalhas.'],
  setores: ['eco', S => S.dia > 35, 'Cada país vive de alguma coisa', 'Mais abaixo estão os seis setores do país e os seus maiores clientes. Um incentivo no setor certo faz o país crescer, e brigar com um cliente custa caro.'],
  regioes: ['povo', S => S.dia > 60, 'O país não é um só', 'Cada região tem um humor e um governo próprio. Visite as que estão irritadas antes da eleição.'],
  vida: ['gab', S => S.dia > 80, 'Cuide de você', 'Estresse, saúde e família também contam. Quem não descansa erra em debates e pode parar no hospital.'],
  camp: ['cam', () => true, 'A campanha começou', 'Escolha uma mensagem, faça comícios nas regiões divididas e treine para o debate. Os números mudam até o último dia.'],
  mundo: ['mun', S => S.dia > 30, 'O mundo muda sem você', 'Toque num país para ligar, visitar, ajudar ou espionar. Amigos dão acordos e armas. Inimigos dão sanções.'],
};
let vista = null; export const dispensa = () => { vista = null; };
export function dicas(aba) {
  const S = U.S, dc = S.g.dc || {}; if (!U.lado) return ''; if (vista?.S !== S || vista.aba !== aba) vista = null;
  if (!vista) { const l = Object.entries(DICA).find(([k, d]) => d[0] === aba && !dc[k] && !jaViu(k) && d[1](S)); if (!l) return ''; vista = { S, aba, k: l[0] }; viu(l[0]); } const k = vista.k, [, , t, x] = DICA[k];
  return `<section class="dicaC" id="dica"><h3>${t}</h3><p>${x}</p><button data-a="dica" data-k="${k}">Entendi</button></section>`;
}
