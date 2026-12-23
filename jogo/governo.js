// O governo do jogador: economia, povo, Congresso, ministros, leis, obras, eleições e agenda.
// Tudo fica em S.g (só JSON). As fórmulas são simplificações; os números de partida são reais (paises.json, campo r).
import * as M from './motor.js';
import { nomeNovo } from './nomes.js';
import { EV } from './eventos.js';
import { regioesDe, LETRA } from './regioes.js';
const { D, gancho, rnd, noticia, pibDe, popDe, vivo } = M;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), erro = msg => ({ ok: false, msg }), certo = msg => ({ ok: true, msg });
const sig = x => 1 / (1 + Math.exp(-x)), arr = (x, d = 1) => +x.toFixed(d), soma = o => Object.values(o).reduce((a, b) => a + b, 0);
const milhar = x => Math.round(x).toLocaleString('pt-BR');
const N = S => S.n[S.eu], P = S => D.p[S.eu], R = S => D.p[S.eu].r;
export const pib = S => pibDe(S, S.eu);
// Outros módulos penduram aqui: CENA são conversas em vários passos (debate, entrevista, cúpula); EXTRA roda junto com o dia e o mês.
export const CENA = {}, EXTRA = { dia: [], mes: [], antesVoto: null, coletiva: null };

// ---------- quem é você ----------
export const CARGOS = ['Presidente', 'Primeiro-ministro', 'Primeira-ministra', 'Chanceler', 'Rei', 'Rainha', 'Sultão', 'Emir', 'Líder supremo', 'Ministro de Estado', 'Presidente da Confederação', 'Papa'];
export const ORIGEM = {
  sindicato: { n: 'Sindicato', x: 'Trabalhadores confiam mais. Empresários, menos.', gr: { trab: 8, baixa: 4, emp: -7 } },
  empresa: { n: 'Empresa própria', x: 'O mercado gosta e a economia começa melhor.', gr: { emp: 9, media: 3, trab: -4 }, g: .15 },
  militar: { n: 'Forças Armadas', x: 'Quartéis leais e tropas mais fortes.', gr: { mil: 18, apos: 3, jovens: -5 }, q: .05 },
  ensino: { n: 'Sala de aula', x: 'Jovens ao seu lado e reuniões mais produtivas.', gr: { jovens: 8, media: 2 }, edu: 3 },
  saude: { n: 'Hospital', x: 'Aposentados confiam e a saúde rende mais.', gr: { apos: 7, baixa: 3 }, sau: 3 },
  justica: { n: 'Tribunais', x: 'Menos corrupção e Congresso mais respeitoso.', gr: { media: 6 }, cor: -6, voto: 3 },
  midia: { n: 'Rádio e TV', x: 'Discursos funcionam muito melhor.', gr: { jovens: 4, baixa: 4, media: -2 }, fala: 1 },
  diplomata: { n: 'Diplomacia', x: 'As missões ao exterior rendem mais.', gr: { emp: 3, media: 3 }, dip: 4 },
};
export const REGIME = { d: 'Democracia', a: 'Governo forte com eleições', u: 'Partido único', m: 'Monarquia com poder real', j: 'Junta militar', t: 'Governo religioso' };
export const temVoto = S => S.g.reg === 'd' || S.g.reg === 'a';
export const temCongresso = S => 'dau'.includes(S.g.reg);
const gabinetePM = S => /ministr|Chanceler/i.test(P(S).r.cargo);

// ---------- povo ----------
export const GRUPOS = { baixa: 'Baixa renda', trab: 'Trabalhadores', media: 'Classe média', emp: 'Empresários', campo: 'Campo', jovens: 'Jovens', apos: 'Aposentados', mil: 'Militares' };
// quanto cada grupo reage a cada ponto de mudança em relação ao que estava acostumado
const SENTE = {
  baixa: { infl: -14, des: -2.2, sau: .5, edu: .2, seg: .3, ass: 5, cons: -110, cresc: 1, cor: -.12 },
  trab: { infl: -13, des: -3, sau: .4, seg: .3, renda: -70, cons: -60, cresc: 1.2, edu: .15 },
  media: { infl: -11, des: -1.2, seg: .5, edu: .35, sau: .2, renda: -170, cons: -60, cor: -.4, lib: .22, cresc: 1.5 },
  emp: { infl: -8, emp: -130, renda: -40, cresc: 3, inf: .35, cor: -.2, juros: -.5, seg: .15 },
  campo: { infl: -7, inf: .5, imp: 30, seg: .25, cresc: 1.2, juros: -.5, ass: 1.5, sau: .2 },
  jovens: { des: -2.4, edu: .6, amb: .4, lib: .4, cor: -.3, cresc: .8, infl: -6 },
  apos: { infl: -16, sau: .8, ass: 6, seg: .45, renda: -50 },
  mil: { verba: 45, seg: .3, cor: -.1, cresc: .5, infl: -5 },
};
export const CAUSA = { infl: 'Inflação', des: 'Desemprego', sau: 'Saúde', edu: 'Educação', seg: 'Segurança', inf: 'Infraestrutura', amb: 'Meio ambiente', cor: 'Corrupção', lib: 'Liberdade', cresc: 'Crescimento', ass: 'Previdência e assistência', renda: 'Imposto de renda', emp: 'Imposto das empresas', cons: 'Imposto sobre consumo', imp: 'Tarifa de importação', juros: 'Juros', verba: 'Verba militar' };

// ---------- dinheiro ----------
export const TRIB = {
  renda: { n: 'Imposto de renda', max: 45, el: .5, x: 'Pesa mais na classe média.' },
  emp: { n: 'Imposto das empresas', max: 50, el: .8, x: 'Alto demais, espanta investimento.' },
  cons: { n: 'Imposto sobre consumo', max: 40, el: .4, x: 'Sobe os preços e pesa nos mais pobres.' },
  imp: { n: 'Tarifa de importação', max: 60, el: .9, x: 'Protege o campo, encarece produtos e irrita parceiros.' },
};
export const GASTO = {
  sau: { n: 'Saúde', x: 'Hospitais, remédios e vacinas.' }, edu: { n: 'Educação', x: 'Escolas e universidades. O resultado demora.' }, ass: { n: 'Previdência e assistência', x: 'Aposentadorias e ajuda aos mais pobres.' },
  seg: { n: 'Segurança e justiça', x: 'Polícia, prisões e tribunais.' }, inf: { n: 'Infraestrutura', x: 'Estradas, energia e portos. Ajuda a crescer.' }, cie: { n: 'Ciência e meio ambiente', x: 'Pesquisa, clima e fiscalização.' },
};
export const base = S => ({ renda: .45, emp: .22, cons: .55, imp: cl(R(S).impo / 100, .05, .6) });

// ---------- ministros ----------
export const PASTAS = {
  faz: { n: 'Fazenda', x: 'Crescimento e inflação' }, cas: { n: 'Casa Civil', x: 'Votos no Congresso' }, rel: { n: 'Relações Exteriores', x: 'Missões e acordos' }, def: { n: 'Defesa', x: 'Lealdade dos quartéis' },
  sau: { n: 'Saúde', x: 'Qualidade dos hospitais' }, edu: { n: 'Educação', x: 'Qualidade das escolas' }, seg: { n: 'Justiça e Segurança', x: 'Combate ao crime' }, obr: { n: 'Infraestrutura', x: 'Ritmo das obras' },
};
const PERFIS = [
  { b: 'tec', c: [4, 5], l: [35, 60], h: [60, 95], x: ['Carreira técnica, sem partido', 'Vinte anos de serviço público'], k: { faz: 'Passou pelo Banco Central', cas: 'Coordenou três governos regionais', rel: 'Trinta anos em embaixadas', def: 'Pesquisa de estratégia militar', sau: 'Dirigiu grandes hospitais', edu: 'Virou o jogo em escolas públicas', seg: 'Investigou chefes do crime', obr: 'Engenharia de grandes obras' } },
  { b: 'pol', c: [2, 4], l: [30, 65], h: [20, 70], x: ['Indicação de um bloco do Congresso', 'Liderança experiente no Congresso', 'Nome forte de um partido aliado', 'Dois ministérios no currículo', 'Já governou uma região do país'] },
  { b: 'ami', c: [1, 4], l: [80, 98], h: [30, 85], x: ['Companhia de campanha, lealdade total', 'Amizade antiga, pouca experiência', 'Pessoa de confiança do seu partido', 'Coordenou a sua campanha', 'Fundou o partido com você'] },
];
export const comp = (S, k) => (S.g.min[k]?.c ?? 1.5) + (EXTRA.comp?.(S, k) || 0); // competência, mais o humor e a prioridade do momento
function candidatos(S, k) {
  const g = S.g, us = [...Object.values(g.min).filter(Boolean).map(m => m.n), ...Object.values(g.cand).flat().map(m => m.n)], r = () => rnd(S), en = ([a, b]) => a + r() * (b - a);
  g.cand[k] = PERFIS.map(f => { const n = nomeNovo(P(S), r, us); us.push(n); const bl = f.b === 'pol' && g.bl.length ? g.bl.filter(b => !b.eu)[Math.floor(r() * (g.bl.length - 1))]?.id : null; return { n, c: Math.round(en(f.c)), l: Math.round(en(f.l)), h: Math.round(en(f.h)), b: f.b, bl, x: f.k && r() < .75 ? f.k[k] : f.x[Math.floor(r() * f.x.length)], d: S.dia }; }); return g.cand[k];
}
export function nomear(S, k, i) {
  const g = S.g, c = g.cand[k]?.[i]; if (!c) return erro('Nome indisponível.'); const antes = g.min[k]; g.min[k] = { ...c, d: S.dia }; g.cand[k] = [];
  if (c.bl) { const b = g.bl.find(x => x.id === c.bl); if (b) { b.hum = cl(b.hum + 14, -100, 100); } } if (c.b === 'tec') mexe(S, { media: 2 });
  if (S.dia > 0 || antes) noticia(S, `${c.n} assume o ministério: ${PASTAS[k].n}.`, 'eu'); return certo(`${c.n} assume: ${PASTAS[k].n}.`);
}
export function demitir(S, k) {
  const g = S.g, m = g.min[k]; if (!m) return erro('O cargo está vago.'); if (g.cap < 4) return erro('Falta capital político: são precisos 4.'); g.cap -= 4;
  const b = m.bl && g.bl.find(x => x.id === m.bl); if (b) b.hum = cl(b.hum - 18, -100, 100); g.min[k] = null; candidatos(S, k); noticia(S, `${m.n} deixa o ministério: ${PASTAS[k].n}.`, 'eu'); return certo(`${m.n} saiu. Escolha outro nome.`);
}
export function nomearTodos(S) { for (const k in PASTAS) if (!S.g.min[k]) { const c = S.g.cand[k]?.length ? S.g.cand[k] : candidatos(S, k); let m = 0; c.forEach((x, i) => { if (x.c * 12 + x.h * .3 + x.l * .1 > c[m].c * 12 + c[m].h * .3 + c[m].l * .1) m = i; }); nomear(S, k, m); } return certo('Equipe completa.'); }

// ---------- Congresso ----------
export const BLOCOS = { esq: { n: 'Esquerda', p: [-1.4, -.9] }, cesq: { n: 'Centro-esquerda', p: [-.7, -.4] }, cen: { n: 'Centro', p: [0, .1] }, cdir: { n: 'Centro-direita', p: [.7, .4] }, dir: { n: 'Direita', p: [1.3, 1.1] } };
const longe = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * .8);
const posBl = (S, b) => b.eu ? S.g.perfil.pos : BLOCOS[b.id].p;
export const cadeiras = S => P(S).r.cam;
export const nomeBl = (S, b) => b.eu ? S.g.perfil.partido : BLOCOS[b.id].n;
function congresso(S, forca = .5) {
  const g = S.g, T = cadeiras(S), pos = g.perfil.pos; if (!temCongresso(S)) { g.bl = []; return; }
  const meu = g.reg === 'u' ? 1 : g.reg === 'a' ? .6 + rnd(S) * .12 : cl(.17 + (forca - .45) * 1.1 + rnd(S) * .07, .12, .5), pes = Object.fromEntries(Object.keys(BLOCOS).map(k => [k, (k === 'cen' ? 1.25 : 1) * (.55 + rnd(S) * .8) * (longe(BLOCOS[k].p, pos) < .5 ? .55 : 1)])), sp = soma(pes);
  g.bl = [{ id: 'eu', eu: 1, cad: Math.round(T * meu), hum: 75, col: 1 }]; let resto = T - g.bl[0].cad; const ks = Object.keys(BLOCOS);
  if (g.reg !== 'u') ks.forEach((k, i) => { const c = i === ks.length - 1 ? resto : Math.min(resto, Math.round((T - g.bl[0].cad) * pes[k] / sp)); resto -= c; g.bl.push({ id: k, cad: c, hum: Math.round(12 - longe(BLOCOS[k].p, pos) * 17), col: 0 }); }); else g.bl[0].cad = T;
  if (g.reg !== 'd') return; const o = g.bl.filter(b => !b.eu).sort((a, b) => longe(posBl(S, a), pos) - longe(posBl(S, b), pos)); o[0].col = 1; o[0].hum += 12;
  if (gabinetePM(S)) for (const b of o.slice(1)) if (base_(S) <= T / 2) { b.col = 1; b.hum += 12; } // no parlamentarismo só governa quem tem maioria
}
const base_ = S => S.g.bl.reduce((a, b) => a + (b.col ? b.cad : 0), 0);
export const baseAliada = base_;
export function negociarBloco(S, id) { // libera verbas para um bloco
  const g = S.g, b = g.bl.find(x => x.id === id), c = pib(S) * .0006; if (!b) return erro('Bloco inválido.'); if (M.falta(S, 'vb' + id)) return erro(`Espere ${M.falta(S, 'vb' + id)} dias para liberar mais verbas.`); if (N(S).din < c) return erro('Falta dinheiro no tesouro.');
  M.espera(S, 'vb' + id, 45); N(S).din -= c; b.hum = cl(b.hum + 16, -100, 100); g.ind.cor = cl(g.ind.cor + .8, 0, 100); return certo(`${nomeBl(S, b)}: relação melhor depois das verbas.`);
}
export function convidarBloco(S, id) {
  const g = S.g, b = g.bl.find(x => x.id === id); if (!b || b.eu) return erro('Bloco inválido.');
  if (b.col) { b.col = 0; b.hum = cl(b.hum - 35, -100, 100); return certo(`${nomeBl(S, b)} saiu do governo.`); }
  if (g.cap < 10) return erro('Falta capital político: são precisos 10.'); if (b.hum < 5) return erro('A relação com esse bloco precisa melhorar antes.'); if (longe(posBl(S, b), g.perfil.pos) > 1.9) return erro('As ideias são opostas demais para governar juntos.');
  g.cap -= 10; b.col = 1; b.hum = cl(b.hum + 15, -100, 100); mexe(S, { media: -1 }); noticia(S, `${nomeBl(S, b)} entra para a base do governo.`, 'eu'); return certo(`${nomeBl(S, b)} agora faz parte da base.`);
}

