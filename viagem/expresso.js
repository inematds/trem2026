/* Expresso 2027: a retrospectiva do membro como viagem de trem. Nada sai do navegador. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const Q = new URLSearchParams(location.search), RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = n => Math.round(n).toLocaleString('pt-BR'), lim = (a, b, c) => Math.max(a, Math.min(b, c));
const C = {cereja:'#E32D32', pinho:'#006148', mar:'#2446D8', ouro:'#FFBF24', papel:'#FFF1D6', tinta:'#141833'};
const VAG = [['telegram','TELEGRAM','#229ED9','#1577a8'],['lives','LIVES',C.cereja,'#a81b20'],['videos','VÍDEOS',C.ouro,'#c98a00'],['cursos','CURSOS','#12936b',C.pinho],['projetos','PROJETOS',C.mar,'#172f9c']];

/* ---------- dados da pessoa ---------- */
// dados da pessoa: ?nome=&entrada= na URL, ou window.PESSOA embutido pelo montar.py (arquivo único de um membro)
const P = window.PESSOA || {}, ENTRADA = Q.get('entrada') || P.entrada || '';
const NOME = (Q.get('nome') || P.nome || 'Paula').slice(0, 32);
const EXEMPLO = !/^\d{4}-(0[1-9]|1[0-2])$/.test(ENTRADA);
let ent = EXEMPLO ? '2024-11' : ENTRADA;
let i0 = MESES.findIndex(m => m.m >= ent); if (i0 < 0) i0 = MESES.length - 1;
const CAM = MESES.slice(i0), N = CAM.length, HOJE = MESES.at(-1).acum;
const ZERO = {telegram:0, lives:0, videos:0, topicos:0, cursos:0, projetos:0}, ANTES = i0 ? MESES[i0 - 1].acum : ZERO;
const PTS = [ANTES, ...CAM.map(m => m.acum)];           // PTS[i] = total ao fim do mês i-1
const DELTA = k => HOJE[k] - ANTES[k];
const val = (k, s) => { s = lim(0, N, s); const i = Math.min(N - 1, Math.floor(s)); return PTS[i][k] + (PTS[i + 1][k] - PTS[i][k]) * (s - i); };
const alt = p => { let t = 0; for (let j = -2; j <= 2; j++) t += val('topicos', p + j * .22); return (t / 5 - ANTES.topicos) / Math.max(1, DELTA('topicos')) * N; };
// palavra do mês: estreia de uma categoria manda por 2 meses; depois, quem mais cresceu em relação ao próprio total
const estreia = {}; VAG.forEach(([k]) => { estreia[k] = ANTES[k] ? -9 : CAM.findIndex(m => m.n[k] > 0); });
const FOCO = CAM.map((m, i) => {
  const e = VAG.filter(([k]) => estreia[k] >= 0 && (i === estreia[k] || i === estreia[k] + 1)).sort((a, b) => estreia[b[0]] - estreia[a[0]])[0];
  if (e) return e[0];
  return VAG.map(([k]) => [k, DELTA(k) ? m.n[k] / DELTA(k) : 0]).sort((a, b) => b[1] - a[1])[0][0];
});
const eu = {nome: NOME, interesses: [], cidade: '', prof: '', foto: null, al: ''};

$$('.nome').forEach(e => e.textContent = NOME); $('#cNome').value = NOME; if (P.cidade) $('#cidade').value = P.cidade.slice(0, 40);
$('#mesEmb').textContent = CAM[0].nome; $('#estNome').textContent = CAM.at(-1).nome; $('#selo').hidden = !EXEMPLO; $('#nFaisca').textContent = fmt(DELTA('topicos'));

