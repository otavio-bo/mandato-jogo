// Mapa em canvas: desenho, zoom, toque, tropas em marcha e batalhas.
import * as M from './motor.js'; import { parceiros } from './economia.js'; import { U, $, cl, big, calmo, corDe } from './estado.js'; import { pintaRelevo, GRADE } from './relevo.js';
export let geo = []; let neutro, terra, arte = null, aoTocar = () => { }; const cv = $('cv'), cx = cv.getContext('2d'), fundo = document.createElement('canvas'), fx = fundo.getContext('2d');
export const MODOS = { pol: 'Político', per: 'Perigo', rel: 'Relações', com: 'Comércio', ric: 'Riqueza' };
const MARES = [['Oceano Atlântico', 855, 805, 0], ['Oceano Pacífico', 235, 620, 0], ['Oceano Índico', 1370, 730, 0], ['Oceano Pacífico', 1880, 520, 0], ['Oceano Ártico', 958, 80, 0], ['Oceano Atlântico', 700, 455, 1]]; // o último só aparece de perto
export const COM = ['#e7e4d8', '#cfe0c4', '#94c3a2', '#4c9a83', '#176057']; let rotas = null, rotasDia = -99;
function parceria() { const S = U.S; if (!rotas || rotasDia !== S.dia || rotas.eu !== S.eu) { const q = parceiros(S), f = {}; for (const [j, v] of q.l) f[j] = v; rotas = { eu: S.eu, f, l: q.l.filter(([j]) => M.vivo(S, j)).sort((a, b) => b[1] - a[1]).slice(0, 10) }; rotasDia = S.dia; } return rotas; }
export const PER = ['#ece7dc', '#eebfa6', '#e58c70', '#cf4f3b', '#96140c'], REL = ['#a3190f', '#dd8370', '#dad9d1', '#7fa6dc', '#1b4fa8'], RIC = ['#efe9d3', '#d3dcae', '#9cc08c', '#55977a', '#1d6460'];
let W = 0, H = 0, R = 1, sujo = true, alvo = null; const vis = { x: 760, y: 560, k: .1 };
const px = (x, y) => [(x - vis.x) * vis.k + W / 2, (y - vis.y) * vis.k + H / 2], mundo = (x, y) => [(x - W / 2) / vis.k + vis.x, (y - H / 2) / vis.k + vis.y], kMin = () => Math.max(W / 2000, H / 1300) * .98;
export const suja = () => { sujo = true; }, altura = () => H;
function limita() { vis.k = cl(vis.k, kMin(), 40); const mw = W / 2 / vis.k, mh = H / 2 / vis.k; vis.x = mw >= 1000 ? 1000 : cl(vis.x, mw - 60, 2060 - mw); vis.y = mh >= 520 ? 500 : cl(vis.y, mh - 40, 1060 - mh); sujo = true; }
const TONS = ['#ead9a2', '#c6dca0', '#f0bf90', '#aed3bd', '#ebe4cf', '#d7b78f', '#d6df8e', '#f3d3b0'], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mistura = (a, b, f) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * f).toString(16).padStart(2, '0')).join('');
export const corEu = () => corDe(U.S ? U.S.g.perfil : U.novo), corAli = () => mistura(corEu(), '#ffffff', .52), corIni = () => ['vermelho', 'vinho', 'laranja'].includes((U.S ? U.S.g.perfil : U.novo)?.cor) ? '#26211f' : '#cf3a2c';
const escura = h => { const [r, g, b] = rgb(h); return r * .3 + g * .59 + b * .11 < 125; };
function cor(t) {
  const S = U.S, d = S ? S.t[t].dono : t, eu = S ? S.eu : -1;
  if (U.modo === 'ric' && S) { const v = S.t[t].pib / Math.max(1, S.t[t].pop); return RIC[v < 1800 ? 0 : v < 5500 ? 1 : v < 15000 ? 2 : v < 40000 ? 3 : 4]; }
  if (S && U.modo === 'com') { if (d === eu) return corEu(); if (M.guerra(S, eu, d) || M.sancao(S, eu, d) || M.sancao(S, d, eu)) return '#d98a78'; const v = parceria().f[d] || 0; return COM[v > .1 ? 4 : v > .04 ? 3 : v > .015 ? 2 : v > .004 ? 1 : 0]; }
  if (S && U.modo === 'per') return d === eu ? corEu() : PER[Math.min(4, Math.floor(M.perigo(S, d) / 20))]; if (S && U.modo === 'rel') return d === eu ? '#13201f' : REL[cl(Math.floor((M.rel(S, eu, d) + 100) / 40), 0, 4)];
  if (d === eu || (!S && t === U.sel)) return corEu(); if (S && M.guerra(S, eu, d)) return corIni(); if (S && M.aliado(S, eu, d)) return corAli(); return TONS[(d * 5 + (d >> 3)) % 8];
}
export { mistura };
export function pinta() {
  const c = fx, S = U.S, sel = U.sel, eu = corEu(), pol = !S || U.modo === 'pol', k = vis.k; c.setTransform(R, 0, 0, R, 0, 0); c.imageSmoothingQuality = 'high';
  const g = c.createRadialGradient(W * .5, H * .42, 0, W * .5, H * .5, Math.hypot(W, H) * .62); g.addColorStop(0, '#1a7290'); g.addColorStop(.55, '#11506f'); g.addColorStop(1, '#0a2f4a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.setTransform(R * k, 0, 0, R * k, R * (W / 2 - vis.x * k), R * (H / 2 - vis.y * k)); c.lineJoin = 'round'; const rel = arte && U.pref.mapa; if (rel) c.drawImage(arte.mar, 0, 0, 2000, 1040);
  c.strokeStyle = 'rgba(210,240,250,.075)'; c.lineWidth = 1 / k; c.beginPath(); for (const x of GRADE.x) { c.moveTo(x, -200); c.lineTo(x, 1240); } for (const y of GRADE.y) { c.moveTo(-200, y); c.lineTo(2200, y); } c.stroke();
  c.strokeStyle = 'rgba(196,240,240,.5)'; c.lineWidth = 3 / k; c.stroke(terra);
  const meus = [], outros = []; c.fillStyle = '#b3bcae'; c.fill(neutro); geo.forEach((p, i) => { if (!p.d) return; const q = cor(i); if (pol && q === eu) meus.push(p); else if (pol && !TONS.includes(q)) outros.push([p, q]); else { c.fillStyle = q; c.fill(p.d); } });
  if (rel && pol) { c.globalAlpha = .66; c.drawImage(arte.chao, 0, 0, 2000, 1040); c.globalAlpha = 1; }
  for (const [p, q] of outros) { c.fillStyle = q; c.globalAlpha = .9; c.fill(p.d); c.globalAlpha = 1; }
  if (meus.length) { c.strokeStyle = mistura(eu, '#ffffff', .6); for (const [l, o] of [[15, .16], [9, .24], [5, .4]]) { c.globalAlpha = o; c.lineWidth = l / k; for (const p of meus) c.stroke(p.d); } c.globalAlpha = 1; c.fillStyle = eu; for (const p of meus) c.fill(p.d); }
  if (rel) { c.globalAlpha = (pol ? 1 : .7) * cl(1.2 - k * .12, .5, 1); c.drawImage(arte.sombra, 0, 0, 2000, 1040); c.globalAlpha = 1; }
  c.strokeStyle = 'rgba(42,34,30,.55)'; c.lineWidth = .9 / k; for (const p of geo) if (p.d) c.stroke(p.d);
  if (S) for (const k in S.bat) { // território disputado: listras do exército que avança
    const p = geo[k], b = S.bat[k]; if (!p.d || p.w * vis.k < 14) continue; const i = +Object.entries(b.l).sort((q, w) => w[1] - q[1])[0]?.[0], passo = 7 / vis.k, w = p.w * 1.1; if (!Number.isFinite(i)) continue; c.save(); c.clip(p.d); c.strokeStyle = i === S.eu ? corEu() : S.t[k].dono === S.eu ? corIni() : '#8a2a1e'; c.globalAlpha = .75; c.lineWidth = passo * cl(.12 + b.av / 130, .12, .85); c.beginPath(); for (let q = -w * 2; q < w * 2; q += passo) { c.moveTo(p.x + q, p.y - w); c.lineTo(p.x + q - w * .8, p.y + w); } c.stroke(); c.restore();
  }
  if (S) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6 / vis.k; for (const t of S.n[S.eu].ts) if (geo[t].d) c.stroke(geo[t].d); } if (geo[sel]?.d) { c.strokeStyle = 'rgba(12,22,28,.55)'; c.lineWidth = 6 / vis.k; c.stroke(geo[sel].d); c.strokeStyle = '#fff'; c.lineWidth = 2.6 / vis.k; c.stroke(geo[sel].d); }
  c.setTransform(R, 0, 0, R, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(206,238,246,.62)'; if (vis.k > .42) for (const [n, x, y, so] of MARES) { if (so && vis.k < 1.6) continue; const [a, b] = px(x, y), t = cl(15 * vis.k, 11, 24); c.font = `italic 500 ${t}px "Libre Franklin",sans-serif`; const [p, q] = n.split(' '); c.fillText(p, a, b - t * .62); c.fillText(q, a, b + t * .62); }
  const caixas = [], livre = (x, y, w, h) => { if (x + w < 0 || y + h < 0 || x > W || y > H) return false; for (const b of caixas) if (x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]) return false; caixas.push([x, y, w, h]); return true; };
  const peso = i => (i === sel ? 1e9 : 0) + (S && S.t[i].dono === S.eu ? 1e8 : 0) + (S && M.guerra(S, S.eu, S.t[i].dono) ? 1e7 : 0) + geo[i].w * 1e3 + (S ? S.t[i].g / 100 : 0);
  for (const i of geo.map((_, i) => i).sort((a, b) => peso(b) - peso(a))) {
    const p = geo[i], [x, y] = px(p.x, p.y), larg = p.w * vis.k, meu = S && S.t[i].dono === S.eu, chave = i === sel || meu, k = cor(i);
    if (larg < 5) { c.fillStyle = k; c.strokeStyle = i === sel ? '#fff' : 'rgba(20,35,35,.7)'; c.lineWidth = i === sel ? 2 : 1; c.beginPath(); c.arc(x, y, i === sel ? 5 : 3, 0, 7); c.fill(); c.stroke(); }
    if (larg < 26 && !chave) continue; const tam = cl(larg / 9, 11, 19); c.font = `600 ${tam}px "Libre Franklin",sans-serif`; const tw = c.measureText(p.n).width, cabe = tw < larg * .95, mostra = S && !['ric', 'com'].includes(U.modo), n = mostra ? big(S.t[i].g) : ''; c.font = '700 12px "Libre Franklin",sans-serif'; const nw = c.measureText(n).width + 12;
    if (cabe && livre(x - tw / 2, y - tam * .6 - (mostra ? 9 : 0), tw, tam * 1.1)) { c.font = `600 ${tam}px "Libre Franklin",sans-serif`; const esc = escura(k); c.lineWidth = 3; c.strokeStyle = esc ? 'rgba(10,20,28,.42)' : 'rgba(255,252,240,.62)'; c.strokeText(p.n, x, y - (mostra ? 9 : 0)); c.fillStyle = esc ? '#fff' : '#1d2422'; c.fillText(p.n, x, y - (mostra ? 9 : 0)); } else if (!mostra || (!chave && larg < 34)) continue;
    if (mostra && (S.t[i].g > 0 || chave) && livre(x - nw / 2, y + 3, nw, 17)) { c.fillStyle = meu ? '#fff' : 'rgba(17,28,34,.84)'; c.beginPath(); c.roundRect(x - nw / 2, y + 3, nw, 17, 8.5); c.fill(); c.font = '700 12px "Libre Franklin",sans-serif'; c.fillStyle = meu ? corEu() : '#fff'; c.fillText(n, x, y + 12); }
  } sujo = false;
}
function tropas(t) {
  const S = U.S; cx.setTransform(R, 0, 0, R, 0, 0); cx.textAlign = 'center'; cx.textBaseline = 'middle'; const pos = S.dia + (U.rodando ? U.fracao : 0), postos = [], conta = m => m.i === S.eu || S.t[m.a].dono === S.eu;
  for (const m of [...S.mov].sort((a, b) => conta(b) - conta(a) || b.n - a.n)) { // o que envolve você vem primeiro e sempre com número
    const a = geo[m.o], b = geo[m.a], f = cl((pos - m.d0) / Math.max(1, m.d1 - m.d0), 0, 1), [ax, ay] = px(a.x, a.y), [bx, by] = px(b.x, b.y), mx = (ax + bx) / 2, my = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * .18, meu = m.i === S.eu, contra = S.t[m.a].dono === S.eu && !meu; if (!meu && !contra && Math.hypot(bx - ax, by - ay) < 14) continue; const c = meu ? corEu() : contra ? corIni() : '#13201f';
    cx.beginPath(); cx.moveTo(ax, ay); cx.quadraticCurveTo(mx, my, bx, by); if (meu || contra) { cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 5.5; cx.stroke(); } cx.strokeStyle = c; cx.lineWidth = meu || contra ? 3 : 1.3; cx.setLineDash([8, 5]); cx.stroke(); cx.setLineDash([]); const x = (1 - f) ** 2 * ax + 2 * (1 - f) * f * mx + f * f * bx, y = (1 - f) ** 2 * ay + 2 * (1 - f) * f * my + f * f * by, n = big(m.n); cx.font = '700 12px "Libre Franklin",sans-serif'; const w = cx.measureText(n).width + 14, aperto = !meu && !contra && (Math.hypot(bx - ax, by - ay) < 60 || postos.some(p => Math.abs(p[0] - x) < (p[2] + w) / 2 && Math.abs(p[1] - y) < 21));
    cx.fillStyle = c; cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.beginPath(); if (aperto) { cx.arc(x, y, 4, 0, 7); cx.fill(); cx.stroke(); continue; } postos.push([x, y, w]); cx.roundRect(x - w / 2, y - 10, w, 20, 4); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.fillText(n, x, y + 1);
  }
  for (const k in S.bat) { const b = S.bat[k], [x, y0] = px(geo[k].x, geo[k].y), y = y0 - 34, r = 12 + (calmo ? 0 : Math.sin(t / 260) * 2); cx.lineWidth = 5; cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.beginPath(); cx.arc(x, y - 1, r, 0, 7); cx.stroke(); cx.strokeStyle = '#c1271b'; cx.beginPath(); cx.arc(x, y - 1, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.02, b.av / 100)); cx.stroke(); }
}
function comercio(t) { // navios indo e vindo entre você e os maiores parceiros
  const S = U.S, casa = S.t[S.eu].dono === S.eu ? S.eu : S.n[S.eu].ts[0]; if (casa == null) return; cx.setTransform(R, 0, 0, R, 0, 0); cx.textAlign = 'center'; cx.textBaseline = 'middle'; const [ax, ay] = px(geo[casa].x, geo[casa].y), rot = [];
  parceria().l.forEach(([j, v], k) => {
    const [bx, by] = px(geo[j].x, geo[j].y), dist = Math.hypot(bx - ax, by - ay); if (dist < 8) return; const mx = (ax + bx) / 2, my = (ay + by) / 2 - dist * .2; cx.strokeStyle = 'rgba(255,255,255,.82)'; cx.lineWidth = cl(1 + v * 26, 1.2, 8); cx.beginPath(); cx.moveTo(ax, ay); cx.quadraticCurveTo(mx, my, bx, by); cx.stroke(); cx.strokeStyle = '#176057'; cx.lineWidth = cl(v * 26 - .6, .6, 6.2); cx.stroke();
    for (let q = 0; q < 2; q++) { const f = calmo ? .3 + q * .4 : ((t / (5200 + dist * 9) + k * .13 + q * .5) % 1), g = q ? 1 - f : f, x = (1 - g) ** 2 * ax + 2 * (1 - g) * g * mx + g * g * bx, y = (1 - g) ** 2 * ay + 2 * (1 - g) * g * my + g * g * by; cx.fillStyle = '#fff'; cx.strokeStyle = '#13201f'; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(x, y, 3.6, 0, 7); cx.fill(); cx.stroke(); } rot.push([bx, by, `${M.nome(j)} ${Math.round(v * 100)}%`]);
  });
  cx.font = '700 12px "Libre Franklin",sans-serif'; const cx_ = []; for (const [x, y, s] of rot) { const w = cx.measureText(s).width + 12; if (cx_.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - y) < 20)) continue; cx_.push([x, y, w]); cx.fillStyle = 'rgba(19,32,31,.9)'; cx.beginPath(); cx.roundRect(x - w / 2, y - 10, w, 20, 3); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(s, x, y + 1); }
}
let quando = 0; // o movimento depende do tempo, não do número de quadros: aparelho lento chega junto
function quadro(t) { const passou = Math.min(1500, t - quando); quando = t; if (W && geo.length) { if (alvo) { const f = calmo ? 1 : 1 - Math.pow(.84, Math.max(1, passou) / 16.7); vis.x += (alvo.x - vis.x) * f; vis.y += (alvo.y - vis.y) * f; vis.k += (alvo.k - vis.k) * f; if (Math.abs(alvo.k - vis.k) < .01 * alvo.k && Math.hypot(alvo.x - vis.x, alvo.y - vis.y) * vis.k < 1) alvo = null; limita(); } if (sujo) pinta(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(fundo, 0, 0); if (U.S) U.modo === 'com' ? comercio(t) : tropas(t); } requestAnimationFrame(quadro); }
export function acha(x, y) { let m = -1, md = 11; geo.forEach((p, i) => { if (p.w * vis.k < 12) { const [a, b] = px(p.x, p.y), d = Math.hypot(a - x, b - y); if (d < md) { md = d; m = i; } } }); if (m >= 0) return m; const [a, b] = mundo(x, y); fx.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < geo.length; i++) if (geo[i].d && fx.isPointInPath(geo[i].d, a, b)) return i; return -1; }
export const foca = (i, k) => { alvo = { x: geo[i].x, y: geo[i].y, k: Math.max(kMin(), k ?? cl(Math.min(W, H) * .45 / Math.max(geo[i].w, 6), kMin(), 5)) }; };
export const focaCasa = i => foca(i, cl(Math.min(W, H) * .32 / Math.max(geo[i].w, 14), kMin(), 6));
export const longe = (a, b) => Math.hypot(geo[a].x - geo[b].x, geo[a].y - geo[b].y), largura = i => geo[i].w, cobre = (a, b) => { fx.setTransform(1, 0, 0, 1, 0, 0); return !!geo[a].d && fx.isPointInPath(geo[a].d, geo[b].x, geo[b].y); };
export function focaDois(a, b) { ajusta(); const p = geo[a], q = geo[b]; alvo = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, k: cl(Math.min(W, H) * .45 / Math.max(longe(a, b), 8), kMin(), 12) }; }
export const chega = () => { if (alvo) { Object.assign(vis, alvo); alvo = null; limita(); } };
export function zoom(f, x = W / 2, y = H / 2) { alvo = null; const [a, b] = mundo(x, y); vis.k = cl(vis.k * f, kMin(), 40); const [c, d] = mundo(x, y); vis.x += a - c; vis.y += b - d; limita(); }
const dedos = new Map(); let arrasto = 0, pinca = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); arrasto = dedos.size > 1 ? 99 : 0; pinca = 0; alvo = null; });
cv.addEventListener('pointermove', e => { const a = dedos.get(e.pointerId); if (!a) return; const dx = e.offsetX - a[0], dy = e.offsetY - a[1]; dedos.set(e.pointerId, [e.offsetX, e.offsetY]); arrasto += Math.abs(dx) + Math.abs(dy); if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinca) zoom(d / pinca, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); pinca = d; } else if (arrasto > 5) { vis.x -= dx / vis.k; vis.y -= dy / vis.k; limita(); } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { const tinha = dedos.delete(e.pointerId); pinca = 0; if (n === 'pointerup' && tinha && arrasto <= 5) { const i = acha(e.offsetX, e.offsetY); if (i >= 0) aoTocar(i); } });
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
cv.addEventListener('keydown', e => { const p = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (p) { e.preventDefault(); vis.x += p[0] / vis.k; vis.y += p[1] / vis.k; limita(); } });
function ajusta() { const r = $('mapa').getBoundingClientRect(); if (!r.width || !r.height || r.width === W && r.height === H) return; R = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; for (const c of [cv, fundo]) { c.width = Math.round(W * R); c.height = Math.round(H * R); } limita(); }
const ro = new ResizeObserver(ajusta);
export function iniciaMapa(m, paises, tocar) { neutro = new Path2D(m.neutro); terra = new Path2D(m.neutro + m.p.map(x => x[1]).join('')); geo = m.p.map((x, i) => ({ d: x[1] ? new Path2D(x[1]) : null, x: x[2], y: x[3], w: x[8], n: paises[i].nome })); aoTocar = tocar; ro.observe($('mapa')); requestAnimationFrame(quadro); document.fonts?.ready.then(suja); setTimeout(() => pintaRelevo(terra, Math.min(innerWidth, innerHeight) < 600 ? .75 : 1).then(a => { arte = a; sujo = true; }).catch(e => console.warn('relevo', e)), 60); }
export function pontoDe(i) { const r = cv.getBoundingClientRect(), [x, y] = px(geo[i].x, geo[i].y); return [r.left + x, r.top + y]; }
