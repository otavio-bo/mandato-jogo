// Gente com quem você lida: oposição, imprensa, eleitores, líderes de outros países e cúpulas.
// Cada conversa em vários passos é uma CENA: uma função que recebe o ponto em que está (d) e devolve texto e opções,
// no mesmo formato dos acontecimentos de eventos.js. O passo seguinte volta para a fila com segue().
import * as M from './motor.js'; import * as G from './governo.js'; import { nomeNovo } from './nomes.js'; import './economia.js'; import './vida.js'; import './eventos2.js'; import './eventos3.js'; import './historias.js'; import './equipe.js'; import './rua.js'; import './locais.js'; import './paz.js'; import './adeus.js'; import './invasao.js'; import './vespera.js'; import './visita.js'; import './crise.js'; import './pacto.js'; import './discurso.js'; import './orcamento.js'; import './lideres.js'; import './dominio.js'; import './agentes.js'; import './leis2.js'; import './ciencia.js'; import './rede.js'; import './cenarios.js';
const { D, rnd, noticia, vivo } = M, { CENA, EXTRA } = G, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), arr = x => +x.toFixed(1), n1 = x => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const erro = msg => ({ ok: false, msg }), certo = msg => ({ ok: true, msg }), N = S => S.n[S.eu], um = (S, l) => l[Math.floor(rnd(S) * l.length)], cap = t => t[0].toUpperCase() + t.slice(1);
const segue = (S, d) => { S.dec.unshift(d); }, novoNome = (S, us = []) => nomeNovo(D.p[S.eu], () => rnd(S), [S.g.perfil.nome, ...us]);
const fala = S => G.ORIGEM[S.g.perfil.origem]?.fala ? .12 : 0, calma = S => S.g.vida ? (55 - S.g.vida.est) / 400 : 0;

// ---------- temas: o que está bem ou mal no país ----------
// v: de -1 (vai muito mal) a 1 (vai muito bem) · p: pergunta da imprensa · a: ataque do rival
const dif = (S, k, esc) => Math.tanh((S.g.ind[k] - S.g.ind0[k]) / esc);
export const TEMA = {
  preco: { n: 'os preços', g: 'baixa', v: S => -Math.tanh((S.g.ind.infl - S.g.ind0.infl) / Math.max(1.5, S.g.ind0.infl * .3)), p: S => `A inflação está em ${n1(S.g.ind.infl)}%. O que o governo diz para quem não consegue encher o carrinho?`, a: 'O povo entra no mercado com medo da etiqueta. Onde está o governo?' },
  empr: { n: 'o emprego', g: 'trab', v: S => -dif(S, 'des', Math.max(1, S.g.ind0.des * .15)), p: S => `O desemprego está em ${n1(S.g.ind.des)}%. Quando essas pessoas vão voltar a trabalhar?`, a: 'Prometeram emprego. Entregaram fila.' },
  cresc: { n: 'a economia', g: 'emp', v: S => Math.tanh((N(S).cr - S.g.pot) / 1.6), p: S => `A economia ${N(S).cr >= 0 ? 'cresce' : 'encolhe'} ${n1(Math.abs(N(S).cr))}% ao ano. Isso é o melhor que o país consegue?`, a: 'O país podia crescer o dobro. Falta comando.' },
  saude: { n: 'a saúde', g: 'apos', v: S => dif(S, 'sau', 5), p: () => 'Pacientes esperam meses por uma cirurgia. O que o governo vai fazer?', a: 'Tem gente dormindo na fila do hospital esta noite.' },
  educ: { n: 'a educação', g: 'jovens', v: S => dif(S, 'edu', 5), p: () => 'Professores dizem que faltam livros e salas. O que muda no ano que vem?', a: 'Nossos filhos estudam em salas quebradas.' },
  crime: { n: 'a violência', g: 'media', v: S => dif(S, 'seg', 5), p: () => 'As pessoas têm medo de voltar para casa à noite. O governo perdeu o controle das ruas?', a: 'Quem manda nas ruas hoje é o crime.' },
  corr: { n: 'a corrupção', g: 'media', v: S => -dif(S, 'cor', 5), p: () => 'Há denúncias de propina em contratos do governo. O que o seu gabinete sabia?', a: 'Este governo cheira a dinheiro sujo.' },
  div: { n: 'a dívida', g: 'emp', v: S => -Math.tanh((G.dividaPct(S) - S.g.div0) / 12), p: S => `A dívida chegou a ${Math.round(G.dividaPct(S))}% do PIB. Quem vai pagar essa conta?`, a: 'Gastaram o dinheiro dos nossos netos.' },
  guerra: { n: 'a guerra', g: 'jovens', q: S => M.inimigos(S, S.eu).length > 0, v: S => -N(S).wx / 40, p: S => `Já são ${Math.round(N(S).baixas).toLocaleString('pt-BR')} baixas. Como essa guerra termina?`, a: 'Nossos jovens morrem numa guerra sem fim.' },
  prom: { n: 'as suas promessas', g: 'trab', q: S => S.g.prom.length > 0, v: S => S.g.prom.reduce((a, p) => a + (p.st || -.15), 0) / S.g.prom.length, p: () => 'Boa parte das promessas de campanha ainda não saiu do papel. O que aconteceu?', a: 'Promessa deste governo não vale o papel em que foi escrita.' },
};
export const temas = S => Object.keys(TEMA).filter(k => !TEMA[k].q || TEMA[k].q(S)).map(k => [k, TEMA[k].v(S)]).sort((a, b) => a[1] - b[1]);
function escolheTemas(S, n) { // sempre o pior assunto, e outros sorteados
  const l = temas(S).map(x => x[0]), r = [l.shift()]; while (r.length < n && l.length) r.push(l.splice(Math.floor(rnd(S) * Math.min(5, l.length)), 1)[0]); return r;
}