/* ---------- som (só depois do toque) ---------- */
let ac = null, som = false;
// trilhas (Suno via Kie, 17/12/2026): uma por momento, com troca suave; a da virada pula para o ponto alto na contagem
const MUSICA = {viagem: 'musica/viagem.mp3', chegada: 'musica/chegada.mp3', virada: 'musica/virada.mp3', futuro: 'musica/futuro.mp3'}, ALTO_VIRADA = 48, VOL = .55;
const AUD = {}; let faixa = null;
const trilhaDe = n => ['embarque', 't1', 'p1', 't2', 'p2', 'p3', 't3'].includes(n) ? 'viagem' : (n === 'chegada' || n === 'juntos' || n.startsWith('total-')) ? 'chegada' : (n === 'tunel' || n === 'virada') ? 'virada' : 'futuro';
function rampa(a, alvo, ms, fim) { const meu = a._r = (a._r || 0) + 1, v0 = a.volume, t0 = performance.now(); (function f() { if (a._r !== meu) return; const p = Math.min(1, (performance.now() - t0) / ms); a.volume = v0 + (alvo - v0) * p; if (p < 1) requestAnimationFrame(f); else if (fim) fim(); })(); }
function musica(id, aos) {
  if (id) faixa = id; if (!som || !faixa) return;
  for (const [k, a] of Object.entries(AUD)) if (k !== faixa && !a.paused) rampa(a, 0, 1200, () => a.pause());
  const a = AUD[faixa] || (AUD[faixa] = Object.assign(new Audio(MUSICA[faixa]), {loop: true, volume: 0, preload: 'auto'}));
  if (aos !== undefined) { a.volume = 0; try { a.currentTime = aos; } catch {} }
  if (a.paused) a.play().catch(() => {}); rampa(a, faixa === 'futuro' ? VOL * .5 : VOL, aos !== undefined ? 300 : 1200);
}
const ligaSom = v => { som = v; if (!v) Object.values(AUD).forEach(a => a.pause()); else musica(); if (v && !ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac) v ? ac.resume() : ac.suspend(); $('#som').textContent = v ? 'Som: sim' : 'Som: não'; $('#som').setAttribute('aria-pressed', v); };
function nota(f, d = .2, tipo = 'triangle', g = .12, at = 0) { if (!som) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = tipo; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d); }
let ruidoBuf; function ruido(d = .1, f = 900, g = .1, at = 0) { if (!som) return; if (!ruidoBuf) { ruidoBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = ruidoBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + at; s.buffer = ruidoBuf; b.type = 'bandpass'; b.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(v).connect(ac.destination); s.start(t); s.stop(t + d); }
const apito = () => [622, 740, 932].forEach(f => nota(f, .9, 'sawtooth', .03));
const sino = (i = 0) => nota([523, 587, 659, 784, 880, 1047][i % 6], .5, 'sine', .12);
const batida = () => { nota(80, .28, 'sine', .4); ruido(.08, 2500, .12); };

/* ---------- telas e medidas ---------- */
const cC = $('#ceu'), cF = $('#cena'), cX = $('#fogos'), a = cC.getContext('2d'), g = cF.getContext('2d'), x = cX.getContext('2d');
let W, H, L, SP, TH, cel;
function mede() {
  const r = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cel = W < 760;
  for (const [c, k] of [[cC, a], [cF, g], [cX, x]]) { c.width = W * r; c.height = H * r; k.setTransform(r, 0, 0, r, 0, 0); }
  L = cel ? W * .13 : Math.min(W * .12, H * .22); SP = cel ? W * .95 : W * .5; TH = H * (cel ? .25 : .17); ajustaPalavra(); fitNome(); if (cena === 'escada') montaDegraus();
}
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- cores do caminho ---------- */
const CEU = [['#17236b','#22318a','#101a4f','#0c6a52','#084b3b'],['#ff8a66','#ffa27c','#d8465a','#a42a49','#701c38'],['#39b8cc','#5ccbd9','#1b87a5','#22a064','#11724a'],['#ffb72b','#ffc95c','#ee6a2c','#c22d2f','#8a1c22'],['#17236b','#22318a','#101a4f','#0c6a52','#084b3b']];
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), mix = (p, q, t) => { const A = hex(p), B = hex(q); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t))})`; };
const cores = () => { const p = lim(0, 3.999, S.s / N * 4), i = Math.floor(p), t = lim(0, 1, (p - i - .88) / .12); return CEU[i].map((c, j) => mix(c, CEU[i + 1][j], t)); };

/* ---------- desenho em papel recortado ---------- */
const poli = (c, pts, cor) => { c.fillStyle = cor; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
const ret = (c, X, Y, w, h, cor, r = 0) => { c.fillStyle = cor; c.beginPath(); c.roundRect(X, Y, w, h, r); c.fill(); };
const bola = (c, X, Y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); };
function roda(c, X, Y, r, ang) { bola(c, X, Y, r, C.tinta); bola(c, X, Y, r * .72, C.ouro); c.strokeStyle = C.tinta; c.lineWidth = r * .16; for (let i = 0; i < 3; i++) { const q = ang + i * 1.047; c.beginPath(); c.moveTo(X - Math.cos(q) * r * .7, Y - Math.sin(q) * r * .7); c.lineTo(X + Math.cos(q) * r * .7, Y + Math.sin(q) * r * .7); c.stroke(); } bola(c, X, Y, r * .2, C.tinta); }
const letra = (c, t, X, Y, tam, cor, larg, est = 'expanded') => { c.font = `900 ${tam}px Archivo`; if ('fontStretch' in c) c.fontStretch = est; c.textAlign = 'center'; c.textBaseline = 'middle'; if (larg) { const m = c.measureText(t).width; if (m > larg) c.font = `900 ${tam * larg / m}px Archivo`; } c.fillStyle = cor; c.fillText(t, X, Y); };

function loco(c, l, ang, farol) {
  if (farol) { c.globalAlpha = .28; poli(c, [[.62*l,-.52*l],[3*l,-1.1*l],[3*l,.1*l]], C.ouro); c.globalAlpha = 1; }
  poli(c, [[.55*l,-.24*l],[.83*l,-.03*l],[.5*l,-.03*l]], C.tinta);
  ret(c, -.62*l, -.28*l, 1.22*l, .13*l, C.tinta);
  ret(c, -.1*l, -.68*l, .72*l, .42*l, '#004434', .06*l); ret(c, -.1*l, -.7*l, .7*l, .38*l, '#0b7a5b', .06*l);       // caldeira
  for (const q of [.08, .32]) ret(c, q*l, -.7*l, .05*l, .38*l, C.ouro);
  poli(c, [[.36*l,-.7*l],[.34*l,-.98*l],[.28*l,-1.1*l],[.6*l,-1.1*l],[.54*l,-.98*l],[.52*l,-.7*l]], C.tinta); ret(c, .27*l, -1.13*l, .34*l, .06*l, C.ouro);
  bola(c, .16*l, -.71*l, .085*l, C.ouro);
  ret(c, -.6*l, -1.0*l, .52*l, .74*l, '#9b1a1e'); ret(c, -.62*l, -1.02*l, .52*l, .74*l, C.cereja);                 // cabine
  ret(c, -.7*l, -1.12*l, .7*l, .11*l, C.papel, .04*l);
  ret(c, -.53*l, -.92*l, .33*l, .31*l, C.ouro, .03*l);
  bola(c, -.365*l, -.73*l, .095*l, C.tinta); letra(c, (eu.nome.trim()[0] || 'P').toUpperCase(), -.365*l, -.725*l, .13*l, C.papel);
  letra(c, '2027', -.36*l, -.44*l, .17*l, C.papel, .44*l);
  c.strokeStyle = '#0fa172'; c.lineWidth = .06*l; c.beginPath(); c.arc(.63*l, -.5*l, .11*l, 0, 7); c.stroke(); for (let i = 0; i < 5; i++) bola(c, (.63+.11*Math.cos(i*1.257))*l, (-.5+.11*Math.sin(i*1.257))*l, .022*l, C.cereja); bola(c, .63*l, -.5*l, .055*l, C.ouro);
  roda(c, -.36*l, -.17*l, .17*l, ang); roda(c, .06*l, -.14*l, .14*l, ang*1.2); roda(c, .38*l, -.14*l, .14*l, ang*1.2);
  c.strokeStyle = C.papel; c.lineWidth = .045*l; c.beginPath(); c.moveTo((-.36+.08*Math.cos(ang))*l, (-.17+.08*Math.sin(ang))*l); c.lineTo((.38+.07*Math.cos(ang))*l, (-.14+.07*Math.sin(ang))*l); c.stroke();
}
function vagao(c, l, i, ang, qtd, total, th, bal) {
  const [, nome, cor, esc] = VAG[i], h = total ? qtd / total * th : 0;
  if (h > .5) {                                                                          // pilha de presentes = gráfico
    c.save(); c.translate(0, -.6*l); c.rotate(bal);
    const cx = .36*l; for (let y = 0, n = 0; y < h; y += cx, n++) { const hh = Math.min(cx, h - y), w = .7*l - (n % 2) * .06*l; ret(c, -w/2, -y-hh, w, hh, n % 2 ? esc : cor); ret(c, -w/2, -y-hh, w, Math.min(hh, .045*l), 'rgba(255,255,255,.28)'); ret(c, -.05*l, -y-hh, .1*l, hh, n % 2 ? C.papel : (VAG[i][0] === 'videos' ? C.cereja : C.ouro)); }
    c.strokeStyle = C.papel; c.lineWidth = .05*l; c.beginPath(); c.ellipse(-.1*l, -h-.05*l, .1*l, .055*l, .5, 0, 7); c.ellipse(.1*l, -h-.05*l, .1*l, .055*l, -.5, 0, 7); c.stroke(); c.restore();
  }
  ret(c, -.6*l, -.22*l, 1.2*l, .06*l, C.tinta);
  ret(c, -.48*l, -.6*l, l, .4*l, esc); ret(c, -.5*l, -.62*l, l, .4*l, cor); ret(c, -.53*l, -.65*l, 1.06*l, .07*l, C.papel);
  letra(c, nome, 0, -.39*l, .26*l, VAG[i][0] === 'videos' ? C.tinta : C.papel, .9*l);
  roda(c, -.3*l, -.11*l, .11*l, ang); roda(c, .3*l, -.11*l, .11*l, ang);
  if (cena === 'estacao') return;                                                          // vídeos só têm contagem a partir de 03/2026
  const curto = cel && qtd >= 10000, t = curto ? (qtd / 1000).toLocaleString('pt-BR', {maximumFractionDigits: qtd >= 1e5 ? 0 : 1}) + ' mil' : fmt(qtd), ty = -.66*l - h - .3*l - (cel && i % 2 ? (cel ? 27 : 0) : 0); c.font = `900 ${cel ? 15 : .23*l}px Archivo`; const w = Math.max(.5*l, c.measureText(t).width * 1.25 + 8), hh = cel ? 21 : .3*l;
  ret(c, -w/2 - 3, ty - hh/2 - 3, w + 6, hh + 6, C.tinta); ret(c, -w/2, ty - hh/2, w, hh, C.papel); letra(c, t, 0, ty + 1, cel ? 15 : .23*l, C.tinta, w - 6, 'normal');
}
function pinheiro(c, X, Y, h, luz) { ret(c, X - h*.04, Y - h*.12, h*.08, h*.14, '#5b2b1c'); for (let i = 0; i < 3; i++) { const w = h * (.31 - i*.075), y = Y - h*.1 - i*h*.24; poli(c, [[X-w,y],[X,y-h*.4],[X+w,y]], ['#063f31','#0a5a45','#0f7a5c'][i]); if (luz) for (let j = -1; j < 2; j++) bola(c, X + j*w*.55, y - h*.045, h*.02, [C.ouro, C.cereja, C.papel][(i+j+3)%3]); } if (luz) letra(c, '★', X, Y - h*1.0, h*.16, C.ouro); }
function estacaoDesenho(c, X, y, l, ano) {                                              // estação de chegada: parede, colunas, cobertura e letreiro
  const larg = 7.4 * l, rh = .42 * l, sh = Math.max(.5 * l, 34), pt = .96 * l + TH * S.ab + (cel ? 41 : .17 * l) + 12, alto = Math.max(1.2 * l, Math.min(pt, y - 56 - rh - sh)), top = y - alto;
  if (X - larg / 2 > W + l) return;
  ret(c, X - larg / 2, top, larg, alto, '#7d1a22');
  const n = Math.max(3, Math.round(larg / (1.05 * l))), pas = larg / n;
  for (let k = 0; k < n; k++) { const wx = X - larg / 2 + k * pas + pas * .22, ww = pas * .56; c.fillStyle = C.ouro; c.beginPath(); c.roundRect(wx, top + alto * .2, ww, alto * .52, [ww / 2, ww / 2, 0, 0]); c.fill(); c.fillStyle = 'rgba(20,24,51,.28)'; c.fillRect(wx + ww / 2 - 1.5, top + alto * .2 + ww / 2, 3, alto * .52 - ww / 2); }
  for (let k = 0; k <= n; k++) ret(c, X - larg / 2 + k * pas - .05 * l, top, .1 * l, alto, C.tinta);
  ret(c, X - larg / 2 - .2 * l, y - .3 * l, larg + .4 * l, .3 * l, '#e8d6b0');
  poli(c, [[X - larg / 2 - .45 * l, top + .06 * l], [X - larg / 2 - .1 * l, top - rh], [X + larg / 2 + .1 * l, top - rh], [X + larg / 2 + .45 * l, top + .06 * l]], '#0b7a5b');
  ret(c, X - larg / 2 - .1 * l, top - rh - .05 * l, larg + .2 * l, .1 * l, C.papel, .05 * l);
  for (let k = 0; k < 2 * n; k++) bola(c, X - larg / 2 - .3 * l + k * (larg + .6 * l) / (2 * n - 1), top + .02 * l, Math.max(2.5, .04 * l), [C.ouro, C.cereja, C.papel][k % 3]);
  const sw = Math.min(larg * .62, 4.4 * l), sy = top - rh - sh, cx = X - sw / 2 + sh * .55, cr = sh * .36;
  ret(c, X - sw / 2 - 4, sy - 4, sw + 8, sh + 8, C.papel, 6); ret(c, X - sw / 2, sy, sw, sh, C.cereja, 4);
  bola(c, cx, sy + sh / 2, cr, C.papel); c.strokeStyle = C.tinta; c.lineWidth = Math.max(2, cr * .14); c.beginPath(); c.moveTo(cx, sy + sh / 2); c.lineTo(cx, sy + sh / 2 - cr * .75); c.moveTo(cx, sy + sh / 2); c.lineTo(cx + cr * .14, sy + sh / 2 - cr * .55); c.stroke();
  letra(c, `ESTAÇÃO ${ano}`, X + sh * .3, sy + sh / 2 + 1, sh * .56, C.papel, sw - sh * 1.4);
}
function casa(c, X, Y, h, n, luz) { const cor = [C.cereja, '#f08a24', '#2d74c9', '#b8323f'][n % 4]; ret(c, X, Y - h*.6, h*.9, h*.62, cor); poli(c, [[X-h*.1,Y-h*.57],[X+h*.45,Y-h*1.05],[X+h,Y-h*.57]], luz ? C.papel : '#5b2433'); ret(c, X+h*.14, Y-h*.43, h*.2, h*.2, C.ouro); ret(c, X+h*.55, Y-h*.43, h*.2, h*.43, '#4a1820'); }

/* ---------- estado ---------- */
const S = {ab: .35, s: 0, v: 0, alvo: 0, rodando: false, pausa: false, fila: [], cb: null, t: 0, mes: -1, capas: [], foco: ''};
let cena = 'estacao';
const PROG = {estacao: 0, chegada: 55, totais: 58, juntos: 62, tunel: 65, conta: 68, virada: 72, escada: 80, bonus: 88, publicar: 92, projetos: 96, fim: 100};
let ei = -1, ET = [];
const ctl = () => { const t = ET[ei] && ET[ei].tipo, via = cena === 'viagem' && t === 'trecho'; $('#volta').hidden = cena === 'estacao'; $('#pausa').hidden = $('#vel').hidden = !via; $('#pular').hidden = !(via || t === 'total'); $('#pausado').hidden = !(via && S.pausa); };
const vai = c => { cena = c; document.body.dataset.cena = c; $('#linha i').style.width = (c === 'viagem' ? 5 + 50 * S.s / N : PROG[c]) + '%'; ctl(); };
function fitNome() { const e = $('.nomeG'); e.style.fontSize = ''; const max = parseFloat(getComputedStyle(e).fontSize), r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width, lim = Math.min(innerWidth * .92, 1150); if (w > lim) e.style.fontSize = max * lim / w + 'px'; }

function ajustaPalavra() { const b = $('#palavra b'); if (!b.textContent) return; b.style.fontSize = '100px'; const r = document.createRange(); r.selectNodeContents(b); const w = r.getBoundingClientRect().width || 1; b.style.fontSize = Math.min(100 * W * .95 / w, H * (cel ? .2 : .22)) + 'px'; }
// placa do alto: a história das marcas (Nei, 17/12/2026: VIP no começo, CLUB em 2025, PRO em 2026)
const ERAS = [['INEMA.VIP', 'a comunidade nos grupos do Telegram'], ['INEMA.CLUB', 'o portal aberto e gratuito'], ['INEMA.PRO', 'a área do assinante']];
// INEMA.CLUB: domínio registrado em 23/04/2025 → placa a partir de mai/2025; INEMA.PRO: monorepo em 27/04/2026 → abr/2026 (Nei, 17/12/2026)
const eraDe = m => CAM[m].m < '2025-05' ? 0 : CAM[m].m < '2026-04' ? 1 : 2;
function placa(e) { if (S.foco === e) return; S.foco = e; const p = $('#palavra'); p.firstChild.textContent = ERAS[e][0]; p.lastChild.textContent = ERAS[e][1]; ajustaPalavra(); p.classList.remove('bate'); void p.offsetWidth; p.classList.add('bate'); batida(); }
function foco(k) { if (S.foco === k) return; S.foco = k; const v = VAG.find(q => q[0] === k), p = $('#palavra'); p.firstChild.textContent = v[1]; ajustaPalavra(); p.classList.remove('bate'); void p.offsetWidth; p.classList.add('bate'); batida(); }

/* capas reais saem da chaminé */
const IMG = {}; const pega = u => IMG[u] || (IMG[u] = Object.assign(new Image(), {src: u.replace('/hqdefault.', '/mqdefault.')}));
const capasDe = i => CAM[i] ? (CAM[i].dest.length ? CAM[i].dest.map(d => d.img) : CAM[i].lives) : [];
function fumacaVelha(i) { const c = capasDe(i), q = cel ? 2 : 3; for (let j = 0; j < q; j++) if (c[j]) S.capas.push({img: pega(c[j]), n: -j * .42, r: rnd(i*7+j) - .5, y: rnd(i*3+j*5), k: i*9+j}); for (let j = 1; j < 3; j++) capasDe(i + j).slice(0, 3).forEach(pega); }

const trainX = () => cel ? W * .84 : W * .83, trainY = () => H * (cel ? .79 : .85);
const trilhoY = X => trainY() - (alt(S.s + (X - trainX()) / SP) - alt(S.s)) * SP * .15;

function desenhaCeu() {
  const [c0, c1, c2, c3] = cores(), q = S.s * SP, sx = W * (.16 + .62 * (S.s / N)), sy = H * (.62 - .32 * lim(0, 1, S.s / 1.2)), noite = S.s / N < .2 || S.s / N > .93;
  a.fillStyle = c0; a.fillRect(0, 0, W, H); a.fillStyle = c1; for (const r of [.62, .42]) { a.globalAlpha = .55; bola(a, sx, sy, H * r, c1); } a.globalAlpha = 1; bola(a, sx, sy, Math.min(H * .2, W * .26), noite ? '#f7c65a' : C.ouro);
  if (noite) for (let i = 0; i < 46; i++) bola(a, rnd(i) * W, rnd(i + 60) * H * .6, 1 + rnd(i + 9) * 2, C.papel);
  const m = W * (cel ? .5 : .26), o = q * .12;
  for (let i = Math.floor(o / m) - 1; i * m - o < W + m; i++) { const X = i * m - o, h = H * (.2 + .2 * rnd(i + 5)), b = H * .86; poli(a, [[X-m*.2,b],[X+m*.5,b-h],[X+m*1.2,b]], c2); poli(a, [[X+m*.5,b-h],[X+m*.36,b-h*.8],[X+m*.45,b-h*.84],[X+m*.52,b-h*.77],[X+m*.64,b-h*.8]], C.papel); }
  const n = W * (cel ? .8 : .42), p = q * .35; a.fillStyle = c3; a.beginPath(); a.moveTo(0, H); for (let X = 0; X <= W + 8; X += 8) a.lineTo(X, H * .74 - Math.sin((X + p) / n * 2) * H * .05 - Math.sin((X + p) / n * 4.7) * H * .02); a.lineTo(W, H); a.fill();
}
function desenhaCena(dt) {
  S.ab += ((cena === 'estacao' ? .35 : 1) - S.ab) * Math.min(1, dt * 3); g.clearRect(0, 0, W, H); const cor = cores()[4], tx = trainX(), mesF = lim(0, N - 1, Math.floor(S.s)), dez = CAM[mesF].m.endsWith('-12') || S.s < .9 || cena === 'estacao';
  // beira do trilho
  const pas = SP * (cel ? .3 : .19), ini = Math.floor((S.s * SP - tx) / pas) - 1;
  for (let i = ini; i * pas - S.s * SP + tx < W + pas; i++) { const X = i * pas - S.s * SP + tx, r = rnd(i + 31), m = CAM[lim(0, N - 1, Math.floor(i * pas / SP))].m, fest = m.endsWith('-12') || i * pas / SP < 1; if (r < .58) pinheiro(g, X, trilhoY(X) + 6, H * (.1 + .12 * rnd(i + 3)), fest); else if (r < .84) casa(g, X, trilhoY(X) + 6, H * .1, i + 400, fest); }
  // estação de chegada (aparece no último mês)
  estacaoDesenho(g, tx - 2.75 * L + (N - S.s) * SP, trilhoY(tx - 2.75 * L + (N - S.s) * SP), L, CAM.at(-1).m.slice(0, 4));
  // capas na fumaça
  const fx = tx + .44 * L, fy = trilhoY(fx) - 1.15 * L, gr = cel ? W * .46 : Math.min(W * .17, 260);
  for (const c of S.capas) { c.n += dt * Math.max(.8, VEL); if (c.n < 0) continue; const t = c.n / 4.6, e = 1 - (1 - t) ** 2, X = fx - t * W * 1.1, Y = fy - e * (fy - H * (cel ? .41 + .09 * c.y : .43 + .09 * c.y)), w = 14 + (gr - 14) * Math.min(1, t * 3.2); g.save(); g.translate(X, Y); g.rotate(c.r * .5 + Math.sin(c.n * 2 + c.k) * .06); if (c.img.complete && c.img.naturalWidth) { const h = w * .56, b = Math.max(3, w * .03); g.fillStyle = 'rgba(20,24,51,.3)'; g.fillRect(-w/2 + 6, -h/2 + 8, w + b*2, h + b*2); ret(g, -w/2 - b, -h/2 - b, w + b*2, h + b*2, C.papel); const iw = c.img.naturalWidth, ih = c.img.naturalHeight, sh = Math.min(ih, iw * .56), sw = sh / .56; g.drawImage(c.img, (iw-sw)/2, (ih-sh)/2, sw, sh, -w/2, -h/2, w, h); } g.restore(); }
  S.capas = S.capas.filter(c => c.n < 4.7);
  if (S.v > .05 || cena === 'estacao' || cena === 'chegada') for (let i = 0; i < 4; i++) { const t = (S.t * .9 + i / 4) % 1; g.globalAlpha = 1 - t; bola(g, fx - t * L * (S.v > .05 ? 1.6 : .5), fy - t * L * .9, L * (.06 + t * .2), C.papel); } g.globalAlpha = 1;
  // chão e trilho (o trilho é o gráfico dos assuntos)
  const faixa = (d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let X = 0; X <= W + 10; X += 10) g.lineTo(X, trilhoY(X) + d); g.lineTo(W, H); g.fill(); };
  faixa(0, C.ouro); faixa(Math.max(4, L * .035), C.tinta); faixa(L * .1, dez ? C.papel : cor); if (dez) faixa(L * .26, cor);
  g.fillStyle = '#8a4b24'; const dm = L * .3, of = (S.s * SP) % dm; for (let X = -of; X < W; X += dm) { const y = trilhoY(X); g.fillRect(X, y + L * .035, dm * .5, L * .065); }
  // placas dos meses no chão
  for (let i = Math.max(0, mesF - 2); i < Math.min(N, mesF + 3) && cena !== 'chegada'; i++) { const X = tx + (i + .5 - S.s) * SP; if (X < -SP || X > W + SP) continue; const [m, , an] = CAM[i].nome.split(' '), y = trilhoY(X), an2 = Math.atan2(trilhoY(X + 60) - trilhoY(X - 60), 120); g.save(); g.translate(X, y + (H - trainY()) * .56); g.rotate(an2); letra(g, `${m.toUpperCase()} ${an}`, 0, 0, SP * .16, C.papel, SP * .84); g.restore(); }
  // trem
  const ang = S.s * SP / (L * .16), passo = cel ? 1.1 : 1.12;
  const por = (d, f) => { const X = tx - d * L, y1 = trilhoY(X - L * .3), y2 = trilhoY(X + L * .3); g.save(); g.translate(X, (y1 + y2) / 2); g.rotate(Math.atan2(y2 - y1, L * .6)); f(); g.restore(); };
  for (let i = VAG.length - 1; i >= 0; i--) por(1.28 + i * passo, () => vagao(g, L, i, ang, val(VAG[i][0], S.s), HOJE[VAG[i][0]], TH * S.ab, RM ? 0 : Math.sin(S.t * 5 + i) * .012 * Math.min(1, S.v * 2)));
  por(0, () => loco(g, L, ang, true));
  if (dez && !RM) for (let i = 0; i < 70; i++) { const X = ((rnd(i) * W * 1.3 - S.t * (30 + 40 * rnd(i+7)) - S.s * SP * .5) % W + W) % W, Y = (rnd(i + 90) * H + S.t * (50 + 60 * rnd(i + 4))) % H; bola(g, X, Y, 1.5 + 3 * rnd(i + 2), C.papel); }
}

/* ---------- viagem ---------- */
const DUR = lim(2.3, 4.2, 64 / N), VELS = [[.6, 'devagar'], [1, 'normal'], [1.8, 'rápida']];
let VEL = 1, vi = 1;
const j26 = CAM.findIndex(m => m.m === '2026-01');
const P1 = j26 > 1 ? j26 : Math.max(.5, Math.floor(N / 2)), P2 = Math.max(P1 + .2, Math.min(N - .2, Math.round(P1 + (N - P1) * .62)));
let chug = 0;
function anda(dt) {
  if (!S.rodando || S.pausa) { S.v = 0; return; }
  const dur = DUR / VEL, falta = S.alvo - S.s, vm = 1 / dur;
  if (RM) { S.passo = (S.passo || 0) + dt; if (S.passo > dur) { S.passo = 0; S.s = Math.min(S.alvo, Math.floor(S.s + 1)); } }
  else { S.v = Math.min(vm, S.v + vm * dt / .9, Math.sqrt(2 * vm * 1.3 * Math.max(0, falta)) + .03); S.s = Math.min(S.alvo, S.s + S.v * dt); }
  chug += dt * S.v * dur; if (chug > .19) { chug = 0; ruido(.09, 500 + 300 * Math.random(), .07); }
  const m = Math.min(N - 1, Math.floor(S.s)); S.capT = (S.capT || 0) + dt * VEL; if (S.capT > (cel ? 1.05 : .7) && S.v > .02) { S.capT = 0; const pool = [...new Set([...capasDe(m), ...capasDe(m + 1)])]; if (pool.length) { const u = pool[(S.capI = (S.capI || 0) + 1) % pool.length]; S.capas.push({img: pega(u), n: 0, r: rnd(S.capI * 7) - .5, y: rnd(S.capI * 3), k: S.capI}); } }
  if (m !== S.mes) { S.mes = m; placa(eraDe(m)); for (let j = 0; j < 3; j++) capasDe(m + j).forEach(pega); sino(m); if (CAM[m].m.endsWith('-01') && m && S.s < S.alvo) piscaAno(CAM[m].m.slice(0, 4)); }
  $('#linha i').style.width = 5 + 50 * S.s / N + '%';
  if (S.s >= S.alvo - 1e-4) { S.s = S.alvo; S.rodando = false; S.v = 0; const f = S.cb; S.cb = null; f && f(); }
}
const ate = p => new Promise(r => { S.alvo = p; S.cb = r; S.rodando = true; });
const espera = ms => new Promise(r => { const t0 = performance.now(); S.pulaEsp = r; (function f() { if (performance.now() - t0 >= ms) r(); else setTimeout(f, 40); })(); });
async function piscaAno(t) { $('#ano h2').textContent = t; $('#ano').classList.add('on'); batida(); await espera(1300); $('#ano').classList.remove('on'); }
const clique = (...s) => new Promise(r => s.forEach(q => $$(q).forEach(b => b.onclick = e => r(e.currentTarget))));

/* ---------- bilhete ---------- */
const ASS = ['Criar conteúdo','Automatizar tarefas','Negócios com IA','Pedir bem à IA','Agentes de IA','Claude Code','Por dentro dos modelos','Produtividade','Programação','Robótica'];
const PROF = ['Tenho um negócio','Vendas e marketing','Educação','Saúde','Direito','Contabilidade e finanças','Tecnologia','Criação e vídeo','Serviço público','Estudo','Já me aposentei'];
let aba = 'assuntos';
function chips() { $('#chips').replaceChildren(...(aba === 'assuntos' ? ASS : GRUPOS).map(t => { const b = document.createElement('button'); b.textContent = t.replace('INEMA.', ''); b.setAttribute('aria-pressed', eu.interesses.includes(t)); b.onclick = () => { const i = eu.interesses.indexOf(t); i < 0 ? eu.interesses.push(t) : eu.interesses.splice(i, 1); b.setAttribute('aria-pressed', i < 0); ruido(.05, 3200, .3); nota(i < 0 ? 900 : 500, .07, 'square', .05); const n = eu.interesses.length; $('#p1ok').textContent = n ? `Seguir viagem com ${n} ${n > 1 ? 'furos' : 'furo'}` : 'Seguir viagem'; }; return b; })); }
$$('.abas button').forEach(b => b.onclick = () => { aba = b.dataset.a; $$('.abas button').forEach(o => o.setAttribute('aria-selected', o === b)); chips(); });
PROF.forEach(t => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', false); b.onclick = () => { const on = eu.prof !== t; eu.prof = on ? t : ''; $$('#prof button').forEach(o => o.setAttribute('aria-pressed', on && o === b)); ruido(.05, 3200, .3); }; $('#prof').append(b); });
const folha = n => { for (const i of [1, 2, 3]) $('#p' + i).hidden = i !== n; $('#bilhete').classList.toggle('on', !!n); ctl(); };

/* ---------- etapas: a viagem inteira é uma lista; o Voltar leva à etapa anterior ---------- */
let GEN = 0, fimMsg = '';
const vivo = g => g === GEN;
const atualizaPalavra = () => { const m = Math.min(N - 1, Math.floor(S.s)); S.foco = ''; placa(eraDe(m)); $('#linha i').style.width = 5 + 50 * S.s / N + '%'; };
const COR = {telegram: ['#229ED9', '#1577a8', C.papel], lives: [C.cereja, '#b01c21', C.papel], videos: [C.ouro, '#f09a00', C.tinta], cursos: ['#0b7a5b', '#005540', C.papel], projetos: [C.mar, '#1833a8', C.papel], topicos: [C.papel, '#f2cf8c', C.tinta]};
const NOTA = {telegram: 'Mensagens nos 30 grupos do INEMA no Telegram. Estimativa por baixo pelo número da mensagem em cada grupo, até o último tópico aberto; inclui avisos automáticos e mensagens apagadas.', videos: 'Publicados nos 12 canais do INEMA, contados a partir de março de 2026. Inclui cortes das lives.', topicos: 'Discutidos na comunidade. Guarde este número: ele volta à meia-noite.', lives: 'A mesma live em vários canais conta uma vez só.'};
const TOT = [...VAG.map(v => [v[0], v[1]]), ['topicos', 'ASSUNTOS']].filter(([k]) => DELTA(k) > 0);

const trecho = (nome, de, ate_, depois) => ({nome, tipo: 'trecho', de, ate: ate_, run: async g => { vai('viagem'); await ate(ate_); if (!vivo(g)) return; if (depois) await depois(); return 'segue'; }});
const pagina = n => ({nome: 'p' + n, tipo: 'bilhete', run: async g => {
  vai('viagem'); if (n === 1) chips(); folha(n);
  const b = await clique(n === 1 ? '#p1ok' : `#p${n} [data-v]`); if (!vivo(g)) return;
  if (n === 2) eu.cidade = b.dataset.v === '0' ? '' : $('#cidade').value.trim();
  if (n === 3) { if (b.dataset.v === '0') eu.prof = ''; else if ($('#profOutra').value.trim()) eu.prof = $('#profOutra').value.trim(); }
  folha(0); return 'segue'; }});