// ---------- leis ----------
const RICO = r => r.vida > 79;
// pos: [economia, costumes], de -1,5 (mais Estado / mais progressista) a 1,5 (mais mercado / mais conservador)
// ef: g cresc. % ao ano · infl, des pontos · rec/gas % do PIB · sau edu seg inf amb cor lib pontos do índice
export const LEIS = {
  salmin: { c: 'Trabalho e renda', n: 'Aumento forte do salário mínimo', x: 'Quem ganha menos compra mais, mas contratar fica mais caro.', pos: [-1, -.2], cap: 8, gr: { baixa: 6, trab: 7, emp: -7, campo: -2 }, ef: { infl: .6, des: .4 } },
  renda: { c: 'Trabalho e renda', n: 'Renda mínima para famílias pobres', x: 'Um pagamento mensal para quem vive na pobreza.', pos: [-1.1, -.2], cap: 8, gr: { baixa: 11, trab: 2, campo: 4, emp: -3, media: -3 }, ef: { gas: .9, seg: 2, g: .05 }, ini: (r, p) => ['BRA', 'COL', 'PHL', 'IDN', 'ZAF'].includes(p.id) || (p.cont === 'Europa' && RICO(r)) },
  previd: { c: 'Trabalho e renda', n: 'Reforma da previdência', x: 'Aposentadoria mais tarde. Alivia as contas e revolta muita gente.', pos: [.9, .2], cap: 16, gr: { apos: -12, trab: -7, media: -3, emp: 6 }, ef: { gas: -1.4, g: .15 }, dif: -6 },
  trabal: { c: 'Trabalho e renda', n: 'Flexibilizar as leis trabalhistas', x: 'Mais contratações, menos garantias.', pos: [1.1, .2], cap: 12, gr: { trab: -9, emp: 9, jovens: -2 }, ef: { des: -.9, g: .2 } },
  jornada: { c: 'Trabalho e renda', n: 'Reduzir a jornada de trabalho', x: 'Mais descanso com o mesmo salário. Empresas reclamam do custo.', pos: [-1.1, -.4], cap: 12, gr: { trab: 9, jovens: 5, emp: -9 }, ef: { g: -.2, des: -.2, sau: 2 } },
  tribut: { c: 'Economia', n: 'Simplificar os impostos', x: 'Menos burocracia para pagar. Arrecada um pouco menos no começo.', pos: [.4, 0], cap: 14, gr: { emp: 6, media: 3 }, ef: { g: .35, rec: -.2 } },
  fortuna: { c: 'Economia', n: 'Imposto sobre grandes fortunas', x: 'Os mais ricos pagam mais. Parte do dinheiro foge do país.', pos: [-1.2, -.3], cap: 12, gr: { baixa: 5, trab: 4, emp: -10 }, ef: { rec: .5, g: -.15 } },
  privat: { c: 'Economia', n: 'Privatizar estatais', x: 'Entra 2,5% do PIB no tesouro de uma vez. Não dá para desfazer.', pos: [1.3, .1], cap: 14, gr: { emp: 8, trab: -7, baixa: -3 }, ef: { g: .2, inf: 3, rec: -.2 }, uma: 1, faz: S => { N(S).din += pib(S) * .025; } },
  teto: { c: 'Economia', n: 'Teto de gastos', x: 'O orçamento não pode passar do nível de hoje. Acalma os credores.', pos: [.9, .1], cap: 10, gr: { emp: 7, media: 2, baixa: -4 }, ef: { infl: -.3 }, faz: S => { S.g.teto = arr(soma(S.g.gas), 2); } },
  bc: { c: 'Economia', n: 'Autonomia do Banco Central', x: 'Os técnicos definem os juros. Ajuda a segurar os preços.', pos: [.7, 0], cap: 10, gr: { emp: 4 }, ef: {}, ini: (r, p) => r.euro || (r.reg === 'd' && (RICO(r) || ['BRA', 'MEX', 'COL', 'PER', 'CHL', 'ZAF', 'PHL', 'IDN', 'IND', 'GEO', 'ALB', 'SRB', 'ROU', 'HUN', 'POL'].includes(p.id))), q: S => !R(S).euro },
  precos: { c: 'Economia', n: 'Congelar preços', x: 'Segura a inflação na marra. Com o tempo, faltam produtos.', pos: [-1.3, .2], cap: 8, gr: { baixa: 7, emp: -9, campo: -7 }, ef: { infl: -3, g: -.6 }, q: S => S.g.leis.precos || S.g.ind.infl > 6 },
  estab: { c: 'Economia', n: 'Plano de estabilização', x: 'Choque contra a inflação alta. Dói no começo e derruba os preços depois.', pos: [.6, 0], cap: 18, gr: { trab: -5, baixa: -4, emp: 5 }, ef: {}, uma: 1, q: S => S.g.leis.estab || S.g.ind.infl > 15, faz: S => { S.g.anc *= .35; N(S).bon -= 2; S.g.ind.des += 1.5; } },
  adm: { c: 'Economia', n: 'Enxugar a máquina pública', x: 'Menos cargos e menos privilégios. Servidores protestam.', pos: [1, .2], cap: 12, gr: { trab: -5, media: 2, emp: 5 }, ef: { gas: -.7 } },
  saudeu: { c: 'Serviços', n: 'Saúde pública gratuita para todos', x: 'Atendimento sem cobrança em todo o país.', pos: [-1, -.3], cap: 14, gr: { baixa: 9, apos: 7, trab: 5, emp: -3 }, ef: { gas: 1.2, sau: 8 }, ini: (r, p) => r.sau >= 4 && p.id !== 'USA' },
  univ: { c: 'Serviços', n: 'Universidade pública gratuita', x: 'Estudar sem mensalidade. O retorno demora anos.', pos: [-.9, -.4], cap: 12, gr: { jovens: 9, media: 4 }, ef: { gas: .5, edu: 5, g: .1 }, ini: (r, p) => 'DEU NOR SWE FIN DNK ARG BRA URY GRC CUB CZE SVK POL SVN ISL ECU'.includes(p.id) },
  ciencia: { c: 'Serviços', n: 'Incentivo à pesquisa e tecnologia', x: 'Bolsas e desconto para quem inova.', pos: [-.1, -.3], cap: 6, gr: { jovens: 4, emp: 3 }, ef: { gas: .3, g: .2, edu: 2 } },
  digital: { c: 'Serviços', n: 'Governo digital', x: 'Serviços pelo celular, menos papel e menos propina.', pos: [.1, -.1], cap: 6, gr: { media: 4, jovens: 4, apos: -2 }, ef: { cor: -4, gas: -.15, g: .05 } },
  penas: { c: 'Segurança', n: 'Penas mais duras para crimes', x: 'Mais tempo de prisão. Os presídios enchem.', pos: [.2, 1], cap: 8, gr: { apos: 4, media: 3, jovens: -3, baixa: -1 }, ef: { seg: 4, lib: -2, gas: .1 } },
  vigia: { c: 'Segurança', n: 'Vigilância nas ruas e na internet', x: 'Câmeras e monitoramento. Mais segurança, menos privacidade.', pos: [0, 1.1], cap: 8, gr: { jovens: -5, apos: 3, mil: 4 }, ef: { seg: 7, lib: -7, gas: .1 }, ini: r => r.reg === 'u' },
  militar: { c: 'Segurança', n: 'Serviço militar obrigatório', x: 'Os quartéis recebem 50% mais recrutas de cada vez.', pos: [0, .9], cap: 9, gr: { jovens: -7, mil: 6 }, ef: {}, ini: r => !!r.rs },
  imigra: { c: 'Segurança', n: 'Facilitar a imigração', x: 'Mais gente para trabalhar e mais disputa por vagas.', pos: [.1, -1.1], cap: 9, gr: { emp: 5, jovens: 4, trab: -5, baixa: -3, apos: -3 }, ef: { g: .3, des: .2 } },
  anticor: { c: 'Democracia', n: 'Lei anticorrupção', x: 'Investigações livres e contas abertas. Muitos deputados não gostam.', pos: [0, 0], cap: 12, gr: { media: 6, jovens: 4 }, ef: { cor: -14 }, dif: -20 },
  imprensa: { c: 'Democracia', n: 'Controlar a imprensa', x: 'Escândalos fazem menos barulho. O mundo e os jovens reagem mal.', pos: [0, 1.4], cap: 12, gr: { jovens: -8, media: -7, mil: 3 }, ef: { lib: -18 }, dif: -14, ini: r => r.reg !== 'd' && r.voz < -.9, faz: S => { for (let k = 0; k < D.N; k++) if (D.p[k].r.reg === 'd') M.mudaRel(S, S.eu, k, -5); } },
  reeleicao: { c: 'Democracia', n: 'Acabar com o limite de mandatos', x: 'Você pode disputar quantas eleições quiser.', pos: [0, 1.2], cap: 20, gr: { media: -7, jovens: -7 }, ef: { lib: -8 }, dif: -18, ini: r => /ministr|Chanceler/i.test(r.cargo) || r.reg === 'a', q: S => temVoto(S) },
  carbono: { c: 'Meio ambiente', n: 'Imposto sobre poluição', x: 'Quem polui paga. Energia e frete ficam mais caros.', pos: [-.5, -.8], cap: 9, gr: { jovens: 6, emp: -5, campo: -5 }, ef: { rec: .5, amb: 8, infl: .2, g: -.1 }, ini: (r, p) => p.blocos.includes('União Europeia') },
  floresta: { c: 'Meio ambiente', n: 'Proteção rígida da natureza', x: 'Multas pesadas e áreas intocáveis.', pos: [-.5, -.9], cap: 9, gr: { jovens: 6, campo: -9 }, ef: { amb: 9, g: -.12 } },
  nuclear: { c: 'Meio ambiente', n: 'Usinas nucleares', x: 'Energia firme e sem fumaça, com risco e obra cara.', pos: [.2, .2], cap: 9, gr: { emp: 3, jovens: -2 }, ef: { inf: 3, infl: -.2, gas: .15 }, ini: r => !!r.nu },
};
const forcaLei = (S, id) => S.g.leis[id] || 0, reconta = (S, k) => { let v = 0; for (const id in S.g.leis) v += ((LEIS[id].ef[k] || 0) * S.g.leis[id]); return v - (S.g.l0?.[k] || 0); };
export const efeitoLeis = (S, k) => reconta(S, k);
export function previsaoVoto(S, tr) { // quantos votos a favor, bloco a bloco
  const g = S.g; let pos, dif = 0;
  if (tr.id === '_tax') { const d = cargaCom(S, tr.tax) - carga(S); pos = [cl(-d * 45, -1.5, 1.5), 0]; dif = d > 0 ? -4 - d * 420 : 6; }
  else if (tr.id === '_guerra') { const r = M.rel(S, S.eu, tr.j); pos = [.2, 1]; dif = -24 + (S.meta === 'regiao' || S.meta === 'mundo' ? 5 : 0) + (M.aj(S, 'povo') < .9 ? 6 : M.aj(S, 'povo') > 1.2 ? -8 : 0) - r * .42 + (S.n[tr.j].infa > 40 ? 12 : 0) - N(S).wx * .6 + (g.onu?.[tr.j] > S.dia ? 18 : 0); }
  else { const l = LEIS[tr.id]; pos = tr.rev ? l.pos.map(x => -x) : l.pos; dif = (tr.rev ? -(l.dif || 0) * .4 : l.dif || 0) + 4; }
  const mot = [], add = (t, v) => { if (v > .4) { mot.push([t, v]); dif -= v; } };
  if (tr.id !== '_guerra') { const nl = (g.lr || []).filter(d => S.dia - d < 365).length; add('O Congresso já votou muita coisa este ano', nl * 3); }
  if (g.op) add('A oposição está forte', (g.op.f - 45) * .22);
  if (LEIS[tr.id]) { const c = Object.entries(LEIS[tr.id].gr).map(([k, v]) => [k, tr.rev ? -v : v]).filter(x => x[1] <= -5).sort((a, b) => a[1] - b[1]); if (c.length) add(`Pressão contra: ${c.map(x => GRUPOS[x[0]].toLowerCase()).join(', ')}`, -c.reduce((a, x) => a + x[1], 0) * .4); }
  const o = ORIGEM[g.perfil.origem], ex = (tr.x || 0) + dif + (N(S).apr - 45) * .4 + (comp(S, 'cas') - 3) * 4 + (o?.voto || 0);
  const l = g.bl.map(b => { const p = b.eu ? cl(sig((26 + dif * .5 + (tr.x || 0) * .5 + (1.2 - longe(pos, posBl(S, b))) * 12) / 11), .35, .99) : sig(((1.15 - longe(pos, posBl(S, b))) * 20 + b.hum * .4 + (b.col ? 19 : -18) + ex) / 13); return { b, v: Math.round(b.cad * p), p }; });
  const tot = l.reduce((a, x) => a + x.v, 0), prec = Math.floor(cadeiras(S) / 2) + 1; return { l, tot, prec, mot, ok: tot >= prec, chance: cl(sig((tot - prec) / (cadeiras(S) * .035)), .01, .99) };
}
export const custoLei = (S, id, rev) => Math.round(LEIS[id].cap * (rev ? .6 : 1));
export function propor(S, id, rev) {
  const g = S.g, l = LEIS[id]; if (l.uma && rev) return erro('Não dá para desfazer essa medida.'); if (g.tram.length >= 2) return erro('O Congresso já analisa dois projetos seus. Espere uma votação.'); if (g.tram.some(t => t.id === id)) return erro('Esse projeto já está em análise.');
  if (M.falta(S, 'lei' + id)) return erro(`O Congresso só aceita esse tema de novo em ${M.falta(S, 'lei' + id)} dias.`); const c = custoLei(S, id, rev); if (g.cap < c) return erro(`Falta capital político: são precisos ${c}.`); g.cap -= c;
  if (!temCongresso(S)) { vigora(S, id, rev, 1); return certo(rev ? 'Medida revogada por ordem sua.' : 'Medida em vigor por ordem sua.'); }
  g.tram.push({ id, rev: rev ? 1 : 0, d: S.dia + 30, d0: S.dia, x: 0, f: 1, us: [] }); return certo('Projeto enviado. A votação é em 30 dias.');
}
export function decretar(S, id, rev) {
  const g = S.g, l = LEIS[id], c = Math.round(custoLei(S, id, rev) * 1.6); if (l.uma && rev) return erro('Não dá para desfazer essa medida.'); if (!temCongresso(S)) return propor(S, id, rev); if (g.cap < c) return erro(`Falta capital político: são precisos ${c}.`);
  g.cap -= c; vigora(S, id, rev, 1); if (g.reg === 'd') { g.ind.lib = cl(g.ind.lib - 2, 0, 100); for (const b of g.bl) b.hum = cl(b.hum - (b.eu ? 4 : 11), -100, 100); if (!l.uma && rnd(S) < .45) g.fila.push({ d: S.dia + 40 + Math.floor(rnd(S) * 50), id: 'decreto_derrubado', a: { lei: id, rev: rev ? 1 : 0 } }); } return certo('Decreto assinado. Já está valendo.');
}
function vigora(S, id, rev, f) {
  const g = S.g, l = LEIS[id]; if (rev) delete g.leis[id]; else { g.leis[id] = f; l.faz?.(S); } M.espera(S, 'lei' + id, 240); g.feitos.push({ d: S.dia, t: `${rev ? 'Fim de: ' : ''}${l.n}` });
  noticia(S, `${rev ? 'Deixa de valer' : 'Entra em vigor'}: ${l.n.toLowerCase()}.`, 'eu', 1); if (id === 'teto' && rev) delete g.teto;
}
export const APOIO = {
  verbas: { n: 'Liberar verbas', x: 'Custa 0,08% do PIB e aumenta a corrupção', f: S => { const c = pib(S) * .0008; if (N(S).din < c) return 'Falta dinheiro no tesouro.'; N(S).din -= c; S.g.ind.cor = cl(S.g.ind.cor + 1.5, 0, 100); return 15; } },
  tv: { n: 'Defender na TV', x: 'Usa 4 de capital político. Funciona melhor com aprovação alta', f: S => { if (S.g.cap < 4) return 'Falta capital político.'; S.g.cap -= 4; return Math.round(cl((N(S).apr - 38) * .7 + (ORIGEM[S.g.perfil.origem]?.fala ? 7 : 0), -5, 20)); } },
  texto: { n: 'Aceitar mudanças no texto', x: 'Passa mais fácil, com 60% do efeito', f: (S, t) => { t.f = .6; return 16; }, so: t => t.id[0] !== '_' },
};
export function apoiar(S, i, k) { const t = S.g.tram[i], a = APOIO[k]; if (!t || t.us.includes(k)) return erro('Você já usou isso.'); const r = a.f(S, t); if (typeof r === 'string') return erro(r); t.us.push(k); t.x += r; return certo(r > 0 ? 'Mais votos a favor.' : 'O discurso caiu mal e tirou votos.'); }
export function retirar(S, i) { S.g.tram.splice(i, 1); return certo('Projeto retirado.'); }
export const minu = t => t.charAt(0).toLowerCase() + t.slice(1); // só a primeira letra: nomes próprios continuam com maiúscula
function votar(S, t) {
  const g = S.g, pv = previsaoVoto(S, t), T = cadeiras(S), v = cl(Math.round(pv.tot + (rnd(S) - .5) * T * .07), 0, T), ok = v >= pv.prec, nm = t.id === '_tax' ? 'Mudança nos impostos' : t.id === '_guerra' ? `Autorização de guerra contra ${M.o(t.j)}` : (t.rev ? 'Fim de: ' : '') + LEIS[t.id].n;
  g.ult = { nm, v, T, ok, prec: pv.prec, d: S.dia, l: pv.l.map(x => [x.b.id, x.v]) };
  if (ok) { if (t.id === '_tax') { aplicaTax(S, t.tax); noticia(S, `Congresso aprova a mudança nos impostos: ${v} votos de ${T}.`, 'eu', 1); } else if (t.id === '_guerra') { g.aut[t.j] = S.dia + 150; noticia(S, `Congresso autoriza a guerra contra ${M.o(t.j)}: ${v} votos de ${T}.`, 'eu', 1); } else { noticia(S, `Aprovado por ${v} votos de ${T}: ${minu(nm)}.`, 'eu', 1); vigora(S, t.id, t.rev, t.f); (g.lr ??= []).push(S.dia); } g.cap = cl(g.cap + 3, 0, 100); }
  else { noticia(S, `Congresso rejeita: ${minu(nm)}. Foram ${v} votos, e eram precisos ${pv.prec}.`, 'eu', 1); g.cap = cl(g.cap - 3, 0, 100); if (t.id[0] !== '_') M.espera(S, 'lei' + t.id, 120); }
  if (S.n[S.eu].ts.length) S.dec.push({ k: 'voto' });
}