// ---------- oposição ----------
export function oposicao(S) {
  const g = S.g; if (g.op) return g.op; const b = g.bl.filter(b => !b.eu && !b.col).sort((a, b) => b.cad - a.cad)[0];
  return g.op = { n: g.el?.riv?.n || novoNome(S, [g.chefe || '']), id: b?.id || null, f: g.opf || 48, t: 'preco', d: S.dia };
}
export const papelOp = S => !G.temVoto(S) ? { u: 'Rival dentro do partido', m: 'Rival dentro da família real', j: 'Rival dentro da junta', t: 'Rival entre os religiosos' }[S.g.reg] : S.g.op.id ? `Líder da oposição, ${G.BLOCOS[S.g.op.id].n}` : 'Líder da oposição';
export const forcaOp = f => f >= 70 ? 'muito forte' : f >= 55 ? 'forte' : f >= 40 ? 'média' : f >= 25 ? 'fraca' : 'muito fraca';
const mexeOp = (S, v) => { const o = oposicao(S); o.f = cl(o.f + v, 5, 95); };
export const CONTRA = {
  conversa: { n: 'Chamar para conversar', x: 'Baixa a tensão e agrada o Congresso', cd: 100, cap: 3, f: S => { mexeOp(S, -4); for (const b of S.g.bl) if (!b.eu) b.hum = cl(b.hum + 4, -100, 100); G.mexe(S, { media: 2 }); return certo(`${S.g.op.n} saiu do palácio elogiando a conversa.`); } },
  rebate: { n: 'Rebater na imprensa', x: 'Funciona melhor quando o assunto vai bem', cd: 45, f: S => { const v = TEMA[S.g.op.t].v(S); if (rnd(S) < .48 + v * .3 + fala(S)) { mexeOp(S, -7); return certo('Seus números calaram as críticas por enquanto.'); } mexeOp(S, 4); G.mexe(S, { media: -2 }); return erro('A resposta soou fraca e deu mais espaço à oposição.'); } },
  investiga: { n: 'Investigar o passado', x: 'Se nada aparecer, vira escândalo contra você', cd: 200, f: S => { S.g.ind.cor = cl(S.g.ind.cor + 1.5, 0, 100); if (rnd(S) < .42) { mexeOp(S, -18); noticia(S, `Contratos antigos de ${S.g.op.n} viram caso de polícia.`, 'eu', 1); return certo('Acharam contratos suspeitos. A oposição perdeu força.'); } mexeOp(S, 12); G.mexe(S, { media: -5, jovens: -4 }); noticia(S, 'Governo é acusado de perseguir a oposição.', 'eu', 1); return erro('Não havia nada. Agora falam em perseguição política.'); } },
  prende: { n: 'Mandar prender', x: 'Cala a oposição e choca o mundo', cd: 900, grave: 1, q: S => S.g.reg !== 'd', f: S => { const g = S.g, n = g.op.n; mexeOp(S, -35); g.ind.lib = cl(g.ind.lib - 7, 0, 100); G.mexe(S, { jovens: -9, media: -7, mil: 2 }); for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, D.p[k].r.reg === 'd' ? -6 : 0); noticia(S, `${n} vai para a prisão por ordem do governo.`, 'eu', 1); return certo(`${n} está na prisão. Os protestos começaram.`); } },
};
export function contraOp(S, k) {
  const c = CONTRA[k], w = M.falta(S, 'op-' + k); oposicao(S); if (w) return erro(`Espere ${w} dias.`); if (c.cap && S.g.cap < c.cap) return erro(`Falta capital político: são precisos ${c.cap}.`);
  S.g.cap -= c.cap || 0; M.espera(S, 'op-' + k, c.cd); return c.f(S);
}
CENA.opo = (S, d) => { // a oposição ataca num tema
  const o = oposicao(S), T = TEMA[d.t], v = T.v(S);
  return { cena: 'Notícia da manhã', quem: [o.n, papelOp(S)], t: `Críticas: ${T.n}`, x: `“${T.a}”`, o: [
    ['Responder com os números', { sorte: [cl(.5 + v * .4 + fala(S), .08, .92), { fn: c => { mexeOp(c.S, -6); }, g: { [T.g]: 3 }, t: 'Os números falaram por você. A crítica perdeu força.' }, { fn: c => { mexeOp(c.S, 5); }, g: { [T.g]: -3 }, t: 'Ninguém se convenceu. A vida das pessoas conta outra história.' }] }, v > .25 ? 'Os números estão a seu favor' : v < -.25 ? 'Os números estão contra você' : 'Os números não ajudam nem atrapalham'],
    ['Admitir o problema e anunciar um plano', { pib: -.06, g: { [T.g]: 3 }, fn: c => { mexeOp(c.S, -1); } }],
    ['Atacar de volta', { g: { baixa: 1, media: -2 }, sorte: [.5 + fala(S), { fn: c => { mexeOp(c.S, -5); }, t: 'A resposta dura agradou a sua base.' }, { fn: c => { mexeOp(c.S, 6); }, t: 'Você perdeu o controle na frente das câmeras.' }] }],
    ['Não responder', { fn: c => { mexeOp(c.S, 2.5); } }, 'A oposição ganha um pouco de espaço']] };
};