const total = ([k, nome], i) => ({nome: 'total-' + k, tipo: 'total', run: g => new Promise(r => {
  vai('totais'); const t = $('#totais'), d = DELTA(k), [c, e, f] = COR[k];
  t.style.background = c; t.style.color = f; t.querySelector('p').textContent = `Só o que chegou desde que você embarcou: de ${CAM[0].nome} até ${ATE}`; t.querySelector('h2').textContent = nome; t.querySelector('small').textContent = NOTA[k] || '';
  const path = t.querySelector('path'), num = t.querySelector('strong'); path.setAttribute('fill', e); batida(); sino(i);
  num.style.fontSize = ''; num.textContent = fmt(d); { const rg = document.createRange(); rg.selectNodeContents(num); const w = rg.getBoundingClientRect().width, lim = innerWidth * .9; if (w > lim) num.style.fontSize = parseFloat(getComputedStyle(num).fontSize) * lim / w + 'px'; }
  const t0 = performance.now(), ini = Math.max(0, (estreia[k] || 0) - 1); let fim = false; t.onclick = () => fim = true; S.pulaTot = () => r(IX.juntos);
  (function q() { if (!vivo(g)) return r(); const p = RM ? 1 : Math.min(1, (performance.now() - t0) / 1700), u = ini + (1 - (1 - p) ** 3) * (N - ini); let s = 'M0 1000'; for (let j = 0; j <= 70; j++) { const z = u * j / 70; s += `L${(z / N * 1000).toFixed(1)} ${(1000 - (val(k, z) - ANTES[k]) / d * 640).toFixed(1)}`; } path.setAttribute('d', s + `L${u / N * 1000} 1000Z`); t.querySelector('strong').textContent = fmt(val(k, u) - ANTES[k]); if (fim || performance.now() - t0 > (['videos', 'topicos', 'telegram'].includes(k) ? 4300 : 3100)) r('segue'); else requestAnimationFrame(q); })();
})});
const etapa = (nome, run, extra) => ({nome, tipo: nome, run, ...extra});

