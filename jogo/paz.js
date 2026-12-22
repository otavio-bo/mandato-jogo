// Mesa de paz: negociar ponto por ponto o fim da sua guerra, ou ajudar dois países a parar a deles.
// d = { k: 'mesa', p: passo, a: { j }, v: vontade deles de assinar (0 a 100), n: [quem negocia, jeito], c: cláusulas já aceitas }
import * as M from './motor.js'; import * as G from './governo.js'; import { nomeNovo } from './nomes.js'; import './economia.js';
const { D, rnd, noticia, O, o: o_, de, em } = M, { CENA } = G, N = S => S.n[S.eu], cl = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x)), um = (S, l) => l[Math.floor(rnd(S) * l.length)];
const erro = msg => ({ ok: false, msg }), certo = msg => ({ ok: true, msg }), segue = (S, d, x) => { S.dec.unshift({ ...d, a: { ...d.a }, ...x }); return ''; }, sin = v => (v > 0 ? '+' : '−') + Math.abs(Math.round(v));
const JEITO = { // o que pesa mais para quem está do outro lado: terra, dinheiro ou honra
  honra: ['Fala pouco e não perdoa ofensa', { ter: 1, din: .6, hon: 1.6 }], conta: ['Anda com uma calculadora no bolso', { ter: .8, din: 1.6, hon: .6 }],
  mapa: ['Trouxe um mapa antigo, dobrado em oito', { ter: 1.6, din: .8, hon: .8 }], pressa: ['Olha o relógio e quer voltar para casa', { ter: .8, din: .8, hon: .8 }],
};
export const CLAUS = {
  linha: { r: 'ter', n: 'Parar onde as tropas estão', x: 'Cada lado fica com o que ocupa', v: -2, z: 'As tropas ficam onde estão' },
  recuo: { r: 'ter', n: 'Recuar para trás da fronteira', x: 'Os militares não vão gostar', v: 15, g: { mil: -6, baixa: 2 }, z: 'Seus soldados voltam para casa' },
  zona: { r: 'ter', n: 'Exigir uma faixa sem soldados do lado deles', x: 'Eles perdem um terço das tropas', v: -15, g: { mil: 5 }, z: 'Uma faixa sem soldados do lado deles', f: (S, j) => { for (const t of S.n[j].ts) S.t[t].g = Math.round(S.t[t].g * .66); } },
  paga: { r: 'din', n: 'Pagar a reconstrução das cidades deles', x: 'Custa 1,5% do que o país produz no ano', v: 17, pib: -1.5, g: { media: -3, emp: -2 }, z: 'Você paga a reconstrução' },
  cada: { r: 'din', n: 'Cada um conserta o que é seu', x: 'Ninguém paga ninguém', v: -1, z: 'Cada lado paga a própria reconstrução' },
  cobra: { r: 'din', n: 'Exigir uma indenização', x: 'Eles pagam 3% do que produzem no ano', v: -18, g: { media: 3 }, z: 'Eles pagam uma indenização', f: (S, j) => { const v = M.pibDe(S, j) * .03; N(S).din += v; S.n[j].din -= v; } },
  presos: { r: 'hon', n: 'Trocar todos os prisioneiros', x: 'As famílias esperam no aeroporto', v: 8, g: { baixa: 3, mil: 3 }, z: 'Todos os prisioneiros voltam' },
  portas: { r: 'hon', n: 'Reabrir o comércio no mesmo dia', x: 'As duas economias ganham', v: 6, g: { emp: 4, mil: -2 }, z: 'O comércio reabre', f: (S, j) => { S.g.reabre = [...(S.g.reabre || []), j]; } },
  culpa: { r: 'hon', n: 'Exigir um pedido de desculpas', x: 'O povo quer ouvir isso', v: -14, g: { mil: 5, media: 3, campo: 2 }, z: 'Eles pedem desculpas em público' },
};
const peso = (d, k) => Math.round(CLAUS[k].v * JEITO[d.n[1]][1][CLAUS[k].r]), nivel = v => v >= 70 ? 'Quase certa' : v >= 50 ? 'Boa' : v >= 30 ? 'Fraca' : 'Muito fraca';
const vontade = d => ['Vontade deles de assinar', `${nivel(d.v)}, ${Math.round(d.v)}%`, d.v >= 50 ? 'pos' : 'neg'], quem = d => [d.n[0], `Do lado ${de(d.a.j)}. ${JEITO[d.n[1]][0]}`];
export function animo(S, j) { // de onde a conversa começa
  const g = S.gue.find(x => (x.a === S.eu && x.b === j) || (x.b === S.eu && x.a === j)); if (!g) return 0; const f = M.poder(S, S.eu) / Math.max(1, M.poder(S, j));
  return Math.round(cl(24 + Math.min(30, (S.dia - g.d) / 9) + S.n[j].wx * .55 + cl(Math.log2(f) * 7, -14, 20) + (M.querPaz(S, j, S.eu) ? 12 : 0) + (G.comp(S, 'rel') - 3) * 3, 8, 82));
}
export function abrirMesa(S, j) {
  if (!M.guerra(S, S.eu, j)) return erro('Vocês não estão em guerra.'); const f = M.falta(S, 'mesa' + j); if (f) return erro(`Eles só voltam a conversar em ${f} dias.`); if (S.g.cap < 4) return erro('Falta capital político. São precisos 4.');
  S.g.cap -= 4; M.espera(S, 'mesa' + j, 50); S.dec.push({ k: 'mesa', p: 'onde', a: { j }, v: animo(S, j), n: [nomeNovo(D.p[j], () => rnd(S), []), um(S, Object.keys(JEITO))], c: [] }); return certo('Eles aceitaram conversar.');
}
const casa = (S, j) => [...Array(D.N).keys()].filter(k => k !== S.eu && k !== j && M.vivo(S, k) && !M.guerra(S, k, S.eu) && !M.guerra(S, k, j)).sort((a, b) => M.rel(S, b, S.eu) + M.rel(S, b, j) - M.rel(S, a, S.eu) - M.rel(S, a, j))[0];
const RODADA = { // três rodadas, sempre nesta ordem
  terra: ['Quem fica com a terra?', d => d.n[1] === 'mapa' ? 'O mapa é aberto sobre a mesa. Tem uma mancha de café bem em cima da fronteira.' : 'Dois mapas na parede, com duas linhas diferentes. A sala inteira olha para o espaço entre elas.', ['linha', 'recuo', 'zona'], 'conta', 'def'],
  conta: ['Quem paga a conta?', () => 'Pontes, escolas, trilhos. Alguém somou tudo numa folha, e ninguém quis ler o número em voz alta.', ['cada', 'paga', 'cobra'], 'gesto', 'faz'],
  gesto: ['Um gesto antes da assinatura', () => 'Falta pouco. As duas equipes pedem alguma coisa para mostrar em casa.', ['presos', 'portas', 'culpa'], 'assina', 'rel'],
};
CENA.mesa = (S, d) => {
  const j = d.a.j, g = S.g, cena = `Mesa de paz com ${o_(j)}`; if (d.p !== 'fim' && !M.guerra(S, S.eu, j)) return { cena, t: 'A guerra já acabou', x: 'A mesa ficou vazia antes da primeira reunião. Ainda bem.', o: [['Seguir', { cap: 2 }, 'O trabalho continua']] };
  const vai = (p, v, x) => ({ fn: () => { segue(S, d, { p, v: cl(d.v + v, 3, 97), ...x }); return ''; } });
  if (d.p === 'onde') { const k = casa(S, j); return { cena, quem: quem(d), t: 'Onde será a conversa?', x: `${d.n[0]} aceitou sentar com você. Falta escolher a sala, e até isso é um recado.`, tab: [vontade(d)], m: 'rel', rec: 0, o: [
    [k == null ? 'Num navio em alto-mar' : `Num hotel ${em(k)}`, { ...vai('terra', 4) }, 'Lugar neutro. Vontade +4'], [`Na capital ${de(j)}`, { ...vai('terra', 11), g: { mil: -4, media: -1 } }, 'Eles veem como respeito. Vontade +11'], ['No seu palácio', { ...vai('terra', -8), g: { mil: 3, media: 2 } }, 'Eles veem como derrota. Vontade −8'],
    ['Em segredo, sem avisar ninguém', { fn: () => { const vaza = rnd(S) < .35; if (vaza) G.mexe(S, { media: -4, mil: -4 }); segue(S, d, { p: 'terra', v: cl(d.v + (vaza ? 2 : 9), 3, 97) }); return vaza ? 'Um garçom reconheceu você. A foto saiu antes da sobremesa.' : 'Ninguém soube. Sem câmeras, todos falaram mais baixo.'; } }, 'Vontade +9, com risco de vazar']] }; }
  if (RODADA[d.p]) { const [t, x, ks, prox, m] = RODADA[d.p]; return { cena, quem: quem(d), t, x: x(d), tab: [vontade(d)], m, rec: d.v > 62 ? 2 : d.v < 40 ? 1 : 0, o: ks.map(k => { const C = CLAUS[k], v = peso(d, k); return [C.n, { ...vai(prox, v, { c: [...d.c, k] }) }, [C.x, v && `Vontade ${sin(v)}`].filter(Boolean).join('. ')]; }) }; }
  if (d.p === 'assina') return { cena, quem: quem(d), t: d.ced ? 'Agora é sim ou não' : 'O papel está na mesa', x: d.v >= 60 ? `${d.n[0]} leu tudo duas vezes e pediu uma caneta emprestada.` : d.v >= 35 ? `${d.n[0]} leu tudo, tirou os óculos e ficou olhando pela janela.` : `${d.n[0]} empurrou o papel de volta com um dedo só.`, tab: [...d.c.map((k, i) => [['Terra', 'Dinheiro', 'Gesto'][i], CLAUS[k].z, '']), vontade(d)], m: 'rel', rec: d.v >= 50 || d.ced ? 0 : 1, o: [
    ['Levar para a assinatura', { fn: () => assina(S, d) }, `${Math.round(d.v)}% de chance de paz hoje`], ...(d.ced ? [] : [['Ceder mais um pouco', { ...vai('assina', 14, { ced: 1 }), cap: -5, g: { mil: -3 } }, 'Vontade +14']]),
    ['Levantar da mesa', { g: { mil: 3 }, wx: 3, fn: () => { M.mudaRel(S, S.eu, j, -3); return 'Você fechou a pasta e saiu. No corredor, ninguém disse nada. A guerra continua.'; } }, 'A guerra continua']] };
  return { cena, quem: quem(d), t: 'Duas assinaturas', x: `A caneta falhou na primeira letra, e alguém riu. Foi a primeira risada entre os dois países em muito tempo. A guerra contra ${o_(j)} acabou.`, tab: d.c.map((k, i) => [['Terra', 'Dinheiro', 'Gesto'][i], CLAUS[k].z, '']), o: [['Apertar as mãos', { a: 1.5, cap: 6 }, 'As câmeras esperam há três horas'], ['Pedir um minuto de silêncio', { g: { mil: 4, baixa: 3, jovens: 2 }, mundo: 1 }, 'Pelos mortos dos dois lados']] };
};
function assina(S, d) {
  const j = d.a.j, g = S.g; if (rnd(S) * 100 >= d.v) { N(S).wx = cl(N(S).wx + 2); noticia(S, `A conferência de paz com ${o_(j)} termina sem acordo.`, 'eu', 1); return `${d.n[0]} pediu desculpas a você, não ao país, e foi embora. Eles não assinaram. Dá para tentar de novo em ${M.falta(S, 'mesa' + j)} dias.`; }
  for (const k of d.c) { const C = CLAUS[k]; if (C.pib) N(S).din += C.pib * G.pib(S) / 100; if (C.g) G.mexe(S, C.g); C.f?.(S, j); }
  M.paz(S, S.eu, j); M.mudaRel(S, S.eu, j, d.c.includes('culpa') || d.c.includes('cobra') ? 6 : 16); if (g.reabre?.includes(j)) { if (!M.comercio(S, S.eu, j)) M.acordo(S, S.eu, j); if (!M.comercio(S, S.eu, j)) M.mudaRel(S, S.eu, j, 6); g.reabre = g.reabre.filter(x => x !== j); }
  g.mesas = (g.mesas || 0) + 1; g.feitos.push({ d: S.dia, t: `Paz com ${o_(j)}, assinada à mesa` }); segue(S, d, { p: 'fim' }); return '';
}

