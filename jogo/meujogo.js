// O jogo do jeito de cada pessoa: estilos prontos, ajustes finos, aparência do governo e opções de tela.
import * as M from './motor.js'; import * as Gente from './gente.js';
import { U, E, CORES, SIMB, corDe } from './estado.js'; import { dob } from './paineis.js'; import { sobreMoeda } from './moeda.js';

// ---------- dificuldade e realismo ----------
export const AJ = {
  povo: ['O povo', [[.5, 'Paciente', 'Perdoa erros e esquece rápido'], [1, 'Normal', 'Cobra, mas reconhece o que dá certo'], [2, 'Exigente', 'Perde a paciência rápido']]],
  mundo: ['O mundo', [[.5, 'Calmo', 'Poucas guerras e poucos ataques'], [1, 'Normal', 'Alguns vizinhos podem atacar'], [2, 'Agressivo', 'Guerras e coalizões são comuns']]],
  eco: ['A economia', [[.5, 'Folgada', 'Juros menores e crescimento mais fácil'], [1, 'Normal', 'Como os números reais do país'], [2, 'Apertada', 'Dívida mais cara e crescimento mais difícil']]],
  ritmo: ['Decisões', [[1, 'Poucas', 'Mais tempo entre uma e outra'], [2, 'Normal', 'Uma ou duas por mês'], [3, 'Muitas', 'A mesa sempre cheia']]],
  ver: ['Efeitos das escolhas', [[1, 'Ver antes', 'As etiquetas mostram o efeito antes de decidir'], [0, 'Só depois', 'Você decide sem saber tudo, como na vida real']]],
  guerra: ['Declarar guerra', [[0, 'Você decide', 'Sem votação'], [1, 'O Congresso vota', 'Nas democracias, é preciso autorização']]],
};
export const ESTILO = {
  passeio: ['Passeio', 'Para aprender sem pressa. O povo perdoa, o mundo é calmo e chegam poucas decisões.', { povo: .5, mundo: .5, eco: .5, ritmo: 1, ver: 1, guerra: 0 }],
  normal: ['Equilibrado', 'O melhor para a primeira partida séria. Você vê os efeitos antes de decidir.', { povo: 1, mundo: 1, eco: 1, ritmo: 2, ver: 1, guerra: 1 }],
  desafio: ['Desafio', 'Povo exigente, vizinhos agressivos e dinheiro curto.', { povo: 2, mundo: 2, eco: 2, ritmo: 2, ver: 1, guerra: 1 }],
  real: ['Vida real', 'Muitas decisões, e os efeitos só aparecem depois que você escolhe.', { povo: 1, mundo: 1, eco: 1, ritmo: 3, ver: 0, guerra: 1 }],
};
export const estiloDe = a => Object.keys(ESTILO).find(k => Object.keys(AJ).every(q => ESTILO[k][2][q] === a[q]));
export const ajustesDe = S => Object.fromEntries(Object.keys(AJ).map(k => [k, M.aj(S, k)]));
export function ajustes(a) {
  const e = estiloDe(a);
  return `<fieldset class="op estilos"><legend>Como você quer jogar?</legend>${Object.entries(ESTILO).map(([k, [n, x]]) => `<label><input type="radio" name="estilo" value="${k}" ${k === e ? 'checked' : ''}><span><b>${n}</b><small>${x}</small></span></label>`).join('')}</fieldset>${dob('ajustes', 'Ajustar cada detalhe', e ? '' : 'Do seu jeito', Object.entries(AJ).map(([k, [n, l]]) => segmento('aj-' + k, n, l, a[k])).join(''))}`;
}
export function mexeAjuste(a, el) { // devolve os ajustes novos, ou nada se o campo é de outra coisa
  if (el.name === 'estilo') return { ...ESTILO[el.value][2] }; if (el.name?.startsWith('aj-')) return { ...a, [el.name.slice(3)]: +el.value };
}
export const segmento = (nome, t, l, v) => `<fieldset class="seg"><legend>${t}</legend><div>${l.map(([k, n]) => `<label><input type="radio" name="${nome}" value="${k}" ${String(k) === String(v) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div><small>${l.find(q => String(q[0]) === String(v))?.[2] || ''}</small></fieldset>`;

// ---------- aparência ----------
const LEMAS = ['Trabalho e futuro', 'Um país para todos', 'Coragem para mudar', 'O futuro começa aqui', 'Crescer sem deixar ninguém para trás', 'Ordem, trabalho e paz', 'Mais escola, mais emprego', 'Um governo que escuta', 'Juntos outra vez', 'A força da nossa gente', 'Contas em dia, vida melhor', 'Firme no rumo certo'];
const ao = l => Math.floor(Math.random() * l.length);
export const outroLema = v => { let n; do n = LEMAS[ao(LEMAS)]; while (n === v); return n; };
export function sorteiaVisual(n) { const r = n.ros ??= [1, 0, 0]; r[0] = ao(Gente.CABELO); r[1] = ao(Gente.TOM); r[2] = Math.random() < .3 ? 1 : 0; r[3] = ao(Gente.PELE); r[4] = Math.random() < .5 ? 0 : ao(Gente.BARBA); r[5] = ao(Gente.ROUPA); n.meuCabelo = true; }
const bola = (nome, v, n, c, on) => `<label title="${n}"><input type="radio" name="${nome}" value="${v}" aria-label="${n}" ${on ? 'checked' : ''}><i style="background:${c}"></i></label>`;
const cara = (nome, v, n, r, cor, on) => `<label title="${n}"><input type="radio" name="${nome}" value="${v}" aria-label="${n}" ${on ? 'checked' : ''}><span>${Gente.rosto('x', 56, r, cor)}</span></label>`;
export function aparencia(n) {
  const r = n.ros || [1, 0, 0], q = i => r[i] ?? 0, c = corDe(n), com = (i, v) => { const x = [0, 1, 2, 3, 4, 5].map(q); x[i] = v; return x; };
  return `<fieldset class="amostras"><legend>Pele</legend>${Gente.PELE.map((p, i) => bola('pele', i, p[0], p[1], q(3) === i)).join('')}</fieldset>
<fieldset class="amostras caras"><legend>Cabelo</legend>${Gente.CABELO.map((t, i) => cara('cab', i, t, com(0, i), c, q(0) === i)).join('')}</fieldset>
<fieldset class="amostras"><legend>Cor do cabelo</legend>${Gente.TOM.map((t, i) => bola('tom', i, t, Gente.corCab(i), q(1) === i)).join('')}</fieldset>
<fieldset class="amostras caras"><legend>Barba</legend>${Gente.BARBA.map((t, i) => cara('barba', i, t, com(4, i), c, q(4) === i)).join('')}</fieldset><label class="marca"><input type="checkbox" id="oculos" ${q(2) ? 'checked' : ''}> Usar óculos</label>
<fieldset class="amostras caras"><legend>Roupa</legend>${Gente.ROUPA.map((t, i) => cara('roupa', i, t, com(5, i), c, q(5) === i)).join('')}</fieldset>`;
}
export const marcaGoverno = n => `<div class="campo"><label for="partido">Nome do partido</label><input id="partido" maxlength="30" value="${E(n.partido)}" autocomplete="off"></div>
<div class="campo"><label for="lema">Lema do governo</label><div class="duo2"><input id="lema" maxlength="44" value="${E(n.lema || '')}" placeholder="Uma frase curta" autocomplete="off"><button data-a="outrolema">Sortear</button></div></div>
<fieldset class="amostras"><legend>Cor do governo e do país no mapa</legend>${Object.entries(CORES).map(([k, [t, c]]) => bola('cor', k, t, c, n.cor === k)).join('')}</fieldset>
<fieldset class="amostras"><legend>Símbolo</legend>${Object.entries(SIMB).map(([k, [t, d]]) => `<label title="${t}"><input type="radio" name="simb" value="${k}" aria-label="${t}" ${n.simb === k ? 'checked' : ''}><svg viewBox="0 0 24 24">${d}</svg></label>`).join('')}</fieldset>`;
const ROS = { cab: 0, tom: 1, pele: 3, barba: 4, roupa: 5 };
export function mexeVisual(n, el) { // aplica uma escolha de aparência; diz se o campo era de aparência
  const { name, id, value: v } = el; if (name in ROS) { (n.ros ??= [1, 0, 0])[ROS[name]] = +v; n.meuCabelo = true; } else if (id === 'oculos') (n.ros ??= [1, 0, 0])[2] = el.checked ? 1 : 0; else if (name === 'cor' || name === 'simb') n[name] = v; else return false; return true;
}

// ---------- opções de tela, som e tempo ----------
export const PREF = {
  letra: ['Tamanho das letras', [[1, 'Normal'], [2, 'Grande'], [3, 'Maior']]],
  tempo: ['Velocidade do tempo', [[.6, 'Devagar', 'Mais calma para ler e pensar'], [1, 'Normal', ''], [1.7, 'Rápida', 'Os dias voam']]],
  para: ['Aviso urgente', [[1, 'Pausa o tempo', 'O relógio para quando surge um problema grave'], [0, 'Não pausa', 'O aviso aparece, e o tempo continua']]],
  mapa: ['Mapa', [[1, 'Com relevo', 'Montanhas, desertos e florestas'], [0, 'Simples', 'Só as cores. Mais leve para celular antigo']]],
  som: ['Som', [[1, 'Ligado'], [0, 'Desligado']]],
  moeda: ['Dinheiro em', [[0, 'Dólar', 'Fica mais fácil comparar os países'], [1, 'Moeda do país', '']]],
};
export function lePref() { let g = {}; try { g = JSON.parse(localStorage.getItem('mandato-pref')) || {}; if (g.som == null && localStorage.getItem('mandato-som') === '0') g.som = 0; } catch { } for (const k in PREF) if (PREF[k][1].some(q => q[0] === g[k])) U.pref[k] = g[k]; aplicaPref(); }
export function aplicaPref() { U.som = !!U.pref.som; document.documentElement.dataset.letra = U.pref.letra; }
export function mudaPref(k, v) { U.pref[k] = v; aplicaPref(); try { localStorage.setItem('mandato-pref', JSON.stringify(U.pref)); } catch { } }
// instalar no celular: só faz sentido no site do jogo, fora de outra página e ainda não instalado
let convite = null; globalThis.addEventListener?.('beforeinstallprompt', e => { e.preventDefault(); convite = e; });
export const instala = () => { convite?.prompt(); convite = null; };
export const instalar = () => window.top !== window || matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '' : `<section><h3>Jogar como aplicativo</h3>${convite ? '<p class="sub">O jogo ganha um ícone e abre em tela cheia.</p><div class="ac"><button data-c="instala"><b>Instalar o jogo</b></button></div>' : '<p class="sub">No menu do navegador, toque em “Adicionar à tela inicial” ou “Instalar”. O jogo ganha um ícone e abre em tela cheia.</p>'}</section>`;
export const opcoes = () => Object.entries(PREF).filter(([k]) => k !== 'moeda' || U.S).map(([k, [n, l]]) => segmento('pref-' + k, n, k === 'moeda' ? [l[0], [1, 'Moeda do país', sobreMoeda(M.D.p[U.S.eu].id)]] : l, U.pref[k])).join('');
