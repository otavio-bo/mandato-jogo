// A véspera de uma votação apertada: quem está em dúvida liga para o palácio.
import * as M from './motor.js'; import * as G from './governo.js'; import { nomeNovo } from './nomes.js'; import './economia.js';
const { D, rnd } = M, { CENA, EXTRA } = G, nf = x => Math.round(x).toLocaleString('pt-BR');
const PEDE = [ // [o que a pessoa quer, texto do botão, efeito, observação, força, mudança no projeto]
  ['quer uma ponte na cidade onde nasceu. “O rio leva um carro por ano”', 'Prometer a ponte', { pib: -.03, i: { cor: .5, inf: .3 } }, 'A ponte é útil, e o momento é suspeito', 5],
  ['quer um cargo para um parente. Mandou até o currículo, que tem uma linha', 'Dar o cargo', { i: { cor: 2 }, g: { media: -1.5 } }, 'Ninguém precisa saber', 6],
  ['quer tirar o artigo sete. “Sem ele, eu durmo”', 'Tirar o artigo sete', {}, 'O efeito do projeto cai um quinto', 5.5, .8],
  ['não quer nada. Só pediu que você explique, do começo, por que isso é bom', 'Explicar por duas horas', { v: { est: 3 }, g: { media: 1 } }, 'Pessoalmente, com café', 4.5],
  ['quer uma foto com você na festa da cidade', 'Ir à festa', { v: { est: 2 }, g: { campo: 2 } }, 'Tem barraca de milho', 4],
];
const nome = t => t.id === '_tax' ? 'a mudança nos impostos' : t.id === '_guerra' ? `a guerra contra ${M.o(t.j)}` : `“${(t.rev ? 'Fim de: ' : '') + G.LEIS[t.id].n}”`;
CENA.vesp = (S, d) => {
  const t = S.g.tram.find(x => x.id === d.i), cena = 'Véspera da votação'; if (!t) return { cena, t: 'O projeto saiu da pauta', x: 'A ligação ficou sem assunto.', o: [['Desligar', { cap: 1 }]] };
  const p = G.previsaoVoto(S, t), dif = p.tot - p.prec, P = PEDE[d.q % PEDE.length], ganha = x => G.previsaoVoto(S, { ...t, x: t.x + x }).tot - p.tot, soma = x => { t.x += x; }, v = x => { const n = ganha(x); return n === 1 ? '+1 voto' : n > 0 ? `+${nf(n)} votos` : 'Poucos votos mudam'; };
  return { cena, quem: [d.n, `Fala por ${nf(Math.max(2, ganha(P[4])))} votos em dúvida`], t: dif >= 0 ? (dif < 1 ? 'Passa por um voto só' : `Sobram ${nf(dif + 1)} votos, por enquanto`) : dif === -1 ? 'Falta um voto' : `Faltam ${nf(-dif)} votos`, x: `O Congresso vota ${nome(t)} em ${t.d - S.dia} dias. ${d.n} ligou às onze da noite e ${P[0]}.`, m: 'cas', rec: dif >= 0 ? 3 : 0, tab: [['Votos previstos hoje', nf(p.tot), dif >= 0 ? 'pos' : 'neg'], ['Votos necessários', nf(p.prec), '']], o: [
    [P[1], { ...P[2], fn: () => { soma(P[4]); if (P[5]) t.f = Math.min(t.f, P[5]); return `${d.n} agradeceu e desligou antes de você. Um bom sinal.`; } }, `${P[3]}. ${v(P[4])}`],
    ['Ligar para os indecisos, um por um', { cap: -3, fn: () => { const ok = rnd(S) < .55 + (G.comp(S, 'cas') - 3) * .06; soma(ok ? 4.5 : .5); return ok ? 'Foram dezenove ligações. Na décima, você já sabia o nome dos filhos de todo mundo.' : 'Metade não atendeu. A outra metade estava jantando.'; } }, `Se der certo: ${v(4.5)}`],
    ['Lembrar quem controla as verbas', { cong: -3, fn: () => { const ok = rnd(S) < .48; soma(ok ? 7 : -5); return ok ? 'O silêncio do outro lado durou seis segundos. Depois veio um “claro, claro”.' : 'A ligação estava no viva-voz. O Congresso inteiro ouviu.'; } }, `Se der certo: ${v(7)}. Se der errado, perde votos`],
    ['Deixar cada um votar como quiser', { cap: 2, i: { lib: .3 } }, 'Sem favores e sem ameaças']] };
};
EXTRA.dia.push(S => {
  if (S.dec.length) return; for (const t of S.g.tram) if (t.d - S.dia === 6 && !t.vsp && G.temCongresso(S)) { const p = G.previsaoVoto(S, t), T = G.cadeiras(S); if (Math.abs(p.tot - p.prec) > T * .1 || T < 12) continue; t.vsp = 1; S.dec.push({ k: 'vesp', a: {}, i: t.id, q: Math.floor(rnd(S) * PEDE.length), n: nomeNovo(D.p[S.eu], () => rnd(S), [S.g.perfil.nome]) }); return; }
});