async function juntosRun(g) {                                                             // todos os números juntos, antes do túnel
  vai('juntos'); $('#jDe').textContent = `De ${CAM[0].nome} até ${ATE}`;
  $('#jGrade').replaceChildren(...TOT.map(([k, nome], i) => { const d = document.createElement('div'); d.className = 'tile'; Object.assign(d.style, {background: COR[k][0], color: COR[k][2], animationDelay: i * .12 + 's'}); d.innerHTML = `<strong data-k="${k}">0</strong><span>${nome}</span>`; return d; }));
  batida(); const t0 = performance.now();
  (function q() { if (!vivo(g)) return; const p = RM ? 1 : Math.min(1, (performance.now() - t0) / 1800), e = 1 - (1 - p) ** 3; $$('#jGrade strong').forEach(s => s.textContent = fmt(DELTA(s.dataset.k) * e)); if (p < 1) requestAnimationFrame(q); else [523, 659, 784].forEach((f, i) => nota(f, .6, 'triangle', .1, i * .08)); })();
  await clique('#jSegue'); return 'segue';
}
/* ---------- virada: uma faísca por assunto ---------- */
const AL = [['AL1','Você faz sozinho. A IA não entra.'],['AL2','A IA ajuda. Você pergunta, ela responde, você faz.'],['AL3','A IA colabora. Vocês vão juntos, passo a passo.'],['AL4','A IA conduz. Você só revisa antes de sair.'],['AL5','A IA roda sozinha. Você cuida de outra coisa.']];
const deg = i => { const w = W * .9 / 5; return {x: W * .05 + i * w, w: w - 5, y: H * (H < 520 ? .8 - i * .09 : cel ? .83 - i * .085 : .87 - i * .135)}; };
let F = null;
// fogos: foguetes com rastro, 5 explosões de formas diferentes, estalinhos e clarão; uma faísca por assunto, que depois pousa na escada
const BRILHO = {}; const brilho = cor => { if (BRILHO[cor]) return BRILHO[cor]; const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'), gr = k.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = gr; k.fillRect(0, 0, 32, 32); return BRILHO[cor] = c; };
const BOCAS = [[.5, .36, .8, 'peonia'], [.2, .3, 1.15, 'anel'], [.8, .27, 1.4, 'palmeira'], [.34, .18, 1.75, 'chuva'], [.66, .46, 2.05, 'estalo']];
const PALETA = [[C.ouro, '#ffffff', C.cereja], ['#5f86ff', '#9fe7ff', '#ffffff'], ['#27c491', C.ouro, '#b6ffdf'], ['#ffcf6b', '#ffb02e', '#fff3c4'], [C.cereja, '#ff8fb1', C.ouro]];
const POUSO = 4.6;
function acende() {
  const n = DELTA('topicos'), R = Math.min(W, H) * (cel ? .55 : .5); F = {t: 0, p: []};
  for (let i = 0; i < n; i++) {
    const d = i % 5, [bx, by, bt, forma] = BOCAS[d], u = Math.random(), pal = PALETA[d];
    let an = Math.random() * 6.283, r = R * Math.sqrt(Math.random());
    if (forma === 'anel') r = R * (.78 + Math.random() * .08);
    if (forma === 'palmeira') { an = Math.floor(Math.random() * 9) * .698 + (Math.random() - .5) * .12; r = R * (.35 + Math.random() * .65); }
    if (forma === 'chuva') r = R * (.5 + Math.random() * .5);
    F.p.push({b: [bx, by, bt], forma, dx: Math.cos(an) * r, dy: Math.sin(an) * r * .85, c: pal[(Math.random() * 3) | 0], z: (cel ? 5 : 7) + Math.random() * (cel ? 4 : 6),
      u, v: Math.random() < .6 ? Math.random() * .03 : Math.random(), d, at: Math.random() * .8, pisca: forma === 'estalo' || Math.random() < .08});
  }
}
function desenhaFogos(dt) {
  F.t += dt; const t = RM ? 99 : F.t;
  x.globalCompositeOperation = 'source-over'; x.fillStyle = t > POUSO + 2.2 ? '#0B1030' : 'rgba(11,16,48,.3)'; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'lighter';
  for (const [bx, by, bt] of BOCAS) {                                                     // foguetes subindo com rastro
    const q = (t - (bt - .75)) / .75; if (q < 0 || q > 1) continue;
    const e = 1 - (1 - q) ** 2, X = bx * W + Math.sin(q * 9) * 4, Y = H * 1.02 - e * (H * 1.02 - by * H);
    x.drawImage(brilho('#fff3c4'), X - 9, Y - 9, 18, 18); for (let k = 1; k < 7; k++) x.drawImage(brilho(C.ouro), X - 3 + (Math.random() - .5) * 4, Y + k * 9 - 3, 6, 6);
  }
  for (const p of F.p) {
    const q = t - p.b[2]; if (q < 0) continue;
    const lento = p.forma === 'chuva' ? 2 : p.forma === 'palmeira' ? 2.6 : 3.4, e = 1 - Math.exp(-lento * q), g = p.forma === 'chuva' ? 46 : 26;
    let X = p.b[0] * W + p.dx * e, Y = p.b[1] * H + p.dy * e + g * q * q;
    const k = lim(0, 1, (t - POUSO - p.at) / 1.3), m = k * k * (3 - 2 * k);
    if (m) { const d = deg(p.d); X += (d.x + p.u * d.w - X) * m; Y += (d.y + p.v * (H - d.y) - Y) * m; }
    let a = m ? .35 + .65 * m : Math.max(.25, 1 - q * .28); if (p.pisca && !m && q > .6 && Math.random() < .5) a *= .15;
    const z = p.z * (m ? .55 + .2 * m : 1.1 - Math.min(.6, q * .15));
    x.globalAlpha = a; x.drawImage(brilho(p.c), X - z / 2, Y - z / 2, z, z);
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  let clarao = 0; for (const [, , bt] of BOCAS) if (t > bt) clarao = Math.max(clarao, .15 * Math.exp(-9 * (t - bt)));
  if (clarao > .01 && !RM) { x.fillStyle = `rgba(255,196,80,${clarao})`; x.fillRect(0, 0, W, H); }
}
function somFogos() {                                                                     // assobio, estrondo grave e estalinhos de cada explosão
  if (!som) return;
  for (const [, , bt, forma] of BOCAS) {
    const o = ac.createOscillator(), v = ac.createGain(), t0 = ac.currentTime + bt - .75; o.type = 'sine'; o.frequency.setValueAtTime(500, t0); o.frequency.exponentialRampToValueAtTime(1700, t0 + .7); v.gain.setValueAtTime(.035, t0); v.gain.exponentialRampToValueAtTime(.001, t0 + .72); o.connect(v).connect(ac.destination); o.start(t0); o.stop(t0 + .75);
    nota(48, 1.1, 'sine', .55, bt); ruido(.7, 160, .5, bt); ruido(.25, 900, .25, bt);
    for (let k = 0; k < (forma === 'estalo' ? 14 : 6); k++) ruido(.03, 3500 + Math.random() * 2500, .12, bt + .7 + Math.random() * 1.1);
  }
}
async function viradaRun(g) {
  musica('virada', ALTO_VIRADA - 3.2);
  vai('conta'); const cs = [[C.cereja, C.papel],[C.ouro, C.tinta],[C.papel, C.cereja]];
  for (let i = 3; i; i--) { const b = $('#conta b'); $('#conta').style.background = cs[3 - i][0]; b.style.color = cs[3 - i][1]; b.textContent = i; b.classList.remove('x'); void b.offsetWidth; b.classList.add('x'); batida(); await espera(800); if (!vivo(g)) return; }
  acende(); vai('virada'); somFogos(); [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 1.4, 'triangle', .1, 2.2 + i * .11));
  await espera(RM ? 2500 : 6000); return 'segue';
}
function montaDegraus() { $('#degraus').replaceChildren(...AL.map(([n, f], i) => { const b = document.createElement('button'), d = deg(i); b.innerHTML = `<b>${n}</b><small>${f.split('.')[0]}</small>`; b.setAttribute('aria-pressed', eu.al === n); b.setAttribute('aria-label', `${n}: ${f}`); Object.assign(b.style, {left: d.x + 'px', top: d.y + 'px', width: d.w + 'px', height: H - d.y + 'px', background: ['#1d2a78', '#2446D8', '#0b7a5b', C.cereja, C.ouro][i], color: i === 4 ? C.tinta : '#fff', animationDelay: i * .13 + 's'}); b.onclick = () => { eu.al = n; $('#fraseAl').textContent = f; $$('#degraus button').forEach(o => o.setAttribute('aria-pressed', o === b)); $('#escOk').hidden = false; for (let j = 0; j <= i; j++) nota([392, 440, 523, 587, 784][j], .25, 'triangle', .12, j * .07); }; return b; })); }

/* ---------- certificado ---------- */
function certificado(pub) {
  const mInt = !pub || $('#vInt').checked, mAl = !pub || $('#vAl').checked;
  const k = $('#cert'), c = k.getContext('2d'), w = 1080, h = 1350, txt = (t, X, Y, tam, cor, larg, est = 'normal', al = 'left', peso = 900) => { c.font = `${peso} ${tam}px Archivo`; if ('fontStretch' in c) c.fontStretch = est; const m = c.measureText(t).width; if (larg && m > larg) c.font = `${peso} ${tam * larg / m}px Archivo`; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillStyle = cor; c.fillText(t, X, Y); };
  const foto = eu.foto && (!pub || $('#vFoto').checked), dados = !pub || $('#vDados').checked;
  c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; ret(c, 0, 0, w, h, C.papel); ret(c, 0, 0, w, 560, C.cereja);
  txt('EXPRESSO 2027', 74, 108, 40, C.papel, 600, 'expanded'); txt('CERTIFICADO DE TRAJETÓRIA', 74, 154, 30, C.ouro, 620);
  txt((eu.nome.trim() || 'VIAJANTE').toUpperCase(), 70, 340, 210, C.papel, foto ? 620 : 940, 'expanded');
  txt('a bordo da comunidade INEMA', 74, 412, 38, C.papel, 620, 'normal', 'left', 700); txt(`desde ${CAM[0].nome}`, 74, 462, 38, C.ouro, 620, 'normal', 'left', 800);
  const dd = dados ? [eu.cidade, eu.prof].filter(Boolean).join(' · ') : ''; if (dd) txt(dd, 74, 514, 30, C.papel, 900, 'normal', 'left', 600);
  if (foto) { c.save(); c.translate(860, 270); c.rotate(.05); ret(c, -152, -172, 304, 344, C.papel); const f = eu.foto, m = Math.min(f.naturalWidth, f.naturalHeight); c.drawImage(f, (f.naturalWidth - m) / 2, (f.naturalHeight - m) / 2, m, m, -134, -154, 268, 268); txt(CAM[0].m.slice(0, 4) + ' → 2027', 0, 154, 30, C.tinta, 260, 'normal', 'center'); c.restore(); }
  // trem com as pilhas do percurso
  ret(c, 0, 560, w, 360, '#17236b'); for (let i = 0; i < 40; i++) bola(c, rnd(i) * w, 570 + rnd(i + 50) * 200, 2 + rnd(i) * 3, C.papel); ret(c, 0, 878, w, 42, C.papel); ret(c, 0, 872, w, 8, C.ouro);
  const l = 132, antes = cel; cel = false; VAG.forEach((v, i) => { c.save(); c.translate(905 - (1.28 + i * 1.1) * l + 20, 872); vagao(c, l, i, 1, DELTA(v[0]), Math.max(1, DELTA(v[0])), 105, 0); c.restore(); }); c.save(); c.translate(925, 872); loco(c, l, 1, false); c.restore(); cel = antes;
  txt('O que o INEMA publicou enquanto você viajava', 74, 950, 30, C.tinta, 930, 'normal', 'left', 800); txt(`Até ${ATE}. Vídeos desde março de 2026, com cortes das lives. Telegram: estimativa pelo número das mensagens.`, 74, 984, 22, C.tinta, 930, 'normal', 'left', 600);
  // furos = interesses
  const it = mInt ? eu.interesses : []; txt(it.length ? 'Meus furos no bilhete' : '', 74, 1034, 34, C.cereja, 900);
  c.font = '800 28px Archivo'; let X = 74, Y = 1060, feitos = 0; for (const t of it) { const m = c.measureText(t).width + 72; if (X + m > 1010) { X = 74; Y += 60; } if (Y > 1150 || (Y > 1100 && X + m > 850 && feitos < it.length - 1)) break; feitos++; ret(c, X, Y, m, 50, '#f3dcae'); bola(c, X + 27, Y + 25, 12, C.tinta); c.font = '800 28px Archivo'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = C.tinta; c.fillText(t, X + 50, Y + 35); X += m + 12; }
  if (feitos < it.length) txt(`e mais ${it.length - feitos}`, Y > 1150 ? 870 : Math.min(X + 4, 880), 1155, 28, C.tinta, 140, 'normal', 'left', 800);
  c.setLineDash([16, 12]); c.strokeStyle = C.tinta; c.lineWidth = 4; c.beginPath(); c.moveTo(50, 1200); c.lineTo(w - 50, 1200); c.stroke(); c.setLineDash([]);
  txt('Próxima parada', 74, 1250, 30, C.tinta, 400, 'normal', 'left', 700); txt(eu.al && mAl ? `${eu.al} EM 2027` : '2027', 70, 1316, 70, C.pinho, 620, 'expanded'); txt('inema.pro', w - 74, 1312, 40, C.tinta, 300, 'normal', 'right');
  if (EXEMPLO) txt('Exemplo: data inventada', w - 74, 1250, 24, C.cereja, 340, 'normal', 'right', 800);
  c.globalCompositeOperation = 'destination-out'; for (let y = 36; y < h; y += 72) { bola(c, 0, y, 20, '#000'); bola(c, w, y, 20, '#000'); } c.globalCompositeOperation = 'source-over';
  if (pub) $('#previa').src = k.toDataURL('image/png');
}
$('#cNome').oninput = e => { eu.nome = e.target.value; certificado(); };
$('#foto').onchange = e => { const f = e.target.files[0]; if (!f) return; const i = new Image(); i.onload = () => { eu.foto = i; certificado(); $('.arq span').textContent = 'Trocar a foto'; }; i.onerror = () => { $('.arq span').textContent = 'Não consegui abrir. Tente um JPG ou PNG'; }; i.src = URL.createObjectURL(f); };
$('#baixar').onclick = $('#baixar2').onclick = () => $('#cert').toBlob(b => { const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'expresso-2027.png'; l.click(); });
$('#vFoto').onchange = $('#vDados').onchange = $('#vInt').onchange = $('#vAl').onchange = () => certificado(true);
$('#oTg').onchange = $('#oCl').onchange = () => { $('#aprovo').disabled = !($('#oTg').checked || $('#oCl').checked); };
const termina = m => { $('#fimAl').textContent = eu.al || '2027'; $('#fimMsg').textContent = m ? '· ' + m : ''; certificado(); vai('fim'); [523, 659, 784, 1047].forEach((f, i) => nota(f, .5, 'sine', .12, .2 + i * .45)); };
addEventListener('popstate', () => { if (ei >= IX.escada) voltar(); });
$('#deNovo').onclick = () => location.reload();


/* ---------- envio das respostas (só no arquivo de um membro) ----------
   window.PESSOA.envio traz o código do membro e a chave PÚBLICA do Supabase. A função expresso_envia
   só grava na área temporária (expresso_respostas); nada é publicado antes de o Nei aprovar. */
const ENV = P.envio || null, quer = {pub: false, proj: false};
let certPub = null;
const dadosEnvio = () => {
  const pub = quer.pub ? {telegram: $('#oTg').checked, club: $('#oCl').checked} : null;
  return {versao: $('#versao').textContent, nome: $('#cNome').value.trim(), cidade: eu.cidade || '', prof: eu.prof || '', interesses: eu.interesses || [], al: eu.al || '',
    publicar: pub, mostrar: pub ? {foto: $('#vFoto').checked && !!eu.foto, dados: $('#vDados').checked, furos: $('#vInt').checked, meta: $('#vAl').checked} : null,
    projetos: quer.proj ? eu.projetos || [] : [], conquista: quer.proj ? eu.conquista || '' : '', divulgar: quer.proj && !!eu.divulgar};
};
async function mandaRespostas() {
  if (!ENV) return;          // sempre manda o bilhete no fim (para a base); foto e certificado só se aprovou publicar
  const s = $('#fimEnvio'); s.hidden = false; s.textContent = 'Enviando para a equipe do INEMA…'; $('#reenvia').hidden = true;
  try {
    const res = await fetch(ENV.url + '/rest/v1/rpc/expresso_envia', {method: 'POST', headers: {apikey: ENV.chave, Authorization: 'Bearer ' + ENV.chave, 'Content-Type': 'application/json'},
      body: JSON.stringify({p_codigo: ENV.codigo, p_dados: dadosEnvio(), p_cert: quer.pub ? certPub : null})});
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const t = await res.json();
    s.textContent = t === 'ja revisado' ? 'A equipe já revisou o que você mandou antes. Para mudar, fale com o Nei.' : (quer.pub || quer.proj) ? 'Recebido! A equipe do INEMA olha tudo antes de publicar.' : 'Suas respostas chegaram à equipe do INEMA. Nada foi publicado.';
  } catch (e) { s.textContent = 'Não consegui enviar agora. Confira a internet e toque em "Tentar enviar de novo".'; $('#reenvia').hidden = false; }
}
$('#reenvia').onclick = mandaRespostas;

/* ---------- a lista de etapas ---------- */
const ESCOLHAS = () => { $('#lFoto').hidden = !eu.foto; $('#lDados').hidden = !(eu.cidade || eu.prof); $('#lInt').hidden = !eu.interesses.length; };
ET = [
  etapa('embarque', async g => { vai('viagem'); S.s = 0; atualizaPalavra(); $('#embarque').classList.add('on'); ctl(); apito(); await clique('#partir'); if (!vivo(g)) return; $('#embarque').classList.remove('on'); return 'segue'; }),
  trecho('t1', 0, P1, async () => { if (j26 > 1) await piscaAno('2026'); }),
  pagina(1),
  trecho('t2', P1, P2),
  pagina(2), pagina(3),
  trecho('t3', P2, N, async () => apito()),
  etapa('chegada', async g => { vai('chegada'); await clique('#contar'); return 'segue'; }),
  ...TOT.map(total),
  etapa('juntos', juntosRun),
  etapa('tunel', async g => { vai('tunel'); await clique('#virar'); return 'segue'; }),
  etapa('virada', viradaRun, {volta: 'tunel'}),
  etapa('escada', async g => { if (!F) { acende(); F.t = 99; } montaDegraus(); vai('escada'); await clique('#escOk'); return 'segue'; }, {volta: 'tunel'}),
  etapa('bonus', g => new Promise(r => { vai('bonus'); certificado(); $('#irPub').onclick = () => r('segue'); $('#semPub').onclick = () => { quer.pub = false; fimMsg = 'Seu bilhete continua só com você.'; r(IX.projetos); }; })),
  etapa('publicar', g => new Promise(r => { ESCOLHAS(); vai('publicar'); certificado(true);
    $('#aprovo').onclick = () => { quer.pub = true; try { certPub = $('#cert').toDataURL('image/jpeg', .8); } catch (e) { certPub = null; }
      fimMsg = `Aprovado para ${[$('#oTg').checked && 'Telegram', $('#oCl').checked && 'INEMA.CLUB'].filter(Boolean).join(' e ')}.${ENV ? '' : ' É uma demonstração: nada foi gravado nem publicado.'}`; apito(); r('segue'); };
    $('#naoPub').onclick = () => { quer.pub = false; fimMsg = 'Seu bilhete continua só com você.'; r('segue'); }; $('#corrigir').onclick = () => r('volta'); })),
  etapa('projetos', g => new Promise(r => { vai('projetos');
    $('#projOk').onclick = () => { eu.projetos = [{nome: $('#pj1').value.trim(), link: $('#pl1').value.trim()}].filter(x => x.nome);
      eu.conquista = ''; eu.divulgar = $('#divulgar').checked;
      const n = eu.projetos.length; quer.proj = !!n; if (quer.proj) fimMsg = [fimMsg, `Projeto anotado${eu.divulgar ? ', com permissão para divulgar' : ''}.${ENV || /nada foi enviado/.test(fimMsg) ? '' : ' Protótipo: nada foi enviado.'}`].filter(Boolean).join(' ');
      apito(); r('segue'); };
    $('#projPula').onclick = () => { quer.proj = false; r('segue'); }; }), {volta: 'bonus'}),
  etapa('fim', g => new Promise(r => { termina(fimMsg); $('#fimEnvio').hidden = true; $('#reenvia').hidden = true; mandaRespostas(); $('#voltaCert').onclick = () => r(IX.bonus); }), {volta: 'bonus'}),
];
const IX = Object.fromEntries(ET.map((e, i) => [e.nome, i]));
async function irEtapa(i, deVolta) {
  const g = ++GEN; S.rodando = false; S.cb = null; S.pulaTot = null; folha(0); $('#embarque').classList.remove('on'); pausa(false);
  if (i < 0) { ei = -1; vai('estacao'); return; }
  ei = i; const e = ET[i]; musica(trilhaDe(e.nome));
  if (deVolta && e.tipo === 'trecho') { S.s = Math.max(e.de, ...MARCOS.filter(m => m < e.ate - .05)); S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); }
  if (deVolta && e.tipo === 'bilhete') { S.s = e.nome === 'p1' ? P1 : P2; S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); }
  if (!deVolta && i >= IX.escada) try { history.pushState({ei: i}, ''); } catch {}
  const r = await e.run(g); if (!vivo(g) || r === undefined) return;
  if (r === 'volta') return voltar();
  irEtapa(typeof r === 'number' ? r : i + 1);
}
// paradas da viagem para o Voltar: o início, cada troca de placa (VIP, CLUB, PRO) e os bilhetes (Nei, 17/12/2026)
const MARCOS = [...new Set([0, P1, P2, ...CAM.map((m, i) => i && eraDe(i) !== eraDe(i - 1) ? i : null).filter(v => v !== null)])].sort((a, b) => a - b);
function voltar() {
  if (cena === 'estacao' || ei < 0) return;
  const e = ET[ei];
  if (e.tipo === 'trecho') { const alvo = Math.max(...MARCOS.filter(m => m < S.s - .3)); if (alvo > e.de + .05) { S.s = alvo; S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); return; } }
  irEtapa(e.volta ? IX[e.volta] : ei - 1, true);
}