// ---------- entrevista coletiva ----------
const VEICULO = ['TV Central', 'Rádio Meridiano', 'Folha da Capital', 'Portal Vértice', 'Canal Aberto', 'Revista Ponto', 'Agência Norte', 'Diário do Povo Livre'];
EXTRA.coletiva = S => { const us = [], v = [...VEICULO]; S.dec.push({ k: 'col', n: 0, pt: 0, qs: escolheTemas(S, 3).map(t => { const j = novoNome(S, us); us.push(j); return { t, j, o: v.splice(Math.floor(rnd(S) * v.length), 1)[0] }; }) }); };
CENA.col = (S, d) => {
  if (d.n >= d.qs.length) { const p = d.pt, r = p >= 3 ? ['Entrevista brilhante', 'Os jornais elogiam a sua clareza.', { a: 2, cap: 7, cong: 3 }] : p >= 1 ? ['Boa entrevista', 'Você saiu melhor do que entrou.', { a: .8, cap: 4 }] : p > -2 ? ['Entrevista morna', 'Amanhã ninguém se lembra.', { cap: 1 }] : ['Um desastre ao vivo', 'Os cortes da entrevista não param de circular.', { a: -2.5, cap: -4 }]; return { cena: 'Entrevista coletiva', t: r[0], x: r[1], o: [['Encerrar', r[2]]] }; }
  const q = d.qs[d.n], T = TEMA[q.t], v = T.v(S), vai = (pt, t) => ({ fn: c => { segue(c.S, { ...d, n: d.n + 1, pt: d.pt + pt }); return t; } });
  return { cena: `Entrevista coletiva, pergunta ${d.n + 1} de ${d.qs.length}`, quem: [q.j, q.o], t: cap(T.n), x: `“${T.p(S)}”`, o: [
    ['Mostrar os números', { sorte: [cl(.5 + v * .42 + fala(S) + calma(S), .08, .94), { g: { [T.g]: 3, media: 1 }, ...vai(1.5, 'Resposta segura. A sala anotou tudo.') }, { g: { [T.g]: -3, media: -1 }, ...vai(-1.5, 'Outro jornalista corrigiu os seus números ao vivo.') }] }, v > .25 ? 'O assunto vai bem' : v < -.25 ? 'O assunto vai mal' : 'O assunto está parado'],
    ['Admitir o problema', { cap: -1, g: { media: 2, apos: 1 }, ...vai(v < 0 ? 1 : 0, v < 0 ? 'A sinceridade pegou todos de surpresa.' : 'Soou estranho: o problema nem era tão grande.') }],
    ['Prometer resultado em seis meses', { g: { [T.g]: 4 }, fn: c => { c.g.cob = (c.g.cob || []).filter(x => x.t !== q.t); c.g.cob.push({ t: q.t, d: c.S.dia + 180, v }); segue(c.S, { ...d, n: d.n + 1, pt: d.pt + .5 }); return 'A manchete de amanhã já está pronta. Vão cobrar.'; } }, 'A imprensa volta ao assunto em 180 dias'],
    d.n % 2 ? ['Fazer uma piada', { sorte: [.5 + fala(S), { g: { jovens: 3 }, ...vai(1, 'A sala inteira riu.') }, { g: { [T.g]: -3 }, ...vai(-1, 'Silêncio. Ninguém achou graça.') }] }] : ['Criticar a imprensa', { g: { baixa: 2, media: -4 }, i: { lib: -.6 }, ...vai(-.7, 'Metade do país aplaudiu. A outra metade desligou a TV.') }]] };
};
CENA.cob = (S, d) => { // cobrança de uma promessa feita ao vivo
  const T = TEMA[d.t], ok = T.v(S) > d.v + .12 || T.v(S) > .55; return { cena: 'A imprensa cobra', t: ok ? 'Você cumpriu a palavra' : 'Seis meses depois', x: ok ? `Em ${T.n.replace(/^(o|a|os|as|suas) /, '')}, o resultado que você prometeu ao vivo apareceu.` : `Os jornais repetem o vídeo da sua promessa sobre ${T.n}. Quase nada mudou.`,
    o: ok ? [['Agradecer ao país', { a: 2, cap: 5, g: { [T.g]: 4 } }]] : [['Pedir desculpas', { a: -1, g: { [T.g]: -3, media: 2 } }], ['Culpar o Congresso', { cong: -8, g: { [T.g]: -2 } }], ['Dizer que foi mal interpretado', { a: -2.5, cap: -3 }]] };
};

