// A vida de quem governa: saúde, estresse e família. Só regras; a tela fica em paineis2.js.
import * as M from './motor.js'; import * as G from './governo.js';
const { rnd, noticia } = M, { EXTRA } = G, N = S => S.n[S.eu];
const cl = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), arr = x => +x.toFixed(1), ok = msg => ({ ok: true, msg }), erro = msg => ({ ok: false, msg });
export const FAMILIA = { filhos: { n: 'Casa cheia, com filhos', x: 'A família anima e também aparece nas notícias' }, casal: { n: 'Um casamento longo', x: 'Alguém para ouvir você no fim do dia' }, pet: { n: 'Só você e um cachorro', x: 'Menos cobrança em casa, e o país adora o cachorro' } };
export const ROTINA = {
  leve: { n: 'Sair no horário', x: 'Descansa mais e negocia menos', est: -3, fam: 1.6, cap: -.9 },
  normal: { n: 'Rotina equilibrada', x: 'Trabalha muito, mas janta em casa', est: 0, fam: 0, cap: 0 },
  dura: { n: 'Trabalhar até de madrugada', x: 'Ganha capital político e perde o sono', est: 3.6, fam: -2.2, cap: 1.2 },
};
export function vida(S) { const g = S.g; return g.vida ??= { sau: 82, est: 28, fam: 68, rot: 'normal' }; }
export const idade = S => (S.g.perfil.idade || 52) + Math.floor(S.dia / 365);
export const estado = (k, v) => k === 'est' ? (v >= 80 ? 'No limite' : v >= 60 ? 'Alto' : v >= 35 ? 'Normal' : 'Baixo') : k === 'sau' ? (v >= 75 ? 'Ótima' : v >= 50 ? 'Boa' : v >= 28 ? 'Fraca' : 'Grave') : (v >= 70 ? 'Muito perto' : v >= 45 ? 'Perto' : v >= 25 ? 'Distante' : 'Em crise');
const crise = S => S.t[S.eu].dono !== S.eu || !!S.bat[S.eu] || M.inimigos(S, S.eu).length > 0 || N(S).cr < -1, pet = S => S.g.perfil.fam === 'pet';
export const FOLGA = { // o que dá para fazer por você
  jantar: { n: S => pet(S) ? 'Passear com o cachorro' : 'Jantar em família', x: 'Uma noite sem telefone', cd: 14, f: S => { const v = vida(S); v.fam = cl(v.fam + 7); v.est = cl(v.est - 4); return pet(S) ? 'Uma hora de caminhada, e ninguém pediu nada.' : 'Ninguém falou de política por duas horas.'; } },
  corrida: { n: () => 'Cuidar do corpo', x: 'Uma semana de treino e sono em dia', cd: 25, f: S => { const v = vida(S); v.sau = cl(v.sau + 4); v.est = cl(v.est - 5); return 'Você dormiu oito horas por noite e voltou com outra cara.'; } },
  medico: { n: () => 'Fazer exames', x: 'Descobre cedo o que está errado', cd: 170, ag: 2, f: S => { const v = vida(S), r = v.sau < 45 ? 16 : 7; v.sau = cl(v.sau + r); return v.sau - r < 45 ? 'Os médicos acharam um problema a tempo e mudaram o seu tratamento.' : 'Exames em dia. Os médicos pedem mais sono e menos café.'; } },
  ferias: { n: () => 'Tirar dez dias de férias', x: 'Descansa muito. Numa crise, o povo não perdoa', cd: 300, ag: 10, f: S => { const v = vida(S), c = crise(S); v.est = cl(v.est - 32); v.sau = cl(v.sau + 6); v.fam = cl(v.fam + 14); G.mexe(S, G.todos(c ? -7 : N(S).apr > 55 ? 0 : -1.5)); if (c) { noticia(S, `Em plena crise, ${S.g.perfil.nome} aparece de férias.`, 'eu', 1); return 'As fotos na praia, em plena crise, correram o país.'; } return 'Você voltou com energia. Quase nada pegou fogo.'; } },
};
export function folgar(S, k) { const a = FOLGA[k], f = M.falta(S, 'fg' + k); vida(S); if (f) return erro(`De novo em ${f} dias.`); if (a.ag && S.g.ag > S.dia) return erro('Sua agenda está cheia.'); if (a.ag) S.g.ag = S.dia + a.ag; M.espera(S, 'fg' + k, a.cd); return ok(a.f(S)); }
export function rotina(S, k) { if (!ROTINA[k]) return erro(''); vida(S).rot = k; return ok(`Nova rotina: ${ROTINA[k].n.toLowerCase()}.`); }
EXTRA.mes.push(S => {
  const g = S.g, v = vida(S), r = ROTINA[v.rot] || ROTINA.normal, n = N(S), id = idade(S);
  const peso = (S.bat[S.eu] ? 9 : M.inimigos(S, S.eu).length ? 5 : 0) + (n.apr < 30 ? 4 : n.apr < 42 ? 1.5 : n.apr > 58 ? -1.5 : 0) + (g.el ? 3 : 0) + (g.am ? 4 : 0) + (n.cr < 0 ? 2 : 0), alvo = cl(30 + peso * 4 + (55 - v.fam) * .3, 8, 95);
  v.est = arr(cl(v.est + (alvo - v.est) * .1 + r.est + (rnd(S) - .5) * 3)); v.fam = arr(cl(v.fam + (56 - v.fam) * .025 + r.fam - (v.est > 70 ? 1.2 : 0) - (g.el ? .8 : 0))); v.sau = arr(cl(v.sau + (cl(96 - (id - 40) * .55, 40, 95) - v.sau) * .03 - Math.max(0, v.est - 55) * .07)); g.cap = cl(g.cap + r.cap * (v.est > 80 ? 0 : 1));
  if (S.dec.length || S.fim) return;
  if (v.sau < 9 && S.dia > 300) { S.fim = { k: 'saude' }; return; } // dá tempo: a saúde só chega aqui depois de vários avisos
  if ((v.est > 86 || v.sau < 24) && !M.falta(S, 'e-vd_colapso') && rnd(S) < .4) G.dispara(S, 'vd_colapso', {}); else if (v.fam < 20 && !M.falta(S, 'e-vd_crise') && rnd(S) < .35) G.dispara(S, 'vd_crise', {});
});