// ---------- impostos e orçamento ----------
export const carga = S => { const b = base(S); return soma(Object.fromEntries(Object.keys(TRIB).map(k => [k, b[k] * S.g.tax[k]]))) + S.g.outros; };
const cargaCom = (S, tax) => { const b = base(S); return soma(Object.fromEntries(Object.keys(TRIB).map(k => [k, b[k] * tax[k]]))) + S.g.outros; };
export function arrecada(S, tax = S.g.tax) { // por ano, por imposto
  const b = base(S), Pe = pibTributavel(S), o = {}; for (const k in TRIB) o[k] = Pe * b[k] * tax[k] * cl(1 - TRIB[k].el * (tax[k] - S.g.tax0[k]) * 1.6, .35, 1.25); return o;
}
const pibTributavel = S => { let s = 0; for (const t of N(S).ts) { const T = S.t[t]; s += T.pib * (t === S.eu ? 1 : (1 - T.agit / 125) * M.POLITICA[T.pol || 'mil'].imp); } return s; };
export function proporImpostos(S, tax) {
  const g = S.g; if (Object.keys(TRIB).every(k => Math.abs(tax[k] - g.tax[k]) < .0005)) return erro('Mude algum imposto antes.'); if (!temCongresso(S)) { aplicaTax(S, tax); return certo('Novos impostos em vigor.'); }
  if (g.tram.some(t => t.id === '_tax')) return erro('Já existe uma mudança de impostos em votação.'); if (g.tram.length >= 2) return erro('O Congresso já analisa dois projetos seus.'); if (g.cap < 5) return erro('Falta capital político: são precisos 5.'); g.cap -= 5;
  g.tram.push({ id: '_tax', tax: { ...tax }, d: S.dia + 15, d0: S.dia, x: 0, f: 1, us: [] }); return certo('Proposta enviada. A votação é em 15 dias.');
}
function aplicaTax(S, tax) {
  const g = S.g; g.ind.infl += cl((tax.cons - g.tax.cons) * 30 + (tax.imp - g.tax.imp) * base(S).imp * 40, -3, 6); if (tax.imp - g.tax.imp > .03) for (let k = 0; k < D.N; k++) if (vivo(S, k) && k !== S.eu) M.mudaRel(S, S.eu, k, -Math.round((tax.imp - g.tax.imp) * 60));
  g.tax = { ...tax }; sincroniza(S);
}
export function mudaGasto(S, k, v) {
  const g = S.g, d = v - g.gas[k]; if (g.teto && d > 0 && soma(g.gas) + d > g.teto + .005) { v = Math.max(g.gas[k], g.gas[k] + g.teto - soma(g.gas)); g.gas[k] = arr(v, 2); sincroniza(S); return erro('O teto de gastos não deixa aumentar mais. Corte em outra área ou revogue o teto.'); } g.gas[k] = arr(v, 2); sincroniza(S); return certo('');
}
function sincroniza(S) { const g = S.g, n = N(S); n.imp = n.i0 + carga(S) - g.carga0; n.soc = n.s0 + (g.gas.ass + g.gas.sau - g.gas0.ass - g.gas0.sau) / 100; n.inf = .03 + (g.gas.inf - g.gas0.inf) / 100; }
gancho.orcamento = S => {
  const g = S.g, n = N(S), Pt = pib(S), i = arrecada(S), a = {}; for (const k in i) a[k] = i[k] / 12; let com = 0; for (let j = 0; j < D.N; j++) if (M.comercio(S, S.eu, j) && vivo(S, j)) com += Math.min(Pt, pibDe(S, j)) * .0025;
  const petro = R(S).petro ? Pt * cl(R(S).petro / 100 * .45, 0, .3) * (g.mun.oleo / 75 - 1) : 0, o = { pib: Pt, trib: a, impostos: soma(a), outros: (pibTributavel(S) * g.outros + petro) / 12, comercio: Math.min(com, Pt * .02) / 12, leis: Pt * efeitoLeis(S, 'rec') / 1200, gas: {}, exercito: M.custoMil(S, S.eu) / 12 + (EXTRA.armas?.(S) || 0), maquina: Pt * g.maq / 1200, programas: Pt * (efeitoLeis(S, 'gas') + g.gasX) / 1200, incentivos: Pt * (EXTRA.gasto?.(S) || 0) / 1200, obras: g.obras.reduce((s, x) => s + OBRAS[x.id].c / OBRAS[x.id].m, 0) * Pt / 100, juros: g.div * jurosDivida(S) / 1200 * folgaEco(S, .7, 1.25), ocup: 0 };
  for (const k in g.gas) o.gas[k] = Pt * g.gas[k] / 1200; for (const t of n.ts) if (S.t[t].pol === 'int') o.ocup += S.t[t].pib * .02 / 12;
  o.social = soma(o.gas); o.infra = o.obras; o.receita = o.impostos + o.outros + o.comercio + o.leis; o.gasto = o.social + o.exercito + o.maquina + o.programas + o.incentivos + o.obras + o.juros + o.ocup; o.saldo = o.receita - o.gasto; return o;
};

// ---------- dívida e juros ----------
export const dividaPct = S => S.g.div / (pib(S) || (S.hist.at(-1)?.[1] || 1) * 1e6) * 100; // sem território, vale o último PIB conhecido
const ricof = S => cl(Math.log10(Math.max(pib(S) / Math.max(1, popDe(S, S.eu)), 800) / 800) / 2);
export function nota(S) { // nota de crédito, 0 a 100
  const g = S.g, d = dividaPct(S), ric = ricof(S), tol = Math.max(50 + 70 * ric, g.div0 * 1.12), def = cl(-(g.saldoA ?? 0), 0, 30), id = P(S).id;
  return cl(100 - Math.max(0, 62 - 60 * ric) * .55 - d / tol * 45 - cl(g.ind.infl - g.meta, 0, 20) * 1.2 - cl((def - 4) * 3, 0, 20) - (100 - P(S).es) * .2 + ric * ric * 24 + (id === 'USA' ? 10 : 0) + (g.leis.teto ? 7 : 0) + (g.leis.bc ? 2 : 0) + (comp(S, 'faz') - 3) * 2 - (g.calote > S.dia ? 45 : 0), 0, 100);
}
export const letra = v => v > 84 ? 'AAA' : v > 74 ? 'AA' : v > 63 ? 'A' : v > 53 ? 'BBB' : v > 42 ? 'BB' : v > 30 ? 'B' : v > 17 ? 'CCC' : 'D';
export const jurosDivida = S => cl((S.g.ind.juros - S.g.ind.infl) * .3, .3, 6) + Math.max(0, 74 - nota(S)) * .06;
export function emitir(S, x) { const g = S.g; if (nota(S) < 17) return erro('Ninguém quer comprar a sua dívida agora.'); const v = pib(S) * x / 100; N(S).din += v; g.div += v; return certo(`Títulos vendidos: ${usd(v)} no tesouro, e a dívida cresce o mesmo valor.`); }
export function pagar(S, x) { const g = S.g, v = Math.min(g.div, pib(S) * x / 100, N(S).din); if (v <= 0) return erro('Não há dinheiro sobrando no tesouro.'); N(S).din -= v; g.div -= v; return certo(`Dívida reduzida em ${usd(v)}.`); }
export const usd = v => { const a = Math.abs(v) * M.cambio.t, [d, u] = a >= 1e15 ? [1e15, ' quatri'] : a >= 1e12 ? [1e12, ' tri'] : a >= 1e9 ? [1e9, ' bi'] : a >= 1e6 ? [1e6, ' mi'] : [1e3, ' mil'], q = a / d; return (v < 0 ? '−' : '') + M.cambio.s + ' ' + M.num(q, q >= 100 ? 0 : 1) + u; };
export const mandaNosJuros = S => R(S).euro ? 'O Banco Central Europeu define os juros do euro.' : S.g.leis.bc ? 'O Banco Central é autônomo e define os juros sozinho.' : '';