/* ---------- comandos e laço ---------- */
const comeca = () => { S.s = 0; S.mes = -1; S.capas = []; irEtapa(0); };
$('#embarcar').onclick = () => { ligaSom(true); comeca(); }; $('#mudo').onclick = comeca;
$('#som').onclick = () => ligaSom(!som);
const pausa = v => { S.pausa = v; $('#pausa').innerHTML = v ? '<i>▶</i><em>Seguir</em>' : '<i>❚❚</i><em>Pausar</em>'; $('#pausa').setAttribute('aria-label', v ? 'Seguir' : 'Pausar'); ctl(); };
$('#pausa').onclick = () => pausa(!S.pausa);
$('#volta').onclick = voltar;
$('#vel').onclick = () => { vi = (vi + 1) % VELS.length; VEL = VELS[vi][0]; $('#velT').textContent = VELS[vi][1]; };
addEventListener('click', e => { if (cena !== 'viagem' || $('#pausa').hidden || e.target.closest('button,a,input,label,header,.tk')) return; pausa(!S.pausa); });
addEventListener('keydown', e => { if (e.target.closest('input,textarea') || cena === 'estacao') return; if (e.key === ' ' && !$('#pausa').hidden) { e.preventDefault(); pausa(!S.pausa); } if (e.key === 'ArrowLeft') voltar(); });
$('#pular').onclick = () => { const e = ET[ei]; if (!e) return; if (e.tipo === 'total') return S.pulaTot && S.pulaTot(); if (e.tipo === 'trecho' && S.rodando) { pausa(false); S.s = Math.max(S.s, S.alvo - .25); } };
addEventListener('resize', () => { mede(); });
let ult = performance.now();
function laco(t) { const dt = Math.min(.05, (t - ult) / 1000); ult = t; if (!document.hidden) { if (cena === 'estacao' || cena === 'viagem' || cena === 'chegada') { if (!S.pausa) S.t += dt; anda(dt); desenhaCeu(); desenhaCena(S.pausa ? 0 : dt); } else if ((cena === 'virada' || cena === 'escada') && F) desenhaFogos(dt); } requestAnimationFrame(laco); }
mede(); vai('estacao'); capasDe(0).slice(0, 3).forEach(pega); capasDe(1).slice(0, 3).forEach(pega);
document.fonts.load('900 40px Archivo').finally(() => { mede(); requestAnimationFrame(laco); });
window.__audio = AUD; window.__exp = {irEtapa: i => irEtapa(i), get IX() { return IX; }, S, eu, N, P1, P2, get VEL() { return VEL; }, get etapa() { return ET[ei] && ET[ei].nome; }, vai, certificado, FOCO, ANTES, HOJE, quer, mandaRespostas};
})();
