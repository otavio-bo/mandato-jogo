// Tutorial guiado sobre a tela de verdade: destaca um lugar, explica e espera a ação acontecer.
import { U, $, E, cl } from './estado.js';
let T = null, i = -1, passos = [], espera = null, rolou = -1; export const liga = t => { T = t; }, ativo = () => i >= 0;
const aba = k => () => document.querySelector(`#trilho [data-aba="${k}"]`), naAba = k => () => U.lado && U.aba === k, abre = k => () => { if (!(U.lado && U.aba === k)) T.abreAba(k); };
export const vizinho = () => { // um país perto o bastante para caber na tela e grande o bastante para tocar
  const { D, M, Mapa } = T, S = U.S, livre = j => j !== S.eu && S.t[j].dono !== S.eu && M.vivo(S, S.t[j].dono), v = D.m[S.eu].viz.filter(livre), nota = j => Mapa.longe(S.eu, j) + (Mapa.largura(j) < 9 ? 150 : 0) + (Mapa.cobre(S.eu, j) ? 400 : 0);
  return [...(v.length ? v : [...Array(D.N).keys()].filter(livre))].sort((a, b) => nota(a) - nota(b))[0];
};
function roteiro() {
  const S = U.S, g = S.g, con = T.G.temCongresso(S), voto = T.G.temVoto(S), n = E(g.perfil.nome.split(' ')[0]); let v0 = null;
  return [
    { t: `O palácio é seu, ${n}`, x: `Meu nome é ${E(g.chefe || 'Alex')} e eu cuido da sua agenda. Em uns três minutos eu mostro como governar. O que você decidir agora já vale para o seu governo.`, b: 'Vamos lá' },
    { a: () => $('kpis'), t: 'A saúde do país', x: 'Dinheiro, dívida, preços, emprego e a sua aprovação. Toque em qualquer número, a qualquer hora, para saber o que ele significa.', b: 'Entendi' },
    { a: aba('equ'), t: 'Você ainda não tem equipe', x: 'Sem ministros, cada área do governo piora. Abra a Equipe.', f: naAba('equ') },
    { a: () => $('m-faz'), p: abre('equ'), t: 'Quem cuida do dinheiro?', x: 'As bolinhas mostram a competência. Leia também a lealdade e a ficha: gente com boatos de corrupção vira escândalo. Escolha um nome para a Fazenda.', f: () => g.min.faz },
    { a: () => document.querySelector('[data-a="completa"]') || $('corpo'), p: abre('equ'), t: 'Faltam os outros', x: 'Você pode escolher um por um ou deixar que eu monte a melhor equipe possível.', f: () => Object.keys(T.G.PASTAS).every(k => g.min[k]), b: 'Escolho depois', leve: 1 },
    { a: aba('eco'), t: 'Agora, as contas', x: 'Abra a Economia.', f: naAba('eco') },
    { a: () => $('contas'), p: abre('eco'), t: 'O que entra e o que sai', x: 'No vermelho, o país gasta mais do que arrecada, e a dívida cresce todo mês. Toque em “De onde vem e para onde vai” quando quiser os detalhes.', b: 'Entendi' },
    { a: () => $('gastos'), p: abre('eco'), t: 'O orçamento é seu', x: 'Arraste um controle e veja o saldo mudar na hora. Mais verba melhora a área aos poucos. Cortes aliviam as contas e irritam quem depende delas.', q: () => { v0 = JSON.stringify(g.gas); }, f: () => JSON.stringify(g.gas) !== v0, b: 'Deixar como está', leve: 1 },
    { a: aba('pol'), t: con ? 'O poder é dividido' : 'As leis são suas', x: con ? 'Impostos, leis e guerras passam pelo Congresso. Abra essa área.' : 'No seu regime, as leis dependem só de você, mas gastam capital político. Abra essa área.', f: naAba('pol') },
    { a: () => document.querySelector('#corpo section'), p: abre('pol'), t: con ? 'Conte os votos' : 'Capital político', x: con ? 'Cada bolinha é um grupo de cadeiras. Você precisa da maioria. Quando faltar voto, libere verbas, convide um bloco para a sua base ou mude o texto da lei.' : 'É a sua força para impor mudanças. Volta aos poucos, mais rápido quando o povo aprova você.', b: 'Entendi' },
    { a: () => document.querySelector('#leis details[open] details'), p: () => { abre('pol')(); const k = document.querySelector('#leis details')?.dataset.k; if (k && !U.abertos.has(k)) { U.abertos.add(k); T.painel(); } }, q: () => { for (const k of [...U.abertos]) if (k.startsWith('l-') || k.startsWith('c-')) U.abertos.delete(k); const c = document.querySelector('#leis details')?.dataset.k; if (c) U.abertos.add(c); T.painel(); }, t: 'Abra uma lei', x: `Toque nesta para ver o que muda e quem ganha ou perde.${con ? ' O jogo já calcula quantos votos ela teria hoje.' : ''}`, f: () => [...U.abertos].some(k => k.startsWith('l-')) },
    { a: () => document.querySelector('#leis details details[open]'), t: 'Verde ajuda, vermelho atrapalha', x: 'Quase toda lei agrada alguém e irrita outro. Se quiser, envie esta agora. Senão, volte quando estiver com a equipe pronta.', b: 'Entendi' },
    { a: () => $('mapa'), q: () => { if (innerWidth <= 820) { U.lado = false; T.painel(); } T.Mapa.focaDois(S.eu, vizinho()); }, t: 'O mundo lá fora', x: () => `Toque num vizinho no mapa, como ${E(T.M.o(vizinho()))}.`, f: () => U.aba === 'pais' && U.lado && S.t[U.sel].dono !== S.eu, mapa: 1 },
    { a: () => $('dipl'), t: 'Amigos e inimigos', x: 'Acordos, visitas, ajuda, espiões e guerra ficam aqui. Relação boa traz comércio e aliados. Fama de agressor traz sanções.', b: 'Entendi' },
    { a: aba('gab'), t: 'De volta à sua mesa', x: 'O Gabinete reúne o que precisa de você: avisos, promessas e agenda.', f: naAba('gab') },
    { a: () => $('agenda'), p: abre('gab'), t: 'Seu primeiro compromisso', x: 'Seu tempo é curto: um compromisso por vez. Escolha o de hoje.', f: () => g.ag > S.dia },
    { a: () => $('pausa'), q: () => { U.vel = 2; }, t: 'Faça o tempo andar', x: 'Aperte Continuar. O relógio para sozinho sempre que algo precisar da sua decisão.', f: () => U.rodando },
    { oculto: 1, f: () => S.dia >= 25 && !S.dec.length && $('veu').hidden, q: () => { if (S.dia > 25) S.dec.push({ k: 'ev', p: 'boas_vindas', a: {}, d: S.dia }); }, livre: 1 },
    { t: 'O país está nas suas mãos', x: voto ? `Sua eleição é em ${T.M.dataDe(g.man.fim).getFullYear()}. Cuide das promessas${con ? ', da base no Congresso' : ''} e do bolso das pessoas. O menu, no alto à direita, guarda a ajuda, as opções e este tutorial.` : 'Você não enfrenta eleições, mas generais, empresários e o povo podem derrubar você. O menu, no alto à direita, guarda a ajuda, as opções e este tutorial.', b: 'Governar', q: () => { U.rodando = false; T.topo(); } },
  ];
}
export function comeca() { passos = roteiro(); i = -1; U.rodando = false; T.topo(); vai(0); clearInterval(espera); espera = setInterval(olha, 180); }
export function para() { i = -1; passos = []; clearInterval(espera); $('guia').hidden = true; document.body.classList.remove('guiando'); }
function vai(n) {
  if (n >= passos.length) return para(); i = n; rolou = -1; const s = passos[i]; s.p?.(); s.q?.(); if (s.f && !s.leve && !s.oculto && s.f()) return vai(n + 1); document.body.classList.add('guiando'); $('guia').hidden = !!s.oculto; if (s.oculto) return;
  const tot = passos.filter(p => !p.oculto).length, pos = passos.slice(0, i + 1).filter(p => !p.oculto).length; $('fala').innerHTML = `<h2 id="gT">${s.t}</h2><p>${typeof s.x === 'function' ? s.x() : s.x}</p><div class="pe">${s.b ? `<button data-g="1" class="${s.leve ? '' : 'p'}">${s.b}</button>` : '<span class="faca">Sua vez</span>'}${i < passos.length - 1 ? '<button data-g="0" class="link">Pular tutorial</button>' : ''}<span class="sub">${pos} de ${tot}</span></div>`;
  olha(); if (s.b) $('fala').querySelector('[data-g="1"]').focus({ preventScroll: true });
}
export function olha() { // acompanha o alvo e percebe quando a ação foi feita
  if (i < 0 || !passos[i] || !U.S) return; const s = passos[i]; if (s.f?.()) return vai(i + 1); if (s.oculto) { if (!U.rodando && $('veu').hidden && !U.S.dec.length && U.S.dia < 25) { $('guia').hidden = true; } return; }
  $('guia').hidden = !$('veu').hidden; if ($('guia').hidden) return; const el = s.a?.(), f = $('foco'), b = $('fala'), W = innerWidth, H = innerHeight; if (s.a && !el) { s.p?.(); return; }
  $('guia').className = el ? '' : 'cheio'; if (!el) { b.style.left = (W - b.offsetWidth) / 2 + 'px'; b.style.top = Math.max(12, (H - b.offsetHeight) / 2) + 'px'; return; }
  const c = $('corpo'); if (rolou !== i) { rolou = i; if (c.contains(el) && el !== c) { const d = el.getBoundingClientRect().top - c.getBoundingClientRect().top - 80; c.scrollTop += d; } else el.scrollIntoView?.({ block: 'nearest', inline: 'center' }); }
  let r = el.getBoundingClientRect(), [x0, y0, x1, y1] = [r.left, r.top, r.right, r.bottom]; if (c.contains(el)) { const q = c.getBoundingClientRect(); y0 = Math.max(y0, q.top); y1 = Math.min(y1, q.bottom); } if (s.mapa) { const [x, y] = T.Mapa.pontoDe(vizinho()), z = 62; x0 = cl(x - z, r.left, r.right - 60); y0 = cl(y - z, r.top, r.bottom - 60); x1 = Math.min(x + z, r.right); y1 = Math.min(y + z, r.bottom); }
  x0 = Math.max(4, x0 - 5); y0 = Math.max(4, y0 - 5); x1 = Math.min(W - 4, x1 + 5); y1 = Math.min(H - 4, y1 + 5); f.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.max(0, x1 - x0)}px;height:${Math.max(0, y1 - y0)}px`;
  const w = b.offsetWidth, h = b.offsetHeight, X = cl(x0, 12, W - w - 12), Y = cl(y0, 12, H - h - 12), op = [[x1 + 14, Y], [X, y1 + 14], [X, y0 - h - 14], [x0 - w - 14, Y]].find(([x, y]) => x >= 8 && y >= 8 && x + w <= W - 8 && y + h <= H - 8) || [(W - w) / 2, (y0 + y1) / 2 > H / 2 ? 10 : H - h - 10]; b.style.left = op[0] + 'px'; b.style.top = op[1] + 'px';
}
export const dicaDecisao = () => ativo() && passos[i].oculto ? `<p class="dica">Sua primeira decisão. As etiquetas verdes e vermelhas mostram os efeitos. ${E(U.S.g.chefe || 'A Casa Civil')} e seus ministros aconselham, mas quem assina é você.</p>` : '';
export const decidiu = () => olha(), podeTocar = j => !ativo() || (passos[i].mapa ? U.S.t[j].dono !== U.S.eu : !!passos[i].livre);
const barra = e => { if (!ativo() || passos[i].livre || e.target.closest?.('#fala,#veu')) return; const a = passos[i].a?.(); if (a?.contains(e.target)) return; if (passos[i].mapa && e.target.closest?.('#mapa')) return; e.preventDefault(); e.stopImmediatePropagation(); }; for (const n of ['click', 'pointerdown']) addEventListener(n, barra, true);
$('fala').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; if (b.dataset.g === '1') vai(i + 1); else para(); }); addEventListener('resize', () => olha());