// ---------- campanha ----------
export const MSG = { obra: { n: 'O que você já fez', x: 'Rende mais com aprovação alta' }, medo: { n: 'O perigo do rival', x: 'Rende muito ou volta contra você' }, futuro: { n: 'O futuro do país', x: 'Rende sempre a mesma coisa' } };
export const fundo = S => S.g.el.cx ??= Math.round(cl(24 + (S.g.gr.emp.h - 40) * .5, 12, 45));
function rende(S, base) { const m = S.g.el.msg || 'futuro', a = N(S).apr; return base * (m === 'obra' ? cl((a - 28) / 20, .25, 1.6) : m === 'medo' ? (rnd(S) < .68 ? 1.5 : -.8) : 1) * (1 + fala(S)); }
const ganha = (S, v) => { const e = S.g.el; e.x += v > 0 ? v * Math.max(.08, 1 - e.x / 8) : v; };
const soma = (r, v) => { r.x = arr(cl(r.x + v * (v > 0 ? Math.max(.15, 1 - r.x / 10) : 1), -12, 12)); };
export const CAMP = {
  comicio: { n: 'Comício', x: 'Praça cheia, com todas as câmeras', c: 6, dias: 4, reg: 1, f: (S, r) => { const v = rende(S, 3.4); soma(r, v); return v > 0 ? `O comício lotou. Região: ${r.n}.` : 'O ataque ao rival pegou mal na região.'; } },
  rua: { n: 'Ir às ruas', x: 'Mercados, ônibus e apertos de mão', c: 1, dias: 3, reg: 1, f: (S, r) => { soma(r, 1.7 + rnd(S)); G.agradaRegiao(r, 1); return `Você ouviu muita gente. Região: ${r.n}.`; } },
  tv: { n: 'Comercial na TV', x: 'Fala com o país inteiro', c: 15, cd: 14, f: S => { const v = rende(S, 1.8); ganha(S, v); return v > 0 ? 'O comercial foi bem recebido.' : 'O comercial agressivo afastou os indecisos.'; } },
  redes: { n: 'Vídeos curtos', x: 'Fala com os jovens nas redes', c: 5, cd: 9, f: S => { const ok = rnd(S) < .72 + fala(S); G.mexe(S, { jovens: ok ? 5 : -3 }); ganha(S, ok ? .5 : -.4); return ok ? 'O vídeo rodou o país em uma noite.' : 'O vídeo virou piada.'; } },
  jantar: { n: 'Jantar com doadores', x: 'Enche o caixa e deixa favores a pagar', c: 0, dias: 3, cd: 20, f: S => { S.g.el.cx = Math.min(100, fundo(S) + 20); G.mexe(S, { emp: 3, baixa: -1 }); S.g.ind.cor = cl(S.g.ind.cor + 1, 0, 100); return 'O caixa da campanha recebeu 20 pontos.'; } },
  vaquinha: { n: 'Vaquinha na internet', x: 'Pouco dinheiro, sem favores', c: 0, cd: 25, f: S => { const v = Math.round(4 + N(S).apr / 9); S.g.el.cx = Math.min(100, fundo(S) + v); return `Pequenas doações somaram ${v} pontos no caixa.`; } },
  treino: { n: 'Treinar para o debate', x: 'Até três treinos. Você erra menos ao vivo', c: 2, dias: 3, q: S => (S.g.el.tr || 0) < 3 && S.g.man.fim - S.dia > 70, f: S => { S.g.el.tr = (S.g.el.tr || 0) + 1; return `Treino ${S.g.el.tr} de 3 concluído.`; } },
};
export function campanha(S, k, i) {
  const g = S.g, a = CAMP[k], r = a.reg ? G.regioes(S)[i] : null; if (!g.el) return erro('A campanha ainda não começou.'); if (a.reg && !r) return erro('Escolha uma região.'); if (a.q && !a.q(S)) return erro('Não dá mais para fazer isso.');
  if (M.falta(S, 'cm' + k)) return erro(`Espere ${M.falta(S, 'cm' + k)} dias para repetir.`); if (a.dias && g.ag > S.dia) return erro(`Sua agenda está cheia por mais ${g.ag - S.dia} dias.`); if (fundo(S) < a.c) return erro('O caixa da campanha não alcança. Procure doações.');
  g.el.cx -= a.c; if (a.dias) g.ag = S.dia + a.dias; if (a.cd) M.espera(S, 'cm' + k, a.cd); return certo(a.f(S, r));
}
function rival(S) { // o rival também faz campanha, uma ação por semana
  const g = S.g, l = G.regioes(S), r = [...l].sort((a, b) => Math.abs(G.votoRegiao(S, a, g.el.x) - 50) - Math.abs(G.votoRegiao(S, b, g.el.x) - 50))[Math.floor(rnd(S) * Math.min(3, l.length))]; soma(r, -(.5 + rnd(S) * 1.1) * (.6 + oposicao(S).f / 120)); g.el.onde = r.n;
  for (const q of l) q.x = arr(q.x * .94); g.el.cx = Math.min(100, fundo(S) + 1.5); if (rnd(S) < .22) noticia(S, `${g.el.riv.n} reúne multidão. Região: ${r.n}.`, 'eu');
}
EXTRA.debate = S => { S.dec.push({ k: 'deb', n: 0, eu: 0, ri: 0, ts: escolheTemas(S, 4) }); };
CENA.deb = (S, d) => {
  const riv = S.g.el?.riv.n || oposicao(S).n, pl = [[S.g.perfil.nome, d.eu], [riv, d.ri]], F = d.ts.length;
  if (d.n >= F) { const v = d.eu - d.ri; return { cena: 'Fim do debate', placar: pl, t: v >= 3 ? 'Você venceu o debate' : v > 0 ? 'Vitória apertada' : v > -3 ? 'O rival foi um pouco melhor' : 'Noite para esquecer', x: v > 0 ? 'As pesquisas da madrugada mostram indecisos vindo para o seu lado.' : 'As pesquisas da madrugada não são boas.', o: [['Apagar as luzes', { fn: c => { if (c.g.el) c.g.el.x += cl(v * .9, -6, 6); } }]] }; }
  const T = TEMA[d.ts[d.n]], v = T.v(S), tr = (S.g.el?.tr || 0) * .07, ab = d.n === F - 1, passo = (e, r, t) => ({ fn: c => { segue(c.S, { ...d, n: d.n + 1, eu: d.eu + e, ri: d.ri + r }); return t; } });
  return { cena: `Debate na TV, bloco ${d.n + 1} de ${F}`, placar: pl, quem: [riv, 'Olhando para a câmera'], t: cap(T.n), x: `“${T.a}”`, o: [
    ['Responder com fatos', { sorte: [cl(.5 + v * .35 + tr + fala(S), .1, .93), passo(2, 0, 'Fato, número, data. A plateia aplaudiu.'), passo(0, 1, 'Você se perdeu nos números.')] }, v > .25 ? 'O tema é bom para você' : v < -.25 ? 'O tema é ruim para você' : 'Tema equilibrado'],
    ['Contar a história de uma família', { sorte: [cl(.55 + tr + fala(S), .1, .93), passo(1, 0, 'O estúdio ficou em silêncio. Funcionou.'), passo(0, 1, 'Soou ensaiado.')] }, 'Menos risco, menos ganho'],
    ['Partir para o ataque', { sorte: [cl(.42 + tr + fala(S) + (50 - oposicao(S).f) / 200, .1, .9), passo(3, 0, `${riv} ficou sem resposta.`), passo(0, 3, 'O contra-ataque foi pior. A plateia riu de você.')] }, 'Tudo ou nada'],
    ab ? ['Falar direto com quem está em casa', { sorte: [cl(.35 + N(S).apr / 140 + tr, .1, .93), passo(2, 0, 'Suas palavras finais vão abrir os jornais.'), passo(0, 1, 'O tempo acabou no meio da frase.')] }, 'Depende da sua aprovação'] : ['Fazer uma promessa nova', { pib: -.12, g: { [T.g]: 2 }, ...passo(1, 0, 'A promessa agradou. Agora é cumprir.') }]] };
};
EXTRA.apura = S => { if (S.g.res.rg?.length > 1) S.dec.push({ k: 'apu', p: 1 }); };
CENA.apu = (S, d) => { // noite da eleição, região por região
  const r = S.g.res, n = r.rg.length, l = r.rg.slice(0, d.p), pc = l.reduce((a, x) => a + x.p, 0), v = l.reduce((a, x) => a + x.p * x.v, 0) / pc, pv = d.p >= n; return { cena: 'Noite da eleição', placar: [[r.eu, n1(v) + '%'], [r.riv, n1(100 - v) + '%']], t: `${Math.round(pc * 100)}% dos votos contados`, x: v >= 50 ? 'Você está na frente.' : `${r.riv} está na frente.`, tab: l.map(x => [x.n, n1(x.v) + '%', x.v >= 50 ? 'pos' : 'neg']), o: [[pv ? 'Ver o resultado final' : 'Esperar a próxima região', { fn: c => { if (!pv) segue(c.S, { ...d, p: d.p + 1 }); } }], ...(pv ? [] : [['Ir direto ao resultado', {}]])] };
};

// ---------- regiões ----------
export function visitaRegiao(S, i) { const g = S.g, r = G.regioes(S)[i]; if (g.ag > S.dia) return erro(`Sua agenda está cheia por mais ${g.ag - S.dia} dias.`); if (M.falta(S, 'rv' + i)) return erro(`Você esteve lá há pouco. Espere ${M.falta(S, 'rv' + i)} dias.`); g.ag = S.dia + 5; M.espera(S, 'rv' + i, 90); G.agradaRegiao(r, 6); if (r.gv.l < 1 && rnd(S) < .3) { r.gv.l++; return certo(`A visita aproximou você de ${r.gv.n}, que governa a região.`); } return certo(`Visita feita. O clima melhorou: ${r.n}.`); }
export const custoRegiao = (S, i) => G.pib(S) * .0015 * G.regioes(S)[i].p;
export function verbaRegiao(S, i) { const r = G.regioes(S)[i], c = custoRegiao(S, i), n = N(S); if (n.din < c) return erro('Falta dinheiro no tesouro.'); if (M.falta(S, 'rb' + i)) return erro(`A região recebeu verba há pouco. Espere ${M.falta(S, 'rb' + i)} dias.`); M.espera(S, 'rb' + i, 120); n.din -= c; G.agradaRegiao(r, 5); if (r.gv.l < 1 && rnd(S) < .45) r.gv.l++; return certo(`Verba enviada. Região: ${r.n}.`); }
export const LADO = { 1: 'Do seu lado', 0: 'Sem lado definido', '-1': 'Na oposição' };
const PROB = [
  { q: r => /[rp]/.test(r.k), t: 'Seca', x: 'O gado morre e as torneiras secaram.', c: .06 }, { q: r => /[ut]/.test(r.k), t: 'Enchente', x: 'Milhares de famílias perderam tudo na chuva desta noite.', c: .08 }, { q: r => /u/.test(r.k), t: 'Apagão', x: 'A região está há dois dias sem luz.', c: .05 }, { q: r => /[rd]/.test(r.k), t: 'Conflito por terras', x: 'Dois lados armados disputam a mesma fazenda.', c: .03 }, { q: r => /t/.test(r.k), t: 'Fábrica vai fechar', x: 'Doze mil empregos dependem dela.', c: .07 }, { q: () => 1, t: 'Hospital em colapso', x: 'O maior hospital da região parou de receber pacientes.', c: .05 },
];
CENA.reg = (S, d) => { const r = G.regioes(S)[d.r], p = PROB[d.p], m = v => c => { const q = c.g.rg[d.r]; G.agradaRegiao(q, v); }; return { cena: `Região: ${r.n}`, ordem: 1, quem: [r.gv.n, `Governa a região. ${LADO[r.gv.l]}`], t: p.t, x: p.x, o: [
  ['Ir até lá hoje', { cap: -2, pib: -p.c / 2, fn: c => { m(7)(c); c.g.ag = Math.max(c.g.ag, c.S.dia + 4); } }, 'Ocupa quatro dias da sua agenda. O clima na região melhora muito'], ['Mandar dinheiro', { pib: -p.c, fn: m(5) }, 'O clima na região melhora'], [r.gv.l < 0 ? 'Culpar quem governa a região' : 'Deixar com quem governa a região', { cap: r.gv.l < 0 ? 1 : 0, fn: c => { m(-6)(c); if (c.rnd() < .5) c.g.rg[d.r].gv.l = Math.max(-1, r.gv.l - 1); } }, 'O clima na região piora']] }; };