export function mudaJuros(S, v) { if (mandaNosJuros(S)) return erro(mandaNosJuros(S)); S.g.jurAuto = 0; S.g.ind.juros = arr(cl(v, 0, 200), 2); return certo(''); }
export function jurosAuto(S) { S.g.jurAuto = 1; return certo('A Fazenda volta a cuidar dos juros.'); }

// ---------- crescimento, inflação e desemprego ----------
export function motivosCrescimento(S) { // [[motivo, pontos]]
  const g = S.g, i = g.ind, i0 = g.ind0, t = g.tax, t0 = g.tax0, n = N(S), l = []; const add = (m, v) => { if (Math.abs(v) >= .005) l.push([m, v]); };
  add('Ritmo natural do país', g.pot); add('Juros', -(i.juros - i.infl - g.rn) * .2); add('Impostos', -(t.emp - t0.emp) * 14 - (t.renda - t0.renda) * 9 - (t.cons - t0.cons) * 8 - (t.imp - t0.imp) * 4); add('Gasto público', cl((soma(g.gas) + efeitoLeis(S, 'gas') - g.refGas) * .25, -2, 2)); add('Infraestrutura', (i.inf - i0.inf) * .035 + (g.gas.inf - g.gas0.inf) * .2); add('Educação', (i.edu - i0.edu) * .03); add('Segurança e corrupção', (i.seg - i0.seg) * .015 - (i.cor - i0.cor) * .02);
  add('Inflação alta', -cl((i.infl - Math.max(12, i0.infl)) * .04, 0, 4)); add('Peso da dívida', -cl((dividaPct(S) - Math.max(90, g.div0 * 1.1)) * .02, 0, 2.5)); for (const [m, v] of EXTRA.cresce?.(S) || []) add(m, v); add('Economia mundial', (g.mun.cre - 3) * .4 + R(S).petro / 100 * (g.mun.oleo / 75 - 1) * 10);
  add('Leis', efeitoLeis(S, 'g')); add('Equipe econômica', (comp(S, 'faz') - 3) * .12 + (ORIGEM[g.perfil.origem]?.g || 0)); add('Obras e descobertas', g.per.g || 0); add('Guerra no seu território', S.bat[S.eu] ? -10 : 0); add('Governo sem apoio', n.apr < 25 ? -1 : 0); add('Acontecimentos recentes', n.bon); return l;
}
const folgaEco = (S, a, b) => M.aj(S, 'eco') < .9 ? a : M.aj(S, 'eco') > 1.2 ? b : 1; // economia folgada ou apertada
gancho.crescimento = S => { const x = motivosCrescimento(S).reduce((a, x) => a + x[1], 0) - S.g.pot; const t = 3 - 1.5 * ricof(S); return cl(S.g.pot + folgaEco(S, 1.35, .65) - 1 + (x > 0 ? t * Math.tanh(x / 3.6) : x), -16, 11); }; // país rico cresce menos, mesmo bem governado
function indices(S) { // para onde vai cada índice
  const g = S.g, q = g.gas, q0 = g.gas0, i0 = g.ind0, o = ORIGEM[g.perfil.origem] || {}, k = (a, b) => (comp(S, a) - 3) * b, L = x => efeitoLeis(S, x) + (g.per[x] || 0), hon = Object.values(g.min).filter(Boolean), mh = hon.length ? hon.reduce((s, m) => s + m.h, 0) / hon.length : 45;
  return { sau: i0.sau + (q.sau - q0.sau) * 7 + k('sau', 3) + L('sau') + (o.sau || 0), edu: i0.edu + (q.edu - q0.edu) * 6 + k('edu', 3) + L('edu') + (o.edu || 0), seg: i0.seg + (q.seg - q0.seg) * 10 + k('seg', 3) + L('seg') - (g.ind.des - g.ind0.des) * .8, inf: i0.inf + (q.inf - q0.inf) * 6 + k('obr', 2) + L('inf'), amb: i0.amb + (q.cie - q0.cie) * 9 + L('amb'), cor: i0.cor + (60 - mh) * .3 + L('cor') + (o.cor || 0) - (q.seg - q0.seg) * 2, lib: i0.lib + L('lib') };
}
function fala(S) { // o que cada grupo sente agora, em relação ao costume
  const g = S.g, i = g.ind, f = g.ref; return { infl: Math.log((Math.max(-2, i.infl) + 10) / (f.infl + 10)), des: i.des - f.des, sau: i.sau - f.sau, edu: i.edu - f.edu, seg: i.seg - f.seg, inf: i.inf - f.inf, amb: i.amb - f.amb, cor: i.cor - f.cor, lib: i.lib - f.lib, cresc: cl(N(S).cr - f.cresc, -8, 5), ass: g.gas.ass - f.ass, renda: g.tax.renda - f.renda, emp: g.tax.emp - f.emp, cons: g.tax.cons - f.cons, imp: g.tax.imp - f.imp, juros: i.juros - f.juros, verba: N(S).mil - 1 };
}
export function alvoGrupo(S, k) { // {v, l:[[causa, pontos]]}
  const g = S.g, d = fala(S), n = N(S), l = []; let v = g.b0; const add = (m, x) => { if (Math.abs(x) >= .05) { v += x; l.push([m, x]); } }; for (const c in SENTE[k]) add(CAUSA[c], cl(SENTE[k][c] * d[c], -28, 22));
  let lei = 0; for (const id in LEIS) { const a = (g.leis[id] || 0) - (g.li[id] || 0); if (a) lei += (LEIS[id].gr[k] || 0) * a; } add('Leis que você mudou', lei); add('Sua história de vida', ORIGEM[g.perfil.origem]?.gr[k] || 0); add('Suas ideias', afin(g.perfil.pos, k)); add('Cansaço de guerra', -n.wx * (k === 'mil' ? .2 : .5)); add('Orgulho nacional', n.mor * (k === 'mil' ? 1.3 : 1)); add('Obras entregues', g.per['gr' + k] || 0); if (g.rg) add('Clima nas regiões', g.rg.reduce((a, r) => a + r.p * r.m, 0) * .25); if (EXTRA.grupo) add(...EXTRA.grupo(S, k)); { const q = nota(S); if (q < 34) add('País sem crédito', -(34 - q) * (k === 'emp' ? .42 : k === 'media' ? .32 : .2)); } if (M.aj(S, 'povo') < .9) add('Paciência do povo', 7); add('Decisões recentes', g.gr[k].m); add('Desgaste no poder', -cl((S.dia - g.man.ini) / 365 * 3.6 - 3 + (g.man.n - 1) * 3, -3, 14) * duro(S)); if (k === 'mil') add('Ministério da Defesa', (comp(S, 'def') - 3) * 3); l.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); return { v: v > 50 ? 50 + 44 * Math.tanh((v - 50) / 48) : cl(v, 0, 100), l };
}
const POSGR = { baixa: [-1, .2], trab: [-.8, 0], media: [.3, .1], emp: [1.3, .2], campo: [.6, .9], jovens: [-.4, -1], apos: [-.1, .8], mil: [.4, 1.1] };
// o que mais pesa contra o governo no país inteiro, do pior para o menos pior
export function pesaContra(S) { const t = {}; for (const k in GRUPOS) for (const [m, v] of alvoGrupo(S, k).l) t[m] = (t[m] || 0) + v * S.g.gr[k].w; return Object.entries(t).filter(x => x[1] < -.8).sort((a, b) => a[1] - b[1]).slice(0, 3); }
const afin = (p, k) => arr(5 - longe(p, POSGR[k]) * 5);
gancho.alvo = S => { let v = 0; for (const k in GRUPOS) v += S.g.gr[k].w * alvoGrupo(S, k).v; return cl(v, 0, 100); };
const media = S => { let v = 0; for (const k in GRUPOS) v += S.g.gr[k].w * S.g.gr[k].h; return cl(v, 0, 100); };
const duro = S => M.aj(S, 'povo') < .9 ? .6 : M.aj(S, 'povo') > 1.2 ? 1.35 : 1; // dificuldade escolhida no começo
export function mexe(S, o) { for (const k in o) { const x = S.g.gr[k]; if (x) { const f = (x.m * o[k] > 0 ? Math.max(.15, 1 - Math.abs(x.m) / 14) : 1) * (o[k] > 0 ? .85 / duro(S) : 1); x.m = cl(x.m + o[k] * .8 * f, -30, 30); x.h = cl(x.h + o[k] * .5 * f, 0, 100); } } N(S).apr = media(S); }
const todos = v => Object.fromEntries(Object.keys(GRUPOS).map(k => [k, v]));

// ---------- obras ----------
export const OBRAS = { // c custo total em % do PIB · m meses · per efeito permanente
  escolas: { n: 'Escolas em tempo integral', c: 1.2, m: 24, x: 'Educação melhora muito e a economia ganha depois.', per: { edu: 8, g: .1, grjovens: 3, grbaixa: 3 } }, hosp: { n: 'Rede nacional de hospitais', c: 1.2, m: 20, x: 'Menos filas e mais confiança na saúde.', per: { sau: 8, grbaixa: 4, grapos: 5 } },
  casas: { n: 'Moradia popular em massa', c: 1.3, m: 18, x: 'Casas para quem precisa e muito emprego na obra.', per: { grbaixa: 8, grtrab: 3 } }, agua: { n: 'Água e esgoto para todos', c: 1, m: 24, x: 'Saúde, rios limpos e cidades melhores.', per: { sau: 4, inf: 4, amb: 4, grbaixa: 4 } },
  trem: { n: 'Trem de alta velocidade', c: 1.6, m: 30, x: 'Liga as maiores cidades e acelera negócios.', per: { inf: 7, g: .14, grmedia: 4, gremp: 2 } }, porto: { n: 'Portos e aeroportos novos', c: .9, m: 18, x: 'Exportar fica mais rápido e barato.', per: { inf: 5, g: .13, gremp: 4, grcampo: 4 } },
  solar: { n: 'Parques solares e eólicos', c: 1, m: 20, x: 'Energia limpa e conta de luz menor.', per: { amb: 8, inf: 3, grjovens: 4 } }, chips: { n: 'Fábrica nacional de chips', c: 1.2, m: 26, x: 'Tecnologia própria e empregos bem pagos.', per: { g: .22, gremp: 3 } },
  satel: { n: 'Satélites próprios', c: .5, m: 16, x: 'Vigia fronteiras e melhora o equipamento das tropas.', per: { seg: 3, grmil: 4 }, fim: S => { N(S).q = Math.min(3, +(N(S).q + .08).toFixed(2)); } }, espaco: { n: 'Programa espacial', c: 1, m: 34, x: 'Orgulho nacional e respeito do mundo.', per: { g: .08, edu: 2, grjovens: 6, grmedia: 3 }, fim: S => { for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, 4); N(S).mor += 6; } },
  front: { n: 'Fortificar as fronteiras', c: .5, m: 12, x: 'A defesa do seu país sobe dois níveis.', per: { seg: 3, grmil: 4 }, fim: S => { const T = S.t[S.eu]; T.fort = Math.min(5, T.fort + 2); } }, bomba: { n: 'Programa nuclear militar', c: 2, m: 40, x: 'Ninguém ousa invadir. O mundo reage com medo e sanções.', per: { grmil: 8, grjovens: -5 }, q: S => !D.p[S.eu].ogivas && !S.g.bomba, ini: S => { for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, -10); N(S).infa += 12; noticia(S, 'O mundo descobre seu programa nuclear militar.', 'eu', 1); }, fim: S => { S.g.bomba = 1; } },
};
export function iniciarObra(S, id) { const g = S.g, o = OBRAS[id]; if (g.obras.length >= 3) return erro('Já existem três obras em andamento.'); if (g.obras.some(x => x.id === id) || g.prontas.includes(id)) return erro('Essa obra já foi feita ou está em andamento.'); if (g.cap < 5) return erro('Falta capital político: são precisos 5.'); g.cap -= 5; g.obras.push({ id, m: 0 }); o.ini?.(S); noticia(S, `Começa a obra: ${o.n.toLowerCase()}.`, 'eu'); return certo(`Obra iniciada. Prazo: ${o.m} meses.`); }
export function cancelarObra(S, id) { const g = S.g; g.obras = g.obras.filter(x => x.id !== id); mexe(S, todos(-2)); return certo('Obra cancelada. O dinheiro gasto não volta.'); }