// ---------- você no meio da guerra dos outros ----------
CENA.medi = (S, d) => {
  d.v ??= Math.round(cl(34 + (M.rel(S, S.eu, d.a.j) + M.rel(S, S.eu, d.a.z)) * .16 + (G.comp(S, 'rel') - 3) * 4, 12, 66)); const { j, z } = d.a, cena = 'Você no meio', dois = `${O(j)} e ${o_(z)}`, medo = v => ['Chance de acordo', `${nivel(v)}, ${Math.round(v)}%`, v >= 50 ? 'pos' : 'neg'], pos = (n, v, ef, x) => [n, { ...ef, fn: () => { segue(S, d, { p: d.p === 'sala' ? 'noite' : 'fim', v: cl(d.v + v, 3, 96), q: Math.floor(rnd(S) * 3) }); return ''; } }, `${x}. Chance ${sin(v)}`];
  if (!M.vivo(S, z) || !M.guerra(S, j, z)) return { cena, t: 'Eles se resolveram sozinhos', x: `${dois} não estão mais em guerra. A sala já estava pronta, com flores e tudo.`, o: [['Mandar as flores para um hospital', { g: { baixa: 1 }, cap: 1 }]] };
  if (d.p === 'sala') return { cena, t: 'Duas portas para a mesma sala', x: `${dois} chegaram com dez minutos de diferença e não se olham. Quem fala primeiro é você.`, tab: [medo(d.v)], m: 'rel', rec: 1, o: [
    ['Pôr todos na mesma mesa', { fn: () => { const bom = rnd(S) < .55; segue(S, d, { p: 'noite', v: cl(d.v + (bom ? 15 : -7), 3, 96), q: Math.floor(rnd(S) * 3) }); return bom ? 'Um deles perguntou pela família do outro. O gelo quebrou ali.' : 'Uma cadeira virou no terceiro minuto. A segurança entrou e saiu.'; } }, 'Pode acabar em abraço ou em cadeira virada'], pos('Conversar com cada lado em salas separadas', 8, { v: { est: 3 } }, 'Lento e seguro'), pos('Mostrar as fotos das cidades destruídas', 5, { r: -2, rz: -2, mundo: .5 }, 'Ninguém consegue comer depois')] };
  if (d.p === 'noite') { const Q = [
    ['Uma mala no corredor', `São duas da manhã. A equipe ${de(j)} fez as malas e chamou o carro.`, [['Descer de pijama e pedir mais uma hora', 11, { v: { est: 4 }, g: { media: 1 } }, 'A foto vai rodar o mundo'], ['Avisar que a imprensa está na porta', 6, { r: -4 }, 'Sair agora pega mal'], ['Deixar ir e ligar de manhã', -5, { v: { est: -2 } }, 'Você dorme']]],
    ['Um ataque no meio da conversa', `Durante o café, chega a notícia: um míssil ${de(z)} caiu num mercado. A sala ficou muda.`, [['Pedir uma trégua de três dias já', 9, { mundo: 1, cap: -2 }, 'Exige pulso'], ['Oferecer hospitais e remédios seus', 7, { pib: -.02, g: { baixa: 1 } }, 'Custa dinheiro e ajuda muito'], ['Condenar quem atirou', -4, { rz: -8, g: { jovens: 2 } }, 'É justo e atrapalha']]],
    ['Sobrou uma palavra', 'Quarenta páginas prontas. A briga agora é se está escrito “retirada” ou “saída”.', [['Sugerir “volta para casa”', 12, { cap: 1 }, 'Ninguém é contra voltar para casa'], ['Usar uma palavra em cada língua', 6, {}, 'Um truque antigo'], ['Mandar os dois decidirem', -7, { v: { est: -2 } }, 'Eles discutem há dezenove horas']]],
  ][(d.q || 0) % 3]; return { cena, t: Q[0], x: Q[1], tab: [medo(d.v)], m: 'rel', rec: 0, o: Q[2].map(([n, v, ef, x]) => pos(n, v, ef, x)) }; }
  return { cena, t: 'A última página', x: `${dois} leram o texto final. Ninguém sorri, mas ninguém levantou.`, tab: [medo(d.v)], m: 'rel', rec: d.v >= 45 ? 0 : 1, o: [
    ['Pôr as canetas na mesa', { fn: () => { if (rnd(S) * 100 < d.v) { M.paz(S, j, z); G.mexe(S, G.todos(3)); S.g.cap = cl(S.g.cap + 9); for (let k = 0; k < D.N; k++) M.mudaRel(S, S.eu, k, 3); M.mudaRel(S, S.eu, j, 8); M.mudaRel(S, S.eu, z, 8); S.g.medi = (S.g.medi || 0) + 1; S.g.feitos.push({ d: S.dia, t: `Paz entre ${o_(j)} e ${o_(z)}, com a sua ajuda` }); return 'Eles assinaram a paz na sua mesa. O mundo aplaudiu.'; } M.mudaRel(S, S.eu, j, 2); M.mudaRel(S, S.eu, z, 2); return 'As conversas fracassaram na última linha. Os dois agradeceram e voltaram para a guerra.'; } }, `${Math.round(d.v)}% de chance de paz`],
    ['Propor só uma trégua de feriado', { mundo: 1, r: 3, rz: 3, fn: () => 'Por quatro dias, ninguém atirou. As crianças foram à escola na terça e na quarta.' }, 'Garantido, mas a guerra volta']] };
};