// ---------- líderes de outros países ----------
const sorteFixa = n => { let t = (n * 2654435761) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const JEITO = { vaidade: { x: 'Adora ser o centro das atenções', bom: 'elogio', ruim: 'duro' }, pressa: { x: 'Odeia perder tempo', bom: 'direto', ruim: 'humor' }, negocio: { x: 'Só pensa em negócios', bom: 'troca', ruim: 'elogio' }, cautela: { x: 'Desconfia de todo mundo', bom: 'ouvir', ruim: 'direto' }, alegria: { x: 'Faz piada de tudo', bom: 'humor', ruim: 'duro' }, dureza: { x: 'Só respeita quem é firme', bom: 'duro', ruim: 'ouvir' } };
const TOM = { elogio: 'Elogiar o país e a liderança', direto: 'Ir direto ao assunto', troca: 'Oferecer algo em troca', ouvir: 'Ouvir com paciência primeiro', humor: 'Quebrar o gelo com uma piada', duro: 'Falar com firmeza' };
export function lider(S, i) { // o mesmo enquanto o governo de lá não mudar
  const sm = S.g?.sm ?? 7, q = S.g?.tr?.[i] || 0; let k = sm % 1e6 + i * 131 + q * 7919; const r = () => sorteFixa(k += 97), ks = Object.keys(JEITO); return { n: nomeNovo(D.p[i], r, S.g ? [S.g.perfil.nome] : []), j: ks[Math.floor(r() * ks.length)], c: D.p[i].r.cargo };
}
export const jeito = (S, i) => JEITO[lider(S, i).j].x;
M.gancho.novoLider = (S, k) => { if (!S.g || k === S.eu) return; (S.g.tr ??= {})[k] = (S.g.tr[k] || 0) + 1; };
const ASSUNTO = {
  comercio: { n: 'Propor um acordo comercial', q: (S, j) => !M.comercio(S, S.eu, j) && !M.sancao(S, S.eu, j), b: .3, sim: (S, j) => { M.mudaRel(S, S.eu, j, Math.max(4, 13 - M.rel(S, S.eu, j))); delete S.esp[`c${S.eu}-${j}`]; const r = M.acordo(S, S.eu, j); return r.ok ? 'Fechado. As equipes assinam o acordo comercial nesta semana.' : 'A conversa abriu a porta para um acordo.'; } },
  tensao: { n: 'Baixar a tensão', q: (S, j) => M.rel(S, S.eu, j) < 25, b: .42, sim: (S, j) => { M.mudaRel(S, S.eu, j, 14); if (S.g.am?.j === j) { S.g.am.d += 90; return 'A relação melhorou, e a ameaça foi adiada por 90 dias.'; } return 'A conversa foi melhor do que qualquer nota oficial. Relação +14.'; } },
  sancao: { n: 'Pedir o fim das sanções', q: (S, j) => M.sancao(S, S.eu, j) && M.autorSancao(S, S.eu, j) !== S.eu, b: .25, sim: (S, j) => { M.sancionar(S, j, S.eu, true); return 'As sanções serão retiradas ainda hoje.'; } },
  armas: { n: 'Pedir armas e dinheiro', q: (S, j) => (M.inimigos(S, S.eu).length || S.g.am) && M.rel(S, S.eu, j) > 0, b: .35, sim: (S, j) => { const n = N(S), v = Math.min(M.pibDe(S, j) * .001, G.pib(S) * .012); n.din += v; S.n[j].din -= v; n.q = Math.min(3, +(n.q + .05).toFixed(2)); M.mudaRel(S, S.eu, j, -4); return `O primeiro avião de carga chega amanhã, com armas e ${G.usd(v)}.`; } },
  alianca: { n: 'Propor uma aliança militar', q: (S, j) => !M.aliado(S, S.eu, j) && M.rel(S, S.eu, j) > 22 && !M.inimigos(S, S.eu).some(k => M.aliado(S, j, k)), b: .12, sim: (S, j) => { M.aliaA(S, S.eu, j); M.mudaRel(S, S.eu, j, 10); noticia(S, `Aliança militar assinada com ${M.o(j)}.`, 'eu', 1); return 'Se atacarem um, atacam os dois. A aliança está assinada.'; } },
  conversa: { n: 'Só manter contato', b: .8, sim: (S, j) => { M.mudaRel(S, S.eu, j, 6); return 'Foi uma boa conversa. Relação +6.'; } },
};
const chanceLig = (S, j, as, tom) => { const l = JEITO[lider(S, j).j]; return cl(ASSUNTO[as].b + M.rel(S, S.eu, j) / 160 + (G.comp(S, 'rel') - 3) * .04 + (G.ORIGEM[S.g.perfil.origem]?.dip ? .08 : 0) + (tom === l.bom ? .28 : tom === l.ruim ? -.25 : 0), .04, .95); };
export function ligar(S, j) { if (M.guerra(S, S.eu, j)) return erro('Vocês estão em guerra. Ninguém atende.'); if (M.falta(S, 'lg' + j)) return erro(`Vocês conversaram há pouco. Espere ${M.falta(S, 'lg' + j)} dias.`); M.espera(S, 'lg' + j, 75); S.dec.push({ k: 'lig', a: { j }, p: 0 }); return certo(''); }
CENA.lig = (S, d, c) => {
  const j = c.j, l = lider(S, j), quem = [l.n, `${l.c}, ${M.nome(j)}. ${JEITO[l.j].x}`], cena = d.cu ? 'Reunião a portas fechadas' : 'Ligação direta';
  if (!d.as) { const as = Object.keys(ASSUNTO).filter(k => !ASSUNTO[k].q || ASSUNTO[k].q(S, j)).slice(0, 4); if (!as.includes('conversa')) as.push('conversa'); return { cena, quem, t: d.cu ? 'O que você quer desta reunião?' : 'A ligação foi atendida', x: `“Bom falar com você. Do que se trata?” A relação entre vocês está em ${M.rel(S, S.eu, j)}.`, o: as.map(k => [ASSUNTO[k].n, { fn: x => segue(x.S, { ...d, as: k }) }]) }; }
  const je = JEITO[l.j], ks = Object.keys(TOM), tons = [je.bom, je.ruim, ...ks.filter(k => k !== je.bom && k !== je.ruim).slice(j % 2, j % 2 + 2)].sort((a, b) => ks.indexOf(a) - ks.indexOf(b)), A = ASSUNTO[d.as];
  return { cena, quem, t: A.n, x: `Como você conduz a conversa? ${JEITO[l.j].x}.`, o: tons.map(t => [TOM[t], { sorte: [chanceLig(S, j, d.as, t), { fn: x => A.sim(x.S, j) }, { fn: x => { M.mudaRel(x.S, x.S.eu, j, t === je.ruim ? -7 : -1); return t === je.ruim ? 'O tom errado azedou a conversa. Relação −7.' : '“Vou pensar.” Em diplomacia, isso quer dizer não.'; } }] }]) };
};

export function libertar(S, t) { // devolver um país conquistado
  const e = S.eu; if (S.t[t].dono !== e || t === e) return erro('Esse território não é seu.'); if (S.bat[t]) return erro('Há uma batalha no território.'); M.liberta(S, t, e); M.aliaA(S, e, t); M.mudaRel(S, e, t, 120); const n = N(S); n.infa = Math.max(0, n.infa - 14); for (let k = 0; k < D.N; k++) M.mudaRel(S, e, k, 4); G.mexe(S, { mil: -4, jovens: 4 });
  noticia(S, `${M.O(t)} ${M.vb(t, 'volta', 'voltam')} a ser independente, com um governo aliado seu.`, 'eu', 1); return certo(`${M.O(t)} ${M.vb(t, 'é um país livre', 'são um país livre')} de novo, e seu aliado.`);
}

// ---------- ameaça de guerra ----------
const razao = (S, i) => { const e = S.eu, meu = M.fronteira(S, i, e) ? M.poder(S, i) * .8 : Math.min(M.poder(S, i) * .6, M.transporte(S, i) * S.n[i].q); return meu / Math.max(1, M.defesa(S, e)); };
M.gancho.ameaca = (S, i) => { if (S.g.am || M.falta(S, 'am' + i)) return; M.espera(S, 'am' + i, 420); S.g.am = { j: i, d: S.dia + 60 }; noticia(S, `${M.O(i)} ${M.vb(i, 'concentra', 'concentram')} tropas e ${M.vb(i, 'ameaça', 'ameaçam')} atacar você.`, 'eu', 1); S.dec.push({ k: 'ulti', a: { j: i } }); };
CENA.ulti = (S, d, c) => { const j = c.j, l = lider(S, j), am = v => x => { if (x.g.am) x.g.am.d += v; }, amigo = [...Array(D.N).keys()].filter(k => k !== S.eu && k !== j && vivo(S, k) && M.rel(S, k, S.eu) > 25 && M.rel(S, k, j) < 5 && !M.aliado(S, k, S.eu)).sort((a, b) => M.poder(S, b) - M.poder(S, a))[0];
  return { grave: 1, m: 'def', rec: razao(S, j) > 2.2 ? 1 : 2, quem: [l.n, `${l.c}, ${M.nome(j)}`], t: 'Ultimato', x: `“Vocês têm 60 dias para ceder.” ${M.O(j)} ${M.vb(j, 'reuniu', 'reuniram')} tropas contra você. ${razao(S, j) > 1 ? `Hoje o ataque deles valeria ${n1(razao(S, j))} vezes a sua defesa.` : 'Hoje a sua defesa aguentaria o ataque.'}`, o: [
    ['Ceder parte do que pedem', { pib: -1, a: -4, g: { mil: -9 }, r: 32, fn: x => { x.g.am = null; return 'O perigo passou, mas o país engoliu a humilhação.'; } }, 'A ameaça acaba'],
    ['Negociar para ganhar tempo', { cap: -5, sorte: [x => .5 + (G.comp(x.S, 'rel') - 3) * .08, { r: 12, fn: am(150), t: 'As conversas vão longe. Você ganhou uns cinco meses.' }, { r: 2, fn: am(20), t: 'Eles perceberam a manobra. Você ganhou só vinte dias.' }] }],
    ['Mobilizar o exército', { pib: -.5, tropas: .15, g: { mil: 7, jovens: -4 }, r: -5, fn: x => { const T = x.S.t[x.S.eu]; T.fort = Math.min(5, T.fort + 1); } }, 'A defesa do país sobe um nível'],
    amigo != null ? [`Pedir proteção ${M.ao(amigo)}`, { cap: -4, sorte: [cl(.25 + M.rel(S, amigo, S.eu) / 130, .1, .85), { fn: x => { M.aliaA(x.S, x.S.eu, amigo); M.mudaRel(x.S, x.S.eu, amigo, 10); noticia(x.S, `${M.O(amigo)} ${M.vb(amigo, 'promete', 'prometem')} defender você.`, 'eu', 1); return `${M.O(amigo)} ${M.vb(amigo, 'assinou', 'assinaram')} uma aliança militar com você.`; } }, { r: -3, t: 'Mandaram palavras bonitas. Nenhum soldado.' }] }, 'Pode virar uma aliança militar'] : ['Denunciar ao mundo', { mundo: 2, r: -4, fn: x => { x.S.n[j].infa += 8; } }]] }; };
function vigiaAmeaca(S) {
  const g = S.g, a = g.am; if (!a) return; if (!vivo(S, a.j) || M.guerra(S, S.eu, a.j) || M.aliado(S, S.eu, a.j)) { g.am = null; return; } if (S.dia < a.d) return; g.am = null;
  const f = razao(S, a.j), r = M.rel(S, S.eu, a.j); if (f > 1.15 && r < -5 && !M.inimigos(S, a.j).length && rnd(S) < .8) { M.declarar(S, a.j, S.eu); return; }
  noticia(S, `${M.O(a.j)} ${M.vb(a.j, 'recua', 'recuam')} as tropas da sua fronteira.`, 'eu', 1); G.mexe(S, G.todos(2)); g.cap = cl(g.cap + 6, 0, 100);
}

// ---------- cúpulas ----------
const G20 = 'ARG AUS BRA CAN CHN FRA DEU IND IDN ITA JPN MEX RUS SAU ZAF KOR TUR GBR USA'.split(' ');
const CUP = {
  onu: { n: 'Assembleia da ONU', x: 'Líderes de quase todos os países estão reunidos. Você fala em dois dias.', dis: [['Paz entre os países', { mundo: 2, g: { jovens: 2 } }], ['Comida e remédio para todos', { mundo: 2, g: { baixa: 2, emp: -1 } }], ['Defender o seu país das críticas', { mundo: -1, g: { apos: 3, mil: 3 } }], ['Cobrar as grandes potências', { mundo: 1, a: 1, fn: c => { for (const k of ['USA', 'CHN', 'RUS']) if (D.ix[k] !== c.S.eu) M.mudaRel(c.S, c.S.eu, D.ix[k], -5); } }, 'Estados Unidos, China e Rússia não vão gostar']],
    fim: ['Resolução contra o país mais agressivo do mundo', 'Votar sim', 'Votar não'] },
  g20: { n: 'Cúpula do G20', x: 'As maiores economias do mundo se encontram por dois dias.', dis: [['Abrir mercados', { bon: .35, g: { emp: 4, campo: -1 } }], ['Taxar os super-ricos do mundo', { mundo: 1, g: { baixa: 3, trab: 2, emp: -4 } }], ['Perdoar dívidas de países pobres', { pib: -.05, mundo: 3 }], ['Proteger a indústria nacional', { mundo: -1, g: { trab: 4 }, bon: .1 }]], fim: ['Declaração final sobre comércio', 'Assinar', 'Não assinar'] },
  cop: { n: 'Conferência do Clima', x: 'O mundo quer saber quanto o seu país vai cortar de poluição.', dis: [['Meta ousada, com dinheiro', { pib: -.35, i: { amb: 5 }, mundo: 3, g: { jovens: 5, emp: -3 } }], ['Meta moderada', { pib: -.1, i: { amb: 2 }, mundo: 1, g: { jovens: 1 } }], ['Pedir que os ricos paguem', { sorte: [.45, { pib: .15, mundo: 1, t: 'Um fundo internacional vai ajudar o seu país.' }, { mundo: -1, t: 'Ninguém abriu a carteira.' }] }], ['Não assumir metas', { mundo: -3, g: { emp: 3, campo: 3, jovens: -6 } }]], fim: ['Acordo para deixar o carvão', 'Assinar', 'Não assinar'] },
};
function abreCupula(S, c) {
  const e = S.eu, v = [...Array(D.N).keys()].filter(k => k !== e && vivo(S, k) && !M.guerra(S, e, k) && (c !== 'g20' || G20.includes(D.p[k].id))), forte = [...v].sort((a, b) => M.pibDe(S, b) - M.pibDe(S, a)).slice(0, 6), l = [um(S, forte)];
  const pior = [...v].sort((a, b) => M.rel(S, e, a) - M.rel(S, e, b) + (D.p[b].fo - D.p[a].fo) * .5)[0], perto = v.filter(k => D.reg[k] === D.reg[e] && !l.includes(k) && k !== pior).sort((a, b) => M.pibDe(S, b) - M.pibDe(S, a)).slice(0, 5); if (pior != null && !l.includes(pior)) l.push(pior); if (perto.length) l.push(um(S, perto)); S.dec.push({ k: 'cup', c, p: 0, l });
}
const maisAgressivo = S => { let m = null, x = 12; for (let k = 0; k < D.N; k++) if (k !== S.eu && vivo(S, k) && S.n[k].infa > x) { x = S.n[k].infa; m = k; } return m; };
CENA.cup = (S, d) => {
  const C = CUP[d.c], vai = (x = {}) => ({ ...x, fn: c => { const t = x.fn?.(c); segue(c.S, { ...d, p: d.p + 1 }); return t; } }), cena = C.n, ch = S.g.min.rel;
  if (d.p === 0) return { cena, ordem: 1, t: 'Você vai?', x: C.x, o: [['Ir pessoalmente', { fn: c => { c.g.ag = Math.max(c.g.ag, c.S.dia) + 5; segue(c.S, { ...d, p: 1 }); } }, 'Ocupa cinco dias da sua agenda'], [ch ? `Mandar ${ch.n}` : 'Mandar o vice', { mundo: ch && ch.c >= 4 ? 1 : -1, cap: 2 }], ['Não participar', { mundo: -2, g: { apos: 1, media: -2 } }]] };
  if (d.p === 1) return { cena, t: 'O seu discurso', x: 'O salão está cheio e as câmeras estão ligadas. Qual é a sua mensagem?', o: C.dis.map(([t, e, o]) => [t, e.sorte ? { ...e, fn: vai().fn } : vai(e), o]) };
  if (d.p === 2) { const l = d.l.filter(k => vivo(S, k)); return { cena, t: 'Uma reunião a sós', x: 'Sobrou uma hora na agenda. Com quem você quer falar?', o: [...l.map(k => { const L = lider(S, k); return [`${L.n}, ${M.nome(k)}`, { fn: c => { segue(c.S, { ...d, p: 3 }); segue(c.S, { k: 'lig', a: { j: k }, cu: 1 }); } }, `${JEITO[L.j].x}. Relação ${M.rel(S, S.eu, k)}`]; }), ['Descansar no hotel', { cap: 3, fn: vai().fn }]] }; }
  const ag = d.c === 'onu' ? maisAgressivo(S) : null; if (d.c === 'onu' && ag == null) return { cena, t: 'Fim da assembleia', x: 'Os líderes voltam para casa. O mundo está um pouco mais calmo.', o: [['Voltar ao palácio', { cap: 2 }]] };
  if (ag != null) return { cena, t: 'A última votação', x: `O mundo vota uma resolução contra ${M.o(ag)}, por causa das guerras.`, o: [['Votar sim', { mundo: 1, fn: c => { M.mudaRel(c.S, c.S.eu, ag, -14); c.S.n[ag].infa += 4; } }, `A relação com ${M.o(ag)} cai 14 pontos`], ['Não votar', { cap: -1 }], ['Votar não', { mundo: -2, fn: c => { M.mudaRel(c.S, c.S.eu, ag, 14); } }, `A relação com ${M.o(ag)} sobe 14 pontos`]] };
  return { cena, t: C.fim[0], x: 'O texto final está na mesa. Todos olham para você.', o: d.c === 'cop' ? [[C.fim[1], { mundo: 2, i: { amb: 2 }, g: { jovens: 3, trab: -2 }, bon: -.15 }], [C.fim[2], { mundo: -2, g: { trab: 2, emp: 2, jovens: -3 } }]] : [[C.fim[1], { mundo: 1, bon: .2, g: { emp: 2 } }], ['Exigir mudanças no texto', { sorte: [.45 + (G.comp(S, 'rel') - 3) * .06, { a: 1.5, bon: .3, t: 'Mudaram o texto do jeito que você queria.' }, { mundo: -1, t: 'Ninguém aceitou. A foto oficial saiu sem você.' }] }], [C.fim[2], { mundo: -2, g: { trab: 2, mil: 2 } }]] };
};

// ---------- balanço do ano ----------
function lembra(S) { // o que ficou do ano: feitos primeiro, depois as manchetes
  const no = d => d > S.dia - 362 && d < S.dia - 3, limpo = t => t.replace(/[.]$/, ''), l = S.g.feitos.filter(f => no(f.d)).map(f => limpo(f.t)).filter(t => !/^Orçamento/.test(t)).slice(-2);
  for (const n of S.news) { const t = limpo(n.t); if (l.length > 2) break; if (n.k === 'eu' && n.g && no(n.d) && t.length < 80 && !/:|ministério|Orçamento/.test(t) && !l.includes(t)) l.push(t); }
  const q = l.map(t => `“${t}”`), fim = 'Ao lado de cada número, a mudança em doze meses.'; return q.length ? `Do que as pessoas ainda falam: ${q.length > 1 ? q.slice(0, -1).join(', ') + ' e ' + q.at(-1) : q[0]}. ${fim}` : `Foi um ano sem grandes manchetes. ${fim}`;
}
CENA.bal = S => {
  const h = S.hist, b = h.at(-1), a = [...h].reverse().find(x => x[0] <= S.dia - 355) || h[0], s = (v, u = '') => (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v)) + u, L = (t, v, d, bom) => [t, `${v} (${d === 0 ? 'igual' : s(d)})`, d * bom > 0 ? 'pos' : d * bom < 0 ? 'neg' : ''];
  const ano = M.dataDe(S.dia - 5).getFullYear(); return { cena: 'Balanço do ano', t: `Como foi ${ano}`, x: lembra(S), tab: [L('Economia', G.usd(b[1] * 1e6), arr((b[1] / a[1] - 1) * 100), 1).map((x, i) => i === 1 ? x.replace(')', '%)') : x), L('Aprovação', b[2] + '%', b[2] - a[2], 1), L('Inflação', n1(b[4]) + '%', arr(b[4] - a[4]), -1), L('Desemprego', n1(b[5]) + '%', arr(b[5] - a[5]), -1), L('Dívida do governo', b[6] + '% do PIB', b[6] - a[6], -1)],
    o: [['Priorizar a economia', { bon: .5, g: { emp: 2 } }], ['Priorizar saúde e educação', { i: { sau: 1.5, edu: 1.5 }, g: { baixa: 1, jovens: 1 } }], ['Priorizar a ordem', { i: { seg: 2 }, g: { apos: 2, mil: 1 } }], ['Priorizar o diálogo político', { cap: 9, cong: 5 }]] };
};