// ---------- promessas ----------
export const PROM = {
  emprego: { n: 'Baixar o desemprego', a: S => arr(Math.max(1, Math.min(S.g.ind0.des * .78, S.g.ind0.des - .8))), t: a => `Desemprego em ${a}% ou menos`, v: S => S.g.ind.des, menor: 1, u: '%', g: { trab: 6, jovens: 6 } }, inflacao: { n: 'Segurar os preços', a: S => arr(S.g.ind0.infl > 5 ? S.g.ind0.infl * .55 : Math.max(1.5, S.g.ind0.infl - 1.2)), t: a => `Inflação em ${a}% ou menos`, v: S => S.g.ind.infl, menor: 1, u: '%', g: { baixa: 6, apos: 6 } },
  crescer: { n: 'Fazer a economia crescer', a: S => arr(S.g.pot + 1.2), t: a => `Crescer ${a}% ao ano`, v: S => N(S).cr, u: '%', g: { emp: 7, media: 4 } }, saude: { n: 'Melhorar a saúde', a: S => Math.round(Math.min(97, S.g.ind0.sau + 7)), t: a => `Índice de saúde em ${a}`, v: S => S.g.ind.sau, g: { apos: 7, baixa: 5 } }, educ: { n: 'Melhorar a educação', a: S => Math.round(Math.min(97, S.g.ind0.edu + 7)), t: a => `Índice de educação em ${a}`, v: S => S.g.ind.edu, g: { jovens: 8, media: 4 } },
  segur: { n: 'Combater o crime', a: S => Math.round(Math.min(97, S.g.ind0.seg + 8)), t: a => `Índice de segurança em ${a}`, v: S => S.g.ind.seg, g: { media: 6, apos: 6 } }, corrup: { n: 'Limpar a política', a: S => Math.round(Math.max(3, S.g.ind0.cor - 9)), t: a => `Corrupção em ${a} ou menos`, v: S => S.g.ind.cor, menor: 1, g: { media: 8, jovens: 5 } }, obras: { n: 'Entregar grandes obras', a: () => 3, t: a => `${a} grandes obras prontas`, v: S => S.g.prontas.length, g: { trab: 5, campo: 5 } },
  imposto: { n: 'Não aumentar impostos', a: S => arr(S.g.carga0 * 100 + .2), t: a => `Manter a carga em até ${a}% do PIB`, v: S => carga(S) * 100, menor: 1, manter: 1, u: '%', g: { emp: 6, media: 7 } }, paz: { n: 'Manter o país em paz', a: () => 0, t: () => 'Não declarar nenhuma guerra', v: S => S.g.guerras, menor: 1, manter: 1, g: { jovens: 5, apos: 5 } }, divida: { n: 'Controlar a dívida', a: S => Math.round(S.g.div0), t: a => `Terminar o mandato com a dívida em até ${a}% do PIB`, v: S => dividaPct(S), menor: 1, fim: 1, u: '%', g: { emp: 8, media: 3 } },
};
export const promOk = (S, p) => { const d = PROM[p.id], v = d.v(S); return d.menor ? v <= p.a : v >= p.a; };
function prometer(S, ids) { S.g.prom = ids.map(id => ({ id, a: PROM[id].a(S), st: 0, v0: PROM[id].v(S) })); }
function cobraPromessas(S, fim) {
  for (const p of S.g.prom) { if (p.st) continue; const d = PROM[p.id], ok = promOk(S, p), livre = S.dia - S.g.man.ini > 60; let r = 0; if (d.manter && !ok) r = -1; else if (fim) r = ok ? 1 : -1; else if (!d.manter && !d.fim && ok && livre) { p.k = (p.k || 0) + 1; if (p.k >= 3) r = 1; } else p.k = 0;
    if (r > 0) { p.st = 1; mexe(S, todos(2.5)); mexe(S, d.g); S.g.cap = cl(S.g.cap + 8, 0, 100); noticia(S, `Promessa cumprida: ${d.n.toLowerCase()}.`, 'eu', 1); } else if (r < 0) { p.st = -1; mexe(S, todos(-3)); mexe(S, Object.fromEntries(Object.entries(d.g).map(([k, v]) => [k, -v * .8]))); noticia(S, `Promessa quebrada: ${d.n.toLowerCase()}.`, 'eu', 1); } }
}

// ---------- agenda do presidente ----------
export const AGENDA = {
  tv: { n: 'Falar em rede nacional', x: 'Um discurso para o país inteiro', cap: 5, cd: 60, f: S => { const b = (ORIGEM[S.g.perfil.origem]?.fala ? 3 : 0) + (rnd(S) - .35) * 7; mexe(S, todos(b)); return b > 0 ? 'O discurso emocionou e a aprovação subiu.' : 'O discurso soou vazio e virou piada.'; } },
  comicio: { n: 'Fazer um comício', x: 'Agrada a baixa renda e os trabalhadores', cd: 45, f: S => { mexe(S, { baixa: 6, trab: 5, emp: -2 }); return 'Praça cheia. Os mais pobres saíram animados.'; } }, empresa: { n: 'Jantar com empresários', x: 'Agrada empresários', cd: 45, f: S => { mexe(S, { emp: 9, trab: -2 }); return 'Os empresários prometeram investir.'; } }, sindicato: { n: 'Receber sindicatos', x: 'Agrada trabalhadores', cd: 45, f: S => { mexe(S, { trab: 9, emp: -2 }); return 'Os sindicatos saíram satisfeitos.'; } },
  feira: { n: 'Visitar uma feira rural', x: 'Agrada o campo', cd: 45, f: S => { mexe(S, { campo: 11, jovens: -1 }); return 'Os produtores rurais gostaram da visita.'; } }, quartel: { n: 'Visitar um quartel', x: 'Agrada os militares', cd: 45, f: S => { mexe(S, { mil: 11 }); return 'A tropa se sentiu valorizada.'; } }, escola: { n: 'Conversar com estudantes', x: 'Agrada os jovens', cd: 45, f: S => { mexe(S, { jovens: 8, media: 1 }); return 'O encontro com estudantes repercutiu bem.'; } }, hospital: { n: 'Visitar um hospital', x: 'Agrada aposentados e baixa renda', cd: 45, f: S => { mexe(S, { apos: 7, baixa: 3 }); return 'Pacientes e famílias se sentiram ouvidos.'; } },
  lideres: { n: 'Almoço com líderes do Congresso', x: 'Todos os blocos ficam mais abertos', cd: 40, q: temCongresso, f: S => { for (const b of S.g.bl) b.hum = cl(b.hum + 7 + comp(S, 'cas'), -100, 100); return 'Os líderes saíram mais dispostos a votar com você.'; } }, coletiva: { n: 'Dar entrevista coletiva', x: 'Três perguntas de jornalistas, ao vivo', cd: 40, f: S => { EXTRA.coletiva(S); return ''; } },
};
const ocupado = S => S.g.ag > S.dia ? `Sua agenda está cheia por mais ${S.g.ag - S.dia} ${S.g.ag - S.dia === 1 ? 'dia' : 'dias'}.` : '';
export function agendar(S, k) { const a = AGENDA[k], e = ocupado(S); if (e) return erro(e); if (M.falta(S, 'ag' + k)) return erro(`Muito cedo para repetir. Espere ${M.falta(S, 'ag' + k)} dias.`); if (a.cap && S.g.cap < a.cap) return erro(`Falta capital político: são precisos ${a.cap}.`); S.g.cap -= a.cap || 0; S.g.ag = S.dia + 6; M.espera(S, 'ag' + k, a.cd); return certo(a.f(S)); }
export const custoAjuda = (S, j) => Math.max(5e6, Math.min(pib(S) * .001, pibDe(S, j) * .004));
export function ajudar(S, j) { const c = custoAjuda(S, j); if (M.guerra(S, S.eu, j)) return erro('Vocês estão em guerra.'); if (N(S).din < c) return erro('Falta dinheiro no tesouro.'); if (M.falta(S, 'aj' + j)) return erro(`Espere ${M.falta(S, 'aj' + j)} dias para mandar mais ajuda.`); M.espera(S, 'aj' + j, 90); N(S).din -= c; const v = Math.round(cl(c / pibDe(S, j) * 3000, 3, 12)); M.mudaRel(S, S.eu, j, v); mexe(S, { baixa: -1 }); return certo(`Ajuda enviada. Relação +${v}.`); }

// ---------- operações secretas ----------
export const OPER = {
  espiar: { n: 'Espionar', x: 'Revela aprovação, tesouro e equipamento por um ano', c: .00004, p: .8, f: (S, j) => { S.g.esp[j] = S.dia + 365; return `Agentes infiltrados ${M.em(j)}. Os segredos estão na sua mesa.`; } }, tec: { n: 'Roubar tecnologia militar', x: 'Melhora seu equipamento se o deles for superior', c: .0002, p: .45, q: (S, j) => S.n[j].q > N(S).q, f: S => { N(S).q = Math.min(3, +(N(S).q + .05).toFixed(2)); return 'Projetos militares copiados. Seu equipamento melhorou.'; } },
  sabotar: { n: 'Sabotar o exército', x: 'Piora o equipamento deles', c: .0002, p: .5, f: (S, j) => { S.n[j].q = Math.max(.4, +(S.n[j].q - .06).toFixed(2)); return `Depósitos militares destruídos ${M.em(j)}.`; } }, minar: { n: 'Enfraquecer o governo', x: 'Derruba a aprovação deles e facilita comprar influência', c: .0003, p: .5, f: (S, j) => { S.n[j].mor -= 14; S.n[j].apr = Math.max(8, S.n[j].apr - 8); return `Protestos crescem ${M.em(j)}.`; } },
};
export const chanceOper = (S, k, j) => cl(OPER[k].p + (S.g.ind.seg - 50) * .003 + (comp(S, 'def') - 3) * .05 - D.p[j].fo * .003 + (S.g.esp[j] > S.dia ? .12 : 0) + (S.g.prontas.includes('satel') ? .08 : 0), .1, .95);
export function operar(S, k, j) {
  const o = OPER[k], c = Math.max(2e6, pib(S) * o.c); if (o.q && !o.q(S, j)) return erro('O equipamento deles não é melhor que o seu.'); if (M.falta(S, 'op' + j)) return erro(`Seus agentes precisam de mais ${M.falta(S, 'op' + j)} dias.`); if (N(S).din < c) return erro('Falta dinheiro no tesouro.'); N(S).din -= c; M.espera(S, 'op' + j, 60);
  if (rnd(S) < chanceOper(S, k, j)) return certo(o.f(S, j)); if (rnd(S) < .5) return erro('A operação falhou, mas ninguém descobriu.'); M.mudaRel(S, S.eu, j, k === 'espiar' ? -14 : -26); N(S).infa += k === 'espiar' ? 1 : 4; mexe(S, { media: -2, jovens: -2 }); noticia(S, `Espiões seus foram presos ${M.em(j)}.`, 'eu', 1); return erro(`Seus agentes foram presos ${M.em(j)}. A relação piorou.`);
}

// ---------- guerra: pedir autorização, levar à ONU ----------
export const realismo = S => M.aj(S, 'ritmo'); // 1 poucas decisões, 2 normal, 3 muitas
export const folga = S => [0, 2.2, 1, .5][realismo(S)]; // de quanto em quanto tempo chega uma decisão
// descanso entre uma decisão e outra. O que é urgente (guerra, crise, eleição) não espera
export const cedo = S => S.dia - (S.g.ult ?? -99) < [0, 21, 14, 6][realismo(S)];
export const podeGuerra = (S, j) => S.g.reg !== 'd' || !M.aj(S, 'guerra') || S.g.aut[j] > S.dia;
export function pedirAval(S, j) { const g = S.g; if (M.tregua(S, S.eu, j)) return erro(`Há uma trégua em vigor por mais ${M.tregua(S, S.eu, j)} dias.`); if (g.tram.some(t => t.id === '_guerra')) return erro('Já existe um pedido de guerra em votação.'); if (g.tram.length >= 2) return erro('O Congresso já analisa dois projetos seus.'); if (g.cap < 8) return erro('Falta capital político: são precisos 8.'); g.cap -= 8; g.tram.push({ id: '_guerra', j, d: S.dia + 12, d0: S.dia, x: 0, f: 1, us: [] }); return certo('Pedido enviado ao Congresso. A votação é em 12 dias.'); }
export function chanceONU(S, j) { let s = 0, w = 0; for (let k = 0; k < D.N; k++) if (vivo(S, k) && k !== S.eu && k !== j) { s += (M.rel(S, k, S.eu) - M.rel(S, k, j)); w++; } return cl(.3 + s / w * .02 + (S.n[j].infa - N(S).infa) * .008 + (comp(S, 'rel') - 3) * .05, .03, .9); }
export function levarONU(S, j) { const g = S.g; if (g.onu[j] > S.dia) return erro('A ONU já apoia você nesse caso.'); if (M.falta(S, 'onu' + j)) return erro(`A ONU só volta ao caso em ${M.falta(S, 'onu' + j)} dias.`); if (g.cap < 6) return erro('Falta capital político: são precisos 6.'); g.cap -= 6; M.espera(S, 'onu' + j, 240); if (rnd(S) < chanceONU(S, j)) { g.onu[j] = S.dia + 240; noticia(S, `ONU aprova uma resolução contra ${M.o(j)}.`, 'eu', 1); return certo('Resolução aprovada. Uma guerra agora mancha muito menos a sua imagem.'); } mexe(S, { media: -1 }); return erro('A ONU rejeitou o seu pedido.'); }
export function declararGuerra(S, j) {
  const g = S.g, sem = !podeGuerra(S, j), i0 = N(S).infa, r0 = S.rel.slice(S.eu * D.N, S.eu * D.N + D.N), r = M.declarar(S, S.eu, j); if (!r.ok) return r; g.guerras++;
  if (g.onu[j] > S.dia) { N(S).infa = i0 + (N(S).infa - i0) * .35; for (let k = 0; k < D.N; k++) if (k !== j && k !== S.eu && !M.guerra(S, k, S.eu)) { const d = M.rel(S, S.eu, k) - r0[k]; if (d < 0) M.mudaRel(S, S.eu, k, -d * .6); } }
  if (sem) { g.ind.lib = cl(g.ind.lib - 5, 0, 100); for (const b of g.bl) b.hum = cl(b.hum - (b.eu ? 6 : 24), -100, 100); mexe(S, { media: -8, jovens: -9, trab: -5, baixa: -4, apos: -4 }); if (rnd(S) < .5) g.fila.push({ d: S.dia + 25, id: 'impeachment', a: {} }); noticia(S, 'Você entrou em guerra sem ouvir o Congresso.', 'eu', 1); } return r;
}
export function politica(S, t, k) { S.t[t].pol = k; return certo({ mil: 'Ocupação militar: arrecada tudo, exige mais tropas.', aut: 'Autonomia: arrecada pouco e o povo se acalma.', int: 'Integração: custa 2% do PIB local por ano e acalma aos poucos.' }[k]); }