// ---------- relógio ----------
EXTRA.dia.push(S => {
  const g = S.g; vigiaAmeaca(S); if (g.el && S.dia % 7 === 0) rival(S);
  if (g.cob?.length && g.cob[0].d <= S.dia) { const x = g.cob.shift(); S.dec.push({ k: 'cob', t: x.t, v: x.v }); }
  if (S.dia % 365 === 0 && S.hist.length > 10) S.dec.push({ k: 'bal' });
  const dt = M.dataDe(S.dia), m = dt.getMonth(), q = dt.getDate(), y = dt.getFullYear(); if (q === 20 && m === 8 && S.dia > 60 && G.realismo(S) > 1) abreCupula(S, ['cop', G20.includes(D.p[S.eu].id) ? 'g20' : 'onu', 'onu'][y % 3]); // uma cúpula por ano
});
EXTRA.mes.push(S => {
  const g = S.g, o = oposicao(S), a = N(S).apr; g.sm ??= Math.abs(S.seed) % 1e6; const quebra = g.prom.filter(p => p.st < 0).length, alvo = 50 + (46 - a) * .9 + quebra * 4 + (g.ind.cor - g.ind0.cor) * .3; o.f = arr(cl(o.f + (alvo - o.f) * .1 + (rnd(S) - .5) * 5, 5, 95)); o.t = temas(S)[0][0];
  for (const r of G.regioes(S)) { r.m = arr(r.m * .95 + (r.gv.l < 0 ? -.35 : r.gv.l > 0 ? .1 : 0)); if (!g.el) r.x = 0; } (g.pesq ??= []).push([S.dia, arr(G.pesquisa(S))]); if (g.pesq.length > 60) g.pesq.shift();
  if (g.vit !== o.v) { o.v = g.vit; if (g.vit) { o.f = Math.min(o.f, 42); if (rnd(S) < .6) { o.n = novoNome(S, [o.n]); noticia(S, `Depois da derrota, ${o.n} assume o comando da oposição.`, 'eu', 1); } for (const r of g.rg) if (rnd(S) < .5) { r.gv = { n: novoNome(S, [r.gv.n]), l: r.m + r.i > 2 ? 1 : r.m + r.i < -2 ? -1 : 0 }; } } }
  if (S.dec.length || S.dia < 100 || G.cedo(S)) return; const x = rnd(S);
  if (x < .13 && !M.falta(S, 'opoev')) { M.espera(S, 'opoev', 150); S.dec.push({ k: 'opo', t: o.t }); } else if (x > .84 && !M.falta(S, 'regev')) { M.espera(S, 'regev', 170); const i = Math.floor(rnd(S) * g.rg.length), l = PROB.map((p, k) => [p, k]).filter(p => p[0].q(g.rg[i])); S.dec.push({ k: 'reg', r: i, p: um(S, l)[1] }); }
});