// ---------- decisões ----------
function ctx(S, d) { const a = d.a || {}, g = S.g; return { S, g, n: N(S), p: P(S), r: R(S), i: g.ind, M, D, a, j: a.j, z: a.z, m: a.pasta ? g.min[a.pasta] : null, pasta: a.pasta ? PASTAS[a.pasta].n : '', rnd: () => rnd(S), dia: S.dia, G: AUX, bl: a.bl && g.bl.find(b => b.id === a.bl), R: a.rg != null ? regioes(S)[a.rg] : null, V: g.vida, d }; }
const AUX = { get LEIS() { return LEIS; }, nota, letra, dividaPct, temVoto, temCongresso, nomeBl, base: base_, cadeiras, pesquisa: S => pesquisa(S), usd };
const VIDA = { sau: 'Sua saúde', est: 'Estresse', fam: 'Família' }, SETN = { campo: 'Agro', ind: 'Indústria', ene: 'Energia', tur: 'Turismo', tec: 'Tecnologia', ser: 'Comércio' };
const txt = (x, c) => typeof x === 'function' ? x(c) : x;
export function descreve(S, ef, c = {}) { // o que o jogador vê antes de escolher: [[texto, sinal]]
  const l = [], s = v => (v > 0 ? '+' : '−') + M.num(arr(Math.abs(v))), P_ = pib(S); if (!ef) return l;
  if (ef.pib) l.push([(ef.pib < 0 ? 'Custa ' : 'Entram ') + usd(Math.abs(ef.pib) * P_ / 100), Math.sign(ef.pib)]); if (ef.a) l.push([`Povo ${s(ef.a)}`, Math.sign(ef.a)]); for (const k in ef.g || {}) l.push([`${GRUPOS[k]} ${s(ef.g[k])}`, Math.sign(ef.g[k])]);
  const bom = { infl: -1, des: -1, cor: -1, juros: -1 }; for (const k in ef.i || {}) l.push([`${CAUSA[k]} ${s(ef.i[k])}`, Math.sign(ef.i[k]) * (bom[k] || 1)]); if (ef.bon) l.push([ef.bon > 0 ? 'Economia acelera' : 'Economia freia', Math.sign(ef.bon)]); if (ef.cap) l.push([`Capital político ${s(ef.cap)}`, Math.sign(ef.cap)]); if (ef.cong) l.push([`Congresso ${s(ef.cong)}`, Math.sign(ef.cong)]);
  if (ef.r && c.j != null) l.push([`${M.nome(c.j)} ${s(ef.r)}`, Math.sign(ef.r)]); if (ef.rz && c.z != null) l.push([`${M.nome(c.z)} ${s(ef.rz)}`, Math.sign(ef.rz)]); if (ef.mundo) l.push([`Imagem no mundo ${s(ef.mundo)}`, Math.sign(ef.mundo)]); if (ef.reg) l.push([`Vizinhança ${s(ef.reg)}`, Math.sign(ef.reg)]); if (ef.q) l.push(['Tropas mais fortes', 1]); if (ef.tropas) l.push([`Soldados ${s(ef.tropas * 100)}%`, Math.sign(ef.tropas)]); if (ef.demite) l.push(['Ministro sai', 0]); if (ef.com) l.push(['Acordo comercial', 1]); if (ef.guerra) l.push(['Guerra', -1]); if (ef.rg && c.R) l.push([`${c.R.n} ${s(ef.rg)}`, Math.sign(ef.rg)]); for (const k in ef.v || {}) l.push([`${VIDA[k]} ${s(ef.v[k])}`, Math.sign(ef.v[k]) * (k === 'est' ? -1 : 1)]); for (const k in ef.s || {}) l.push([`${SETN[k]} ${ef.s[k] > 0 ? 'cresce' : 'encolhe'}`, Math.sign(ef.s[k])]); if (ef.sorte || ef.dep) l.push(['Resultado incerto', 0]); return l;
}
function aplica(S, ef, c) { // devolve o texto do resultado, se houver
  if (!ef) return ''; const g = S.g, n = N(S); let t = ef.t ? txt(ef.t, c) : ''; if (ef.pib) n.din += ef.pib * pib(S) / 100; if (ef.a) mexe(S, todos(ef.a)); if (ef.g) mexe(S, ef.g); for (const k in ef.i || {}) g.ind[k] = k === 'infl' ? g.ind[k] + ef.i[k] : cl(g.ind[k] + ef.i[k], 0, 100); if (ef.bon) n.bon += ef.bon; if (ef.cap) g.cap = cl(g.cap + ef.cap, 0, 100); if (ef.cong) for (const b of g.bl) b.hum = cl(b.hum + ef.cong, -100, 100); if (ef.blo && c.bl) c.bl.hum = cl(c.bl.hum + ef.blo, -100, 100);
  if (ef.r && c.j != null) M.mudaRel(S, S.eu, c.j, ef.r); if (ef.rz && c.z != null) M.mudaRel(S, S.eu, c.z, ef.rz); if (ef.mundo) for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, ef.mundo); if (ef.reg) for (let k = 0; k < D.N; k++) if (D.reg[k] === D.reg[S.eu]) M.mudaRel(S, S.eu, k, ef.reg); if (ef.q) n.q = Math.min(3, +(n.q + ef.q).toFixed(2)); if (ef.infa) n.infa += ef.infa; if (ef.wx) n.wx = cl(n.wx + ef.wx, 0, 100);
  if (ef.tropas) for (const k of n.ts) S.t[k].g = Math.round(S.t[k].g * (1 + ef.tropas)); if (ef.com && c.j != null && !M.comercio(S, S.eu, c.j)) M.acordo(S, S.eu, c.j); if (ef.demite && c.a.pasta) { const m = g.min[c.a.pasta]; if (m) { g.min[c.a.pasta] = null; candidatos(S, c.a.pasta); noticia(S, `${m.n} deixa o ministério: ${PASTAS[c.a.pasta].n}.`, 'eu'); } } if (ef.guerra && c.j != null) { g.guerras++; M.declarar(S, S.eu, c.j); }
  if (ef.rg && c.R) agradaRegiao(c.R, ef.rg); if (ef.v && g.vida) for (const k in ef.v) g.vida[k] = arr(cl(g.vida[k] + ef.v[k], 0, 100)); if (ef.s && g.set) for (const k in ef.s) g.set[k].e = arr(cl((g.set[k].e || 0) + ef.s[k], -10, 10), 2);
  if (ef.lei) for (const id in ef.lei) if (!!g.leis[id] !== !!ef.lei[id]) vigora(S, id, !ef.lei[id], 1); if (ef.fn) t = ef.fn(c, FN) || t; if (ef.dep) { const [id, d, p = 1] = ef.dep; if (rnd(S) < p) g.fila.push({ d: S.dia + d, id, a: { ...c.a } }); }
  if (ef.sorte) { const [p, a, b] = ef.sorte, ch = cl(typeof p === 'function' ? p(c) : p, .03, .97); t = aplica(S, rnd(S) < ch ? a : b, c) || t; } return t;
}
// o que os eventos podem fazer além dos efeitos simples
const FN = {
  fim: (S, k) => { S.fim = { k }; }, vagar: (S, k) => { S.g.min[k] = null; candidatos(S, k); }, calote: S => { const g = S.g; g.div *= .45; g.calote = S.dia + 1100; N(S).bon -= 4; g.anc += 6; g.ind.infl += 7; mexe(S, todos(-9)); for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, -6); N(S).din = Math.max(N(S).din, pib(S) * .005); noticia(S, `${M.O(S.eu)} ${M.vb(S.eu, 'dá', 'dão')} calote na dívida.`, 'eu', 1); }, fmi: S => { const g = S.g, v = pib(S) * .05; N(S).din += v; g.div += v; for (const k in g.gas) g.gas[k] = arr(g.gas[k] * .93, 2); sincroniza(S); }, imprimir: S => { N(S).din += pib(S) * .03; S.g.anc += 12; S.g.ind.infl += 10; },
  derruba: (S, a) => { vigora(S, a.lei, !a.rev, 1); }, campanha: (S, x) => { S.g.el.x += x; }, sucessor: (S, i) => { S.g.el.suc = S.g.el.nomes[i]; S.g.el.x += [4, 0, -2][i]; }, mandato: (S, p) => { prometer(S, p); }, forca: S => { const g = S.g; if (g.gr.mil.h > 50 || rnd(S) < .3) { g.reg = 'a'; g.li = { ...g.li }; g.leis.reeleicao = 1; g.ind0.lib = Math.max(3, g.ind0.lib - 28); g.ind.lib = Math.max(3, g.ind.lib - 28); for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, D.p[k].r.reg === 'd' ? -22 : -4); N(S).infa += 8; mexe(S, { jovens: -14, media: -14, trab: -8 }); novoMandato(S); congresso(S, .6); noticia(S, 'Você anulou a eleição e ficou no poder.', 'eu', 1); return 'As Forças Armadas ficaram do seu lado. Você continua no poder, e o país não é mais uma democracia.'; } S.fim = { k: 'golpe' }; return 'Os generais se recusaram a apoiar você.'; },
  votaImp: (S, x = 0) => { const g = S.g, T = cadeiras(S), v = g.bl.reduce((s, b) => s + b.cad * sig((b.hum + (b.col ? 22 : -14) + (N(S).apr - 30) * .9 + x) / 16), 0) / T; if (v >= 1 / 3) { g.cap = cl(g.cap + 6, 0, 100); return `Você sobreviveu: ${Math.round(v * 100)}% dos deputados ficaram do seu lado, e bastava um terço.`; } S.fim = { k: 'impeachment' }; return `Só ${Math.round(v * 100)}% dos deputados ficaram do seu lado. Você perdeu o cargo.`; },
  golpe: (S, p) => { if (rnd(S) < p) { mexe(S, { mil: 14 }); S.g.cap = cl(S.g.cap + 8, 0, 100); return 'Os quartéis recuaram. Você segue no comando.'; } S.fim = { k: 'golpe' }; return 'Tanques cercaram o palácio. Você foi deposto.'; }, coligar: (S, id, v) => { const b = S.g.bl.find(x => x.id === id); if (b) { b.col = v; } }, imposto: (S, o) => { const t = { ...S.g.tax }; for (const k in o) t[k] = cl(t[k] + o[k], 0, .8); aplicaTax(S, t); }, gasto: (S, o) => { for (const k in o) S.g.gas[k] = arr(Math.max(.1, S.g.gas[k] + o[k]), 2); sincroniza(S); }, oleo: (S, v) => { S.g.mun.oleo = cl(S.g.mun.oleo * v, 25, 190); }, mundo: (S, v) => { S.g.mun.cre += v; }, paz: (S, j) => { if (M.guerra(S, S.eu, j)) M.paz(S, S.eu, j); }, noticia: (S, t) => noticia(S, t, 'eu', 1), sancao: (S, j) => { if (!M.sancao(S, S.eu, j)) M.sancionar(S, S.eu, j); }, orca: S => sincroniza(S),
};
const saiu = (d, S) => EV[d.p]?.pasta && d.a?.pasta && (!S.g.min[d.a.pasta] || (d.a.mn && S.g.min[d.a.pasta].n !== d.a.mn)); // o assunto era sobre alguém que já deixou o governo
const ev = (d, S) => CENA[d.k] ? CENA[d.k](S, d, ctx(S, d)) : saiu(d, S) ? null : EV[d.p];
gancho.decisao = (S, d) => {
  if (d.k === 'voto') { const u = S.g.ult; return { t: u.ok ? 'Aprovado' : 'Rejeitado', x: u.nm, voto: u, o: [['Seguir', '', []]] }; }
  if (d.k === 'aviso') return { t: d.t, x: d.x, res: 1, o: [['Seguir', '', []]] };
  const e = ev(d, S); if (!e) return { t: 'Assunto encerrado', x: 'A situação mudou, e não há mais nada a decidir.', o: [['Seguir', '', []]] }; const c = ctx(S, d), o = txt(e.o, c), m = S.g.min[e.m], ok = m && (m.c >= 4 || (m.c === 3 && m.h > 35)), rec = e.rec == null || !m ? null : ok ? txt(e.rec, c) : (txt(e.rec, c) + 1) % o.length;
  return { t: txt(e.t, c), x: txt(e.x, c), m: rec == null ? null : { n: m.n, p: PASTAS[e.m].n, o: o[rec][0] }, pasta: e.m, cena: e.cena, quem: e.quem, placar: e.placar, esc: e.esc, tab: e.tab, ordem: e.ordem, grave: e.grave, res: e.res, voto2: e.voto2 ? S.g.res : null, o: o.map(q => [q[0], txt(q[2], c) || '', descreve(S, q[1], c)]) };
};
gancho.decidir = (S, d, i) => { if (d.k === 'voto' || d.k === 'aviso') return ''; const e = ev(d, S); if (!e) return ''; const c = ctx(S, d), o = txt(e.o, c), q = o[i] || o[0], cons = e.m && S.g.min[e.m] && EXTRA.seguiu ? gancho.decisao(S, d).m : null, t = aplica(S, q[1], c); if (cons) EXTRA.seguiu(S, e.m, cons.o === q[0]); if (!e.cena) S.g.nd = (S.g.nd || 0) + 1; if (!e.cena && (e.grave || e.sempre)) S.g.feitos.push({ d: S.dia, t: `${txt(e.t, c)}: ${q[0].toLowerCase()}` }); N(S).apr = media(S); return t; };
const g_ = S => S.g.rg;
export function sortear(S) { // escolhe um acontecimento possível para agora
  const l = []; let w = 0; for (const id in EV) { const e = EV[id]; if (e.so || M.falta(S, 'e-' + id)) continue; const a = {}, c = ctx(S, { a }); if (e.pasta) { const q = Object.keys(PASTAS).filter(k => S.g.min[k]); if (!q.length) continue; a.pasta = e.pasta === true ? q[Math.floor(rnd(S) * q.length)] : e.pasta; if (!S.g.min[a.pasta]) continue; c.m = S.g.min[a.pasta]; c.a = a; }
    if (e.j) { const j = e.j(c); if (j == null || j < 0) continue; if (Array.isArray(j)) { [a.j, a.z] = j; } else a.j = j; c.j = a.j; c.z = a.z; } if (e.bl) { const b = e.bl(c); if (!b) continue; a.bl = b.id; c.bl = b; } if (e.rg) { const l = regioes(S).map((r, i) => i).filter(i => e.rg(g_(S)[i], c)); if (!l.length) continue; a.rg = l[Math.floor(rnd(S) * l.length)]; c.R = g_(S)[a.rg]; } if (e.q && !e.q(c)) continue; const p = e.w ? (typeof e.w === 'function' ? e.w(c) : e.w) : 1; l.push([id, a, p]); w += p; }
  if (!l.length) return null; let x = rnd(S) * w; for (const [id, a, p] of l) if ((x -= p) <= 0) return { id, a }; return l.at(-1) && { id: l.at(-1)[0], a: l.at(-1)[1] };
}
export function dispara(S, id, a = {}) { if (!EV[id]) return; if (a.pasta && S.g.min[a.pasta]) a.mn = S.g.min[a.pasta].n; M.espera(S, 'e-' + id, EV[id].cd || 1100); S.dec.push({ k: 'ev', p: id, a, d: S.dia }); }
export const adiavel = (S, d) => d.k === 'ev' && !EV[d.p]?.grave && !EV[d.p]?.res && S.g.mesa.length < 4 && !d.ad;
export function adiar(S) { const d = S.dec.shift(); S.g.ult = S.dia; d.ad = 1; d.lim = S.dia + 25; S.g.mesa.push(d); }
export function reabrir(S, i) { const d = S.g.mesa.splice(i, 1)[0]; if (d) S.dec.unshift(d); }

// ---------- eleições ----------
export const diasMandato = S => S.g.man.fim - S.dia;
function votoGrupo(S, k, x) { return .23 + .54 * sig((S.g.gr[k].h - 49 + x) / 19); } // cada lado tem uns 23% que nunca mudam de ideia
export const forcaRival = S => S.g.el?.riv ? Math.max(-.5, S.g.el.riv.f) + 1 : S.g.op ? Math.max(-1, (S.g.op.f - 50) / 9) + 1 : 0; // perto da eleição, até oposição fraca se junta
export function regioes(S) { // cria as regiões na primeira vez (partidas antigas não tinham)
  const g = S.g; if (g.rg) return g.rg; const p = P(S), l = regioesDe(p, D.m[S.eu].area, D.mar[S.eu]), us = [g.perfil.nome], inc = r => (r.k.includes('d') ? 1 : 0) - (r.k.includes('e') ? 1 : 0), md = l.reduce((a, r) => a + r.p * inc(r), 0);
  g.rg = l.map(r => { const n = nomeNovo(p, () => rnd(S), us), i = (inc(r) - md) * g.perfil.pos[0] * 4; us.push(n); const q = i + (rnd(S) - .5) * 5; return { n: r.n, p: r.p, k: r.k, i: arr(i), m: arr((rnd(S) - .5) * 8), x: 0, gv: { n, l: q > 1.2 ? 1 : q < -1.2 ? -1 : 0 } }; }); return g.rg;
}
export const agradaRegiao = (r, v) => { r.m = arr(cl(r.m + (v > 0 && r.m > 0 ? v * Math.max(.12, 1 - r.m / 14) : v), -25, 25)); }; // repetir a mesma visita rende cada vez menos
const freio = x => (x > 0 ? 6.5 : 9) * Math.tanh(x / (x > 0 ? 6.5 : 9)); // campanha ajuda, mas não faz milagre
export function votoRegiao(S, r, x = 0) { const g = S.g, b = g.reg === 'a' ? 11 : 0; let v = 0, w = 0; for (const k in GRUPOS) { let q = g.gr[k].w; for (const c of r.k) q *= LETRA[c]?.[k] || 1; v += q * votoGrupo(S, k, freio(x + r.x) + b - forcaRival(S) + r.i + r.m * .4); w += q; } return v / w * 100; }
export function pesquisa(S, x = S.g.el?.x || 0) { return regioes(S).reduce((a, r) => a + r.p * votoRegiao(S, r, x), 0); }
export const aprovRegiao = (S, r) => { let v = 0, w = 0; for (const k in GRUPOS) { let q = S.g.gr[k].w; for (const c of r.k) q *= LETRA[c]?.[k] || 1; v += q * S.g.gr[k].h; w += q; } return cl(v / w + r.m, 0, 100); };
function novoMandato(S) { const g = S.g; g.man = { n: g.man.n + 1, ini: S.dia, fim: S.dia + P(S).r.ter * 365, et: 0 }; g.el = null; }
function eleger(S) {
  const g = S.g, x = (g.el?.x || 0) + (rnd(S) - .5) * 5, v = cl(pesquisa(S, x), 3, 97), b = g.reg === 'a' ? 11 : 0, rr = regioes(S).map(r => ({ n: r.n, p: r.p, v: arr(cl(votoRegiao(S, r, x), 2, 98)) })); g.res = { rg: rr.sort((q, w) => v >= 50 ? q.v - w.v : w.v - q.v), v: arr(v), riv: g.el?.riv?.n || 'Oposição', eu: g.el?.suc || g.perfil.nome, gr: Object.fromEntries(Object.keys(GRUPOS).map(k => [k, Math.round(votoGrupo(S, k, freio(x) + b - forcaRival(S)) * 100)])) }; cobraPromessas(S, true); EXTRA.apura?.(S, v); const n = g.man.n;
  if (v >= 50) { if (g.el?.suc) { g.perfil.nome = g.el.suc; g.man.n = 0; g.suc = (g.suc || 0) + 1; } novoMandato(S); congresso(S, v / 100); g.cap = cl(g.cap + 22, 0, 100); mexe(S, todos(4)); noticia(S, `${g.perfil.nome} vence a eleição com ${arr(v)}% dos votos.`, 'eu', 1); g.feitos.push({ d: S.dia, t: `Eleição vencida com ${arr(v)}% dos votos` }); S.g.vit = (S.g.vit || 0) + 1; dispara(S, 'eleicao_vitoria', { n }); }
  else { noticia(S, `${g.res.riv} vence a eleição com ${arr(100 - v)}% dos votos.`, 'eu', 1); dispara(S, 'eleicao_derrota', {}); g.man.fim += 9999; }
}

// ---------- nota do governo ----------
export function legado(S) {
  const g = S.g, i = g.ind, z = g.ind0, h = S.hist, an = Math.max(.5, S.dia / 365), cresc = pib(S) ? (Math.pow(pib(S) / popDe(S, S.eu) / (h[0][1] * 1e6 / S.pop0), 1 / an) - 1) * 100 : -10, ap = h.slice(-60).reduce((a, x) => a + x[2], 0) / Math.min(60, h.length);
  const eco = cl(50 + (cresc - g.pot + .6) * 9 + (z.des - i.des) * 3 + cl(z.infl - i.infl, -10, 10) * 1.6 - cl(dividaPct(S) - g.div0, -30, 60) * .45, 0, 100), povo = cl(50 + ((i.sau - z.sau) + (i.edu - z.edu) + (i.seg - z.seg)) * .85 + (ap - 48) * 1.05, 0, 100);
  let rel = 0, m = 0; for (let k = 0; k < D.N; k++) if (k !== S.eu && vivo(S, k)) { rel += M.rel(S, S.eu, k) - D.rel0[S.eu * D.N + k]; m++; } const mundo = cl(52 + (m ? rel / m : 0) * 2.2 - N(S).infa * .25 + M.aliados(S, S.eu).length * .3, 0, 100), pol = cl(46 + (i.lib - z.lib) * .7 - (i.cor - z.cor) * 1.1 + g.prom.filter(p => p.st > 0).length * 9 - g.prom.filter(p => p.st < 0).length * 9 + g.prontas.length * 2.5 + (g.vit || 0) * 6, 0, 100);
  return { eco, povo, mundo, pol, tot: Math.round(eco * .3 + povo * .35 + mundo * .15 + pol * .2) };
}
// metas justas: a nota muda com a dificuldade, e o crescimento pedido é o ritmo natural do país mais um esforço
export function alvoMeta(j, meta, dif) {
  const p = D.p[j], r = p.r, n = dif < .9 ? 0 : dif > 1.2 ? 2 : 1; if (meta === 'legado') return [65, 70, 75][n]; if (meta !== 'economia') return null;
  const ric = cl(Math.log10(Math.max((p.pib || 1e8) / Math.max(1, p.pop || 1000), 800) / 800) / 2), pot = cl(r.cre * .6 + (4.2 - 2.8 * ric) * .4, .3, 6); return Math.round(((1 + (pot * [1.05, 1.1, 1.15][n] + [.4, .7, 1][n]) / 100) ** (2 * r.ter) - 1) * 100);
}
const notaAlvo = S => S.alvo?.p ?? 70, fimPrazo = S => 2 * P(S).r.ter * 365;
gancho.progresso = S => S.meta === 'economia' ? { t: `Fazer o PIB do seu país crescer ${S.alvo.p}% em ${2 * P(S).r.ter} anos`, v: Math.max(0, Math.floor((S.t[S.eu].pib / S.alvo.b - 1) * 100)), m: S.alvo.p, u: '%' } : { t: `Terminar ${2 * P(S).r.ter} anos de governo com nota ${notaAlvo(S)} ou mais`, v: legado(S).tot, m: notaAlvo(S) };
gancho.linha = S => [arr(S.g.ind.infl), arr(S.g.ind.des), Math.round(dividaPct(S)), arr(N(S).cr)];

// ---------- passagem do tempo ----------
gancho.dia = S => {
  const g = S.g; for (const t of [...g.tram]) if (t.d <= S.dia) { g.tram.splice(g.tram.indexOf(t), 1); if (t.id !== '_guerra' || vivo(S, t.j)) votar(S, t); }
  for (const f of [...g.fila]) if (f.d <= S.dia) { g.fila.splice(g.fila.indexOf(f), 1); if (EV[f.id] && (f.a.j == null || vivo(S, f.a.j))) dispara(S, f.id, f.a); }
  for (const d of [...g.mesa]) if (d.lim <= S.dia) { g.mesa.splice(g.mesa.indexOf(d), 1); const e = ev(d, S), o = txt(e.o, ctx(S, d)); noticia(S, `Prazo perdido: “${txt(e.t, ctx(S, d))}”.`, 'eu'); g.cap = cl(g.cap - 4, 0, 100); gancho.decidir(S, d, o.length - 1); mexe(S, todos(-1.5)); }
  if (temVoto(S)) { const f = g.man.fim - S.dia; if (f === 200) { const l = !g.leis.reeleicao && g.man.n >= 2; g.el = { x: 0, riv: { n: g.op?.n || nomeNovo(P(S), () => rnd(S), [g.perfil.nome]), f: arr(((g.op?.f ?? 50) - 50) / 9 - .5 + rnd(S) * 3) } }; if (l) g.el.nomes = [0, 1, 2].map(() => nomeNovo(P(S), () => rnd(S), [g.perfil.nome, g.el.riv.n])); dispara(S, l ? 'sucessao' : 'campanha', {}); } else if (f === 70) EXTRA.debate ? EXTRA.debate(S) : dispara(S, 'debate', {}); else if (f === 25) dispara(S, 'reta_final', {}); else if (f === 0) eleger(S); }
  else if (g.man.fim === S.dia) { cobraPromessas(S, true); dispara(S, 'conselho', {}); novoMandato(S); }
  for (const f of EXTRA.dia) f(S);
  if (S.dia === 25) dispara(S, 'boas_vindas', {}); else if (S.dia > 40 && !S.dec.length && !cedo(S) && S.dia >= g.prox) { const e = sortear(S); if (e) dispara(S, e.id, e.a); g.prox = S.dia + Math.round((26 + Math.floor(rnd(S) * 26)) * folga(S)); }
};
gancho.mes = (S, o) => {
  const g = S.g, n = N(S), i = g.ind, Pt = pib(S); g.saldoA = o.saldo * 1200 / Pt; g.mun.cre += (3 - g.mun.cre) * .05 + (rnd(S) - .5) * .25; g.mun.oleo = cl(g.mun.oleo * (1 + (rnd(S) - .5) * .06) + (75 - g.mun.oleo) * .025, 25, 190);
  // tesouro vazio vira dívida
  if (n.din < 0) { if (nota(S) >= 17) { const v = -n.din + Pt * .006; n.din += v; g.div += v; if (!M.falta(S, 'tit')) { M.espera(S, 'tit', 200); noticia(S, `O tesouro vende ${usd(v)} em títulos para cobrir as contas.`, 'eu'); } } else if (!S.dec.some(d => d.p === 'calote') && !g.fila.some(f => f.id === 'calote')) dispara(S, 'calote', {}); }
  // inflação e juros
  const real = i.juros - i.infl, cred = g.leis.bc || R(S).euro ? 1.5 : .8; g.anc += (i.infl - g.anc) * .035 + (g.meta - g.anc) * .017 * cred * (real > g.rn ? 1.3 : 1) + (g.saldoA < -8 ? (-g.saldoA - 8) * .03 : 0); const oleo = (g.mun.oleo / 75 - 1) * (R(S).petro > 4 ? .4 : 1.6), alvo = g.anc - (real - g.rn) * .35 + cl((soma(g.gas) + efeitoLeis(S, 'gas') - g.refGas) * .3, -1.5, 2.5) + (g.ind0.des - i.des) * .2 + efeitoLeis(S, 'infl') + (g.per.infl || 0) + oleo - (comp(S, 'faz') - 3) * .15; i.infl = arr(cl(i.infl + (alvo - i.infl) * .14, -2, 900), 3);
  if (R(S).euro) i.juros = arr(cl(i.juros + (rnd(S) - .5) * .12 + (2.25 - i.juros) * .03, 0, 6), 2); else if (g.leis.bc || g.jurAuto) { const q = cl(g.rn + (2.5 - g.rn) * cl((g.ind0.infl + 1 - i.infl) * .06) + i.infl + .5 * (i.infl - g.meta) - .5 * (g.ind0.infl - g.meta) - (i.des - g.ind0.des) * .3, .1, 80); i.juros = arr(cl(i.juros + cl(q - i.juros, -Math.max(.5, i.juros * .07), Math.max(.75, i.juros * .05)), .1, 80), 2); }
  // emprego
  const des0 = Math.max(.4, g.ind0.des + efeitoLeis(S, 'des') - g.obras.length * .15); i.des = arr(cl(i.des - (n.cr - g.pot) * .05 + (des0 - i.des) * .045, Math.min(g.ind0.des, Math.max(g.ind0.des * .4, 1.8)), 60), 3); n.bon = cl(n.bon * .975, -6, 2.5);
  // índices andam devagar
  const q = indices(S); for (const k of ['sau', 'edu', 'seg', 'inf', 'amb']) if (q[k] > g.ind0[k]) q[k] = g.ind0[k] + (q[k] - g.ind0[k]) * cl((105 - g.ind0[k]) / 60, .2, 1); /* quem já está bem melhora mais devagar */ for (const k in q) i[k] = arr(cl(i[k] + (cl(q[k], k === 'cor' ? g.ind0.cor * .35 : 2, 98) - i[k]) * (k === 'edu' ? .03 : .05), 0, 100), 3); g.gasX = 0;
  // povo
  for (const k in GRUPOS) { const x = g.gr[k], a = alvoGrupo(S, k).v; x.h = cl(x.h + (a - x.h) * .16, 0, 100); x.m *= .88; if (Math.abs(x.m) < .05) x.m = 0; x.a = a; } n.apr = media(S);
  const f = g.ref; for (const k of ['infl', 'des', 'sau', 'edu', 'seg', 'inf', 'amb', 'cor', 'lib', 'juros']) f[k] += (i[k] - f[k]) * .018; for (const k in g.tax) f[k] += (g.tax[k] - f[k]) * .018; f.ass += (g.gas.ass - f.ass) * .018; f.cresc += (n.cr - f.cresc) * .03; g.refGas += (soma(g.gas) + efeitoLeis(S, 'gas') - g.refGas) * .05;
  // política
  g.cap = cl(g.cap + (n.apr - 30) / 17 / duro(S) + (comp(S, 'cas') - 3) * .4 + (temCongresso(S) && base_(S) > cadeiras(S) / 2 ? .6 : 0), 0, 100);
  for (const b of g.bl) { const a = b.eu ? 40 + (n.apr - 40) * 1.2 : -longe(posBl(S, b), g.perfil.pos) * 15 + (b.col ? 26 : 0) + (n.apr - 45) * .5; b.hum = cl(b.hum + (a - b.hum) * .07, -100, 100); if (!b.eu && b.col && b.hum < -12 && rnd(S) < .4) { b.col = 0; noticia(S, `${nomeBl(S, b)} abandona a base do governo.`, 'eu', 1); if (gabinetePM(S) && base_(S) <= cadeiras(S) / 2 && !M.falta(S, 'e-queda_gabinete')) dispara(S, 'queda_gabinete', {}); } }
  for (const x of [...g.obras]) { const ob = OBRAS[x.id]; x.m += comp(S, 'obr') >= 4 ? 1.12 : comp(S, 'obr') <= 2 ? .88 : 1; if (x.m >= ob.m) { g.obras.splice(g.obras.indexOf(x), 1); g.prontas.push(x.id); for (const k in ob.per) g.per[k] = (g.per[k] || 0) + ob.per[k]; ob.fim?.(S); mexe(S, todos(3)); noticia(S, `Obra entregue: ${ob.n.toLowerCase()}.`, 'eu', 1); g.feitos.push({ d: S.dia, t: `Obra entregue: ${ob.n.toLowerCase()}` }); } }
  for (const k in PASTAS) if (!g.min[k] && !g.cand[k]?.length) candidatos(S, k); cobraPromessas(S, false);
  for (const f of EXTRA.mes) f(S, o);
  // crises de poder
  const grave = id => !M.falta(S, 'e-' + id) && !S.dec.length; if (n.apr < 12) { n.ruim++; if (n.ruim >= 3) { S.fim = { k: 'queda' }; return; } } else n.ruim = 0;
  if (g.reg === 'd' && n.apr < 24 && base_(S) < cadeiras(S) / 2 && rnd(S) < .16 && grave('impeachment') && S.dia - g.man.ini > 200) dispara(S, 'impeachment', {}); else if (g.gr.mil.h < 24 && (g.reg !== 'd' || P(S).es < 45) && n.apr < 40 && rnd(S) < .14 && grave('golpe')) dispara(S, 'golpe', {}); else if (n.apr < 20 && rnd(S) < .3 && grave('palacio')) dispara(S, 'palacio', {});
  if (S.meta === 'legado' && !S.livre && S.dia >= fimPrazo(S)) S.fim = { k: legado(S).tot >= notaAlvo(S) ? 'vitoria' : 'fraco' }; else if (S.meta === 'economia' && S.alvo && !S.livre && S.dia >= fimPrazo(S)) S.fim = { k: gancho.progresso(S).v >= S.alvo.p ? 'vitoria' : 'fraco' };
};

// ---------- começo ----------
export const CORRENTE = { esq: { n: 'Esquerda', p: [-1.2, -.7], x: 'Mais Estado e mais programas sociais' }, cesq: { n: 'Centro-esquerda', p: [-.6, -.4], x: 'Mercado com forte rede de proteção' }, cen: { n: 'Centro', p: [0, 0], x: 'Equilíbrio e negociação' }, cdir: { n: 'Centro-direita', p: [.6, .4], x: 'Contas em ordem e livre mercado' }, dir: { n: 'Direita', p: [1.2, 1], x: 'Menos Estado, ordem e tradição' } };
export function instala(S, perfil = {}) { // cria S.g numa partida nova ou numa partida salva antiga
  const p = P(S), r = p.r, n = N(S), Pt = pib(S), ric = ricof(S), cor = CORRENTE[perfil.corrente] || CORRENTE.cen;
  const rec = r.rec / 100, petroF = Math.min(.75, r.petro * .45 / r.rec), fr = p.id === 'USA' ? { renda: .4, emp: .1, cons: .15, imp: .06 } : { renda: .12 + .16 * ric, emp: .17 - .07 * ric, cons: .42 - .13 * ric, imp: Math.max(.01, .15 * Math.pow(1 - ric, 1.4)) }, B = { renda: .45, emp: .22, cons: .55, imp: cl(r.impo / 100, .05, .6) }, tax = {}; for (const k in B) tax[k] = +cl(rec * fr[k] * (1 - petroF) / B[k], .005, TRIB[k].max / 100 * .9).toFixed(4);
  const outros = rec - Object.keys(B).reduce((s, k) => s + B[k] * tax[k], 0), mil = M.custoMil(S, S.eu) / Pt * 100, gas0 = { sau: r.sau, edu: r.edu, seg: 1.2 + 1.1 * ric * (r.hom > 10 ? 1.2 : 1), inf: 2 + .8 * ric, cie: .25 + .8 * ric }, maq = Math.max(1, r.gas * .11); let ass = r.gas - soma(gas0) - maq - mil; if (ass < .6) { const f = cl((r.gas - maq - mil - .6) / soma(gas0), .25, 1); for (const k in gas0) gas0[k] *= f; ass = Math.max(.6, r.gas - soma(gas0) - maq - mil); } gas0.ass = ass; for (const k in gas0) gas0[k] = arr(gas0[k], 2);
  const gas = { sau: gas0.sau, edu: gas0.edu, ass: gas0.ass, seg: gas0.seg, inf: gas0.inf, cie: gas0.cie }, crise = p.es < 25 ? 12 : p.guerras > 6 ? 5 : 0;
  const ind = { infl: r.inf, des: r.des, juros: r.jur, sau: cl((r.vida - 50) / 35 * 100, 8, 95), edu: cl(24 + ric * 50 + (r.edu - 4) * 3, 6, 95), seg: cl(95 - 18 * Math.log(1 + r.hom) - crise, 8, 95), inf: cl(18 + ric * 60 + (p.es - 50) * .15, 6, 95), amb: cl(46 + ric * 18 - r.petro * .5, 10, 85), cor: cl(50 - r.cor * 21, 5, 95), lib: cl(50 + r.voz * 27, 3, 97) }; for (const k in ind) ind[k] = arr(ind[k]);
  const w = { baixa: .34 - .22 * ric, trab: .24, media: .08 + .2 * ric, emp: .05, campo: (100 - r.urb) / 100 * .35 + .03, jovens: .1 + r.jov / 100 * .15, apos: r.ido / 100 * 1.1 + .01, mil: .035 }, sw = soma(w), b0 = cl(38 + p.es * .22, 32, 58);
  const g = S.g = { v: 1, reg: r.reg, perfil: { nome: perfil.nome || 'Alex Silva', cargo: perfil.cargo || r.cargo, origem: perfil.origem || 'justica', corrente: perfil.corrente || 'cen', pos: cor.p, partido: perfil.partido || 'Partido da União', cor: perfil.cor || 'azul', lema: perfil.lema || '', simb: perfil.simb || 'estrela', ros: perfil.ros || null, fam: perfil.fam || 'filhos', idade: perfil.idade || 0 }, tax, tax0: { ...tax }, outros, gas, gas0, maq: arr(maq, 2), gasX: 0, ind, ind0: { ...ind }, anc: r.inf, meta: ric > .7 ? 2 : ric > .4 ? 3 : 5, rn: arr(cl(r.jur - r.inf, -4, 10), 2), pot: arr(cl(r.cre * .6 + (4.2 - 2.8 * ric) * .4, .3, 6)), div: 0, div0: r.div, cap: 45, gr: {}, bl: [], leis: {}, li: {}, tram: [], min: {}, cand: {}, obras: [], prontas: [], per: {}, prom: [], mesa: [], fila: [], feitos: [], aut: {}, onu: {}, esp: {}, guerras: 0, mun: { oleo: 75, cre: 3 }, man: { n: 1, ini: S.dia, fim: S.dia + r.ter * 365, et: 0 }, jurAuto: 1, ag: S.dia, prox: S.dia + 45, el: null };
  g.div = Pt * r.div / 100; g.carga0 = carga(S); g.b0 = b0; for (const k in LEIS) if (LEIS[k].ini?.(r, p)) g.leis[k] = 1; g.li = { ...g.leis }; g.l0 = {}; for (const e of ['g', 'infl', 'des', 'rec', 'gas', 'sau', 'edu', 'seg', 'inf', 'amb', 'cor', 'lib']) { let v = 0; for (const id in g.leis) v += LEIS[id].ef[e] || 0; g.l0[e] = v; }
  g.ref = { ...ind, ...tax, ass: gas.ass, cresc: g.pot }; delete g.ref.infl; g.ref.infl = ind.infl; g.refGas = soma(gas); n.cr = g.pot; for (const k in GRUPOS) g.gr[k] = { w: w[k] / sw, h: 0, m: 5 };
  const o = ORIGEM[g.perfil.origem]; if (o?.q) n.q = +(n.q + o.q).toFixed(2); for (const k in GRUPOS) g.gr[k].h = alvoGrupo(S, k).v; n.apr = media(S); n.din = Math.max(n.din, 0); S.pop0 ??= popDe(S, S.eu); congresso(S); for (const k in PASTAS) candidatos(S, k); prometer(S, (perfil.prom || []).filter(k => PROM[k]).slice(0, 3)); g.saldoA = gancho.orcamento(S).saldo * 1200 / Pt; sincroniza(S);
  if (S.hist[0]?.length < 5) S.hist = [[S.dia, Math.round(Pt / 1e6), Math.round(n.apr), n.ts.length, ...gancho.linha(S)]]; return S;
}
export function novo({ eu, meta = 'legado', dif = 1, real = 2, aj, seed, perfil }) { if (aj) { dif = M.difDe(aj); real = aj.ritmo; } const S = M.criar({ eu, meta, dif, seed }); S.real = real; if (aj) S.aj = { ...aj }; S.news = []; instala(S, perfil); const alvo = alvoMeta(eu, meta, dif); if (alvo) S.alvo = { p: alvo, b: S.t[eu].pib }; noticia(S, `${S.g.perfil.nome} assume o governo ${M.de(eu)}.`, 'eu', 1); return S; }
export { FN, prometer, media, todos, aplica, ctx, congresso, candidatos };
