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
const trilhaDe = n => (/^(embarque|parada-\d+|h-\d+|[atp]\d+)$/.test(n)) ? 'viagem' : (n === 'chegada' || n === 'juntos' || n === 'desfile') ? 'chegada' : (n === 'tunel' || n === 'virada') ? 'virada' : 'futuro';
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
let W, H, L, SP, TH, LW, VW, PESSOA, METRO, cel;
function mede() {
  const r = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cel = W < 760;
  for (const [c, k] of [[cC, a], [cF, g], [cX, x]]) { c.width = W * r; c.height = H * r; k.setTransform(r, 0, 0, r, 0, 0); }
  METRO = H * (cel ? .24 : .34) / 4.3; LW = 4.3 * METRO * 3.17; PESSOA = H * (cel ? .36 : .5); VW = 2.7 * METRO * 1634 / 700;   // em metros: locomotiva 4,3 · vagão 2,7. O Papai Noel fica em primeiro plano, mais perto da câmera: por isso é maior
  S.lw = LWA(S.loco); L = VW; SP = cel ? W * .95 : W * .5; TH = H * (cel ? .14 : .19); RED.clear(); ajustaPalavra(); fitNome(); if (cena === 'escada') montaDegraus();
}
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- arte (fotos geradas; ver gerar_arte.py e prepara_arte.py) ---------- */
const ARQS = {'loco-2024': 'arte/loco-2024.webp', 'loco-2025': 'arte/loco-2025.webp', 'loco-2026': 'arte/loco-2026.webp', 'loco-2027': 'arte/loco-2027.webp',
  'noel-2024': 'arte/noel-2024.webp', 'noel-2025': 'arte/noel-2025.webp', 'noel-2026': 'arte/noel-2026.webp', 'noel-2027': 'arte/noel-2027.webp',
  'est-2027': 'arte/est-2027.webp', 
  'vagao-telegram': 'arte/vagao-telegram.webp', 'vagao-lives': 'arte/vagao-lives.webp', 'vagao-videos': 'arte/vagao-videos.webp', 'vagao-cursos': 'arte/vagao-cursos.webp', 'vagao-projetos': 'arte/vagao-projetos.webp',
  'vagao-1990': 'arte/vagao-1990.webp', 'vagao-2000': 'arte/vagao-2000.webp', 'vagao-2010': 'arte/vagao-2010.webp', 'vagao-2014': 'arte/vagao-2014.webp', 'vagao-2020': 'arte/vagao-2020.webp', 'vagao-2023': 'arte/vagao-2023.webp', 'obj-telegram': 'arte/obj-telegram.webp', 'obj-lives': 'arte/obj-lives.webp', 'obj-videos': 'arte/obj-videos.webp', 'obj-cursos': 'arte/obj-cursos.webp', 'obj-projetos': 'arte/obj-projetos.webp', 'noel-1990': 'arte/noel-1990.webp', 'obj-1990': 'arte/obj-1990.webp', 'noel-2000': 'arte/noel-2000.webp', 'obj-2000': 'arte/obj-2000.webp', 'noel-2010': 'arte/noel-2010.webp', 'obj-2010': 'arte/obj-2010.webp', 'noel-2014': 'arte/noel-2014.webp', 'obj-2014': 'arte/obj-2014.webp', 'noel-2020': 'arte/noel-2020.webp', 'obj-2020': 'arte/obj-2020.webp', 'noel-2023': 'arte/noel-2023.webp', 'obj-2023': 'arte/obj-2023.webp',
  'roda-m': 'arte/roda-m.webp', 'roda-g': 'arte/roda-g.webp', 'roda-t': 'arte/roda-t.webp', 'roda-b': 'arte/roda-b.webp', 'roda-p': 'arte/roda-p.webp',
  roda: 'arte/roda.webp', lua: 'arte/lua.webp', 'pano-1990': 'arte/pano-1990.webp', 'ceu-1990': 'arte/ceu-1990.webp',
  'pano-2000': 'arte/pano-2000.webp', 'ceu-2000': 'arte/ceu-2000.webp',
  'pano-2010': 'arte/pano-2010.webp', 'ceu-2010': 'arte/ceu-2010.webp',
  'pano-2014': 'arte/pano-2014.webp', 'ceu-2014': 'arte/ceu-2014.webp',
  'pano-2020': 'arte/pano-2020.webp', 'ceu-2020': 'arte/ceu-2020.webp',
  'pano-2023': 'arte/pano-2023.webp', 'ceu-2023': 'arte/ceu-2023.webp',
  'pano-2023-2025': 'arte/pano-2023-2025.webp', 'ceu-2023-2025': 'arte/ceu-2023-2025.webp',
  'pano-2023-2026': 'arte/pano-2023-2026.webp', 'ceu-2023-2026': 'arte/ceu-2023-2026.webp',
  'pano-2024': 'arte/pano-2024.webp', 'ceu-2024': 'arte/ceu-2024.webp',
  'pano-2025': 'arte/pano-2025.webp', 'ceu-2025': 'arte/ceu-2025.webp',
  'pano-2026': 'arte/pano-2026.webp', 'ceu-2026': 'arte/ceu-2026.webp'};
for (const k of Object.keys(ARQS)) { const q = k.match(/^(pano|ceu)-(\d{4})(?:-(\d{4}))?$/), y = +CAM[0].m.slice(0, 4); if (q && (q[2] === '2023' ? +(q[3] || 2024) !== y : +q[2] > 2023 && +q[2] < y)) delete ARQS[k]; }   // só os cenários por onde esta pessoa passa
const ART = {};
const FOTOS_ERA = Object.fromEntries(Object.entries(window.ERAS_FOTOS || {}).map(([k, l]) => [k, l.map(u => Object.assign(new Image(), {src: u}))]));
const carrega = () => { const l = Object.entries(ARQS), av = $('#espera'); let n = 0; return Promise.all(l.map(([k, u]) => { const i = ART[k] = new Image(); return new Promise(r => { i.onload = i.onerror = () => { if (av) av.textContent = `Preparando o trem… ${Math.round(++n / l.length * 100)}%`; r(); }; i.src = u; }); })); };
// cópia reduzida ao tamanho da tela: foto grande encolhida direto no canvas serrilha
const RED = new Map();
function red(k, h) { const im = ART[k], q = Math.max(1, Math.round(h * Math.min(2, devicePixelRatio || 1))), c0 = RED.get(k); if (c0 && c0.q === q) return c0.c; const c = document.createElement('canvas'); c.height = Math.min(q, im.naturalHeight); c.width = Math.round(c.height * im.naturalWidth / im.naturalHeight); const z = c.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(im, 0, 0, c.width, c.height); RED.set(k, {q, c}); return c; }
const prop = k => ART[k].naturalWidth / ART[k].naturalHeight;
const nuvem = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const z = c.getContext('2d'); for (let i = 0; i < 26; i++) { const an = i * 2.4, d = 6 + 32 * ((i * .618) % 1), X = 64 + Math.cos(an) * d, Y = 64 + Math.sin(an) * d, R = 16 + 14 * ((i * .37) % 1), gr = z.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, 'rgba(236,242,255,.17)'); gr.addColorStop(1, 'rgba(236,242,255,0)'); z.fillStyle = gr; z.fillRect(0, 0, 128, 128); } return c; })();
const luz = (c, X, Y, R, cor, al) => { const gr = c.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, cor); gr.addColorStop(.45, cor.replace(/[\d.]+\)$/, v => parseFloat(v) * .28 + ')')); gr.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; c.fillStyle = gr; c.fillRect(X - R, Y - R, 2 * R, 2 * R); c.restore(); };

/* ---------- estações: uma por ano ---------- */
// a primeira é onde a pessoa embarca; depois, uma a cada virada de ano; a última é 2027
const ESTS = [{s: 0, ano: +CAM[0].m.slice(0, 4)}, ...CAM.map((m, i) => i && m.m.endsWith('-01') ? {s: i, ano: +m.m.slice(0, 4)} : null).filter(Boolean), {s: N, ano: 2027}];
// antes do INEMA: a trajetória do Nei, ditada por ele em 22/12/2026. Fica em posições negativas da linha; cada estação engata um vagão
const PASSO = 5, HIST = [
  [1990, 'REDES', 'Nei cria a SISNEMA', 'Uma empresa de redes, para ligar um computador ao outro.'],
  [2000, 'INTERNET', 'Nasce o INEMA.COM.BR', 'A internet chega e Nei cria o portal INEMA.COM.BR, onde qualquer pessoa publica fotos e relatos das suas aventuras. É o começo das redes sociais.'],
  [2010, 'FUTURO', 'Hora de falar do futuro', 'Nei fala sobre futuro, gestão de pessoas, segurança e blockchain.'],
  [2014, 'MUNDO', 'Pé na estrada', 'Nei vende a empresa e vai viajar pelo mundo.'],
  [2020, 'IA', 'O refúgio na serra', 'No seu refúgio na Serra Gaúcha, Nei se atira na IA e publica muito nas redes sociais.'],
  [2023, 'COMUNIDADE', 'A comunidade nasce', 'Nei cria no Telegram uma comunidade para ajudar as pessoas a se encontrarem.'],
].map(([ano, vag, tit, txt], i, l) => ({ano, vag, tit, txt, s: (i - l.length) * PASSO})), S0 = HIST[0].s;
const TODAS = [...HIST, ...ESTS];
// chão: distância percorrida. S.s conta anos e meses; o chão garante paisagem entre duas estações, mesmo quando são poucos meses.
// Cada trecho tem pelo menos VAO de distância e TEMPO segundos (na velocidade normal)
const VAO = 13, TEMPO = 18, TRECHOS = TODAS.slice(1).reduce((l, e, i) => { const de = TODAS[i].s, vao = e.s - de, d = Math.max(VAO, vao); l.push({de, vao, d, g: i ? l[i - 1].g + l[i - 1].d : 0}); return l; }, []);
const trechoDe = s => TRECHOS.findLast(t => s >= t.de - 1e-6) || TRECHOS[0];
const chao = s => { const t = trechoDe(s); return t.g + (s - t.de) / t.vao * t.d; };
const perto = () => { const c = chao(S.s); return Math.min(...TODAS.map(e => Math.abs(chao(e.s) - c))); };

/* ---------- desenho em papel recortado ---------- */
const poli = (c, pts, cor) => { c.fillStyle = cor; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
const ret = (c, X, Y, w, h, cor, r = 0) => { c.fillStyle = cor; c.beginPath(); c.roundRect(X, Y, w, h, r); c.fill(); };
const bola = (c, X, Y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); };
function roda(c, X, Y, r, ang) { bola(c, X, Y, r, C.tinta); bola(c, X, Y, r * .72, C.ouro); c.strokeStyle = C.tinta; c.lineWidth = r * .16; for (let i = 0; i < 3; i++) { const q = ang + i * 1.047; c.beginPath(); c.moveTo(X - Math.cos(q) * r * .7, Y - Math.sin(q) * r * .7); c.lineTo(X + Math.cos(q) * r * .7, Y + Math.sin(q) * r * .7); c.stroke(); } bola(c, X, Y, r * .2, C.tinta); }
const letra = (c, t, X, Y, tam, cor, larg, est = 'expanded') => { c.font = `900 ${tam}px Archivo`; if ('fontStretch' in c) c.fontStretch = est; c.textAlign = 'center'; c.textBaseline = 'middle'; if (larg) { const m = c.measureText(t).width; if (m > larg) c.font = `900 ${tam * larg / m}px Archivo`; } c.fillStyle = cor; c.fillText(t, X, Y); };

// X = ponta direita, Y = altura do trilho, w = largura
// rodas em coordenadas da foto (2000 px de largura): [peça, x, y, raio que gira, raio da caixa do eixo que fica parada, só abaixo de y]
const RODAS = {2024: [['roda-m', 971, 516, 97], ['roda-m', 1226, 516, 97], ['roda-m', 1463, 516, 97], ['roda-g', 1674, 571, 45], ['roda-g', 1838, 572, 45], ['roda-t', 185, 567, 51, 25, 574], ['roda-t', 358, 567, 51, 25, 574], ['roda-t', 533, 567, 51, 25, 574]],
  2025: [['roda-b', 766, 407, 84, 0, 442], ['roda-b', 1047, 406, 84, 0, 442], ['roda-b', 1323, 408, 84, 0, 442], ['roda-p', 1569, 466, 36, 0, 443]], 2026: [], 2027: []};
const BOGIE = [[205, 386], [454, 385], [1426, 386], [1667, 385]];
function biela(c, x1, y1, x2, y2, e) { for (const [cor, l, d] of [['#1b1d24', e + 5, 1.5], ['#8d949f', e, 0], ['#dfe5ee', e * .34, -e * .22]]) { c.strokeStyle = cor; c.lineWidth = l; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1 + d); c.lineTo(x2, y2 + d); c.stroke(); } }
const pino = (c, X, Y, R) => { bola(c, X, Y, R + 2, '#1b1d24'); bola(c, X, Y, R, '#aab1bc'); bola(c, X, Y, R * .5, '#e2b24a'); bola(c, X - R * .15, Y - R * .18, R * .2, '#fff3cf'); };
function rodas(c, ano, x0, y0, u, dist) {
  c.save(); c.translate(x0, y0); c.scale(u, u); const an = R => dist / (R * u);
  for (const [k, X, Y, R, r0 = 0, ym = 0] of RODAS[ano]) { c.save(); c.beginPath(); if (ym) { c.rect(X - R, ym, 2 * R, Y + R - ym); c.clip(); c.beginPath(); } c.arc(X, Y, R, 0, 7); if (r0) c.arc(X, Y, r0, 0, 7, true); c.clip('evenodd'); c.translate(X, Y); c.rotate(an(R * 1.12)); c.drawImage(red(k, 2 * R * u), -R, -R, 2 * R, 2 * R); c.restore(); }
  if (ano === 2026) for (const [X, Y] of BOGIE) { c.save(); c.beginPath(); c.rect(X - 46, Y + 10, 92, 40); c.clip(); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const q = an(44) * .5 + i * 1.047; c.strokeStyle = i % 3 ? 'rgba(20,24,34,.75)' : 'rgba(235,242,255,.85)'; c.lineWidth = 5; c.beginPath(); c.moveTo(X + Math.cos(q) * 27, Y + Math.sin(q) * 27); c.lineTo(X + Math.cos(q) * 39, Y + Math.sin(q) * 39); c.stroke(); } c.restore(); }
  if (ano === 2024) {                                                                     // bielas: os três pinos giram juntos e empurram o pistão
    const q = an(108.6), m = 43, px = Math.cos(q) * m, py = Math.sin(q) * m, cy = 444, L = 340, X2 = 1226 + px, Y2 = 516 + py, cz = X2 + Math.sqrt(L * L - (Y2 - cy) ** 2);
    biela(c, 1500, cy - 15, 1650, cy - 15, 5); biela(c, 1500, cy + 15, 1650, cy + 15, 5); biela(c, cz, cy, 1662, cy, 8);
    biela(c, 971 + px, Y2, 1463 + px, Y2, 15); biela(c, X2, Y2, cz, cy, 13);
    c.fillStyle = '#1b1d24'; c.beginPath(); c.roundRect(cz - 21, cy - 19, 42, 38, 6); c.fill(); c.fillStyle = '#9aa2ae'; c.beginPath(); c.roundRect(cz - 18, cy - 16, 36, 32, 5); c.fill();
    for (const X of [971, 1226, 1463]) pino(c, X + px, Y2, X === 1226 ? 17 : 14); pino(c, cz, cy, 9);
  }
  c.restore();
}
// X = ponta direita, Y = altura do trilho, w = largura, dist = quanto o trem andou (gira as rodas)
function loco(c, X, Y, w, ano, al = 1, dist = 0) {
  const k = 'loco-' + ano, h = w / prop(k); if (al <= 0) return; c.globalAlpha = al; c.drawImage(red(k, h), X - w, Y - h - (ano === 2027 ? h * .1 : 0), w, h);
  if (RODAS[ano]) rodas(c, ano, X - w, Y - h, w / 2000, dist); c.globalAlpha = 1;
  if (ano === 2027) luz(c, X - w * .5, Y, w * .5, 'rgba(90,190,255,.8)', .5 * al);
}
const LARG = {2024: 1, 2025: 1.2, 2026: 1.4, 2027: 1.55};                               // as mais baixas são mais compridas
const LWA = ano => cel ? LW * LARG[ano] : Math.min(LW * LARG[ano], W * .88);             // no computador a locomotiva cabe inteira na tela
const FAROL = {2024: [.057, .75], 2025: [.04, .62], 2026: [.05, .3], 2027: [.07, .42]};
function corpoVagao(c, X, Y, w, ang, k, nome, cor, carga) {                               // X = ponta direita; devolve a altura do aro
  const h = w * 700 / 1634, x0 = X - w, top = Y - h, aro = top + h * .148, u = w / 1634, hi = 823 * u, yi = Y - hi, im = red(k, hi);   // a foto tem 123 px a mais no alto, para antenas e lampiões
  for (const cx of [283, 551, 1084, 1354]) { c.save(); c.translate(x0 + cx * u, top + 583 * u); c.rotate(ang); c.drawImage(red('roda', 228 * u), -114 * u, -114 * u, 228 * u, 228 * u); c.restore(); }
  c.drawImage(im, x0, yi, w, hi);
  if (carga(x0, aro)) { const f = 217 / 823, a2 = 403 / 823; c.drawImage(im, 0, f * im.height, im.width, (a2 - f) * im.height, x0, yi + f * hi, w, (a2 - f) * hi); }
  letra(c, nome, x0 + w / 2, top + h * (nome === 'VÍDEOS' ? .435 : .395), h * (nome === 'VÍDEOS' ? .22 : .27), cor, w * .57); return aro;
}
// carga limpa: um grupo de até três objetos grandes. mx = altura com o vagão cheio; q = quanto já chegou (a ÁREA é proporcional ao número)
function objetos(c, k, x0, aro, w, mx, q) { const e = Math.sqrt(lim(0, 1, q)), p = prop(k), ch = Math.min(mx, w * .8 / p) * e, cw = ch * p; if (ch < 1) return 0; c.drawImage(red(k, Math.min(mx, w * .8 / p)), x0 + (w - cw) / 2, aro + w * .02 - ch, cw, ch); return ch; }
function vagao(c, X, Y, w, i, ang, qtd, total, th, rotulo) {
  const [id, nome] = VAG[i], h = w * 700 / 1634; 
  corpoVagao(c, X, Y, w, ang, 'vagao-' + id, nome, id === 'videos' ? C.tinta : '#fff', (x0, aro) => objetos(c, 'obj-' + id, x0, aro, w, th, total ? qtd / total : 0) > 0);
  if (!rotulo) return;                                                                    // o número fica numa plaqueta entre as rodas: não cobre a carga nem o título
  const x0 = X - w, t = fmt(qtd), tam = Math.max(cel ? 14 : 17, w * .075), ty = Y - h * .33; c.font = `900 ${tam}px Archivo`; if ('fontStretch' in c) c.fontStretch = 'normal'; const lw = c.measureText(t).width + tam * .9;
  ret(c, x0 + w / 2 - lw / 2, ty - tam * .72, lw, tam * 1.44, 'rgba(10,14,36,.88)', tam * .3); letra(c, t, x0 + w / 2, ty + tam * .06, tam, '#fff', lw - 6, 'normal');
}
const vagaoHist = (c, X, Y, w, e, ang) => corpoVagao(c, X, Y, w, ang, 'vagao-' + e.ano, e.vag, e.ano === 2023 ? '#2a1405' : '#ffe9b0', (x0, aro) => objetos(c, 'obj-' + e.ano, x0, aro, w, TH, 1) > 0);

/* ---------- estado ---------- */
const S = {loco: 2024, locoAntes: 2024, hk: -1, hx: -1, inema: false, trV: 0, pan: 0, lw: 0, salto: -1, saltoT: 9, tr: 0, ab: .35, s: S0, v: 0, alvo: 0, rodando: false, pausa: false, fila: [], cb: null, t: 0, mes: -1, capas: [], foco: ''};
let cena = 'estacao';
const PROG = {estacao: 0, chegada: 55, totais: 58, juntos: 62, tunel: 65, conta: 68, virada: 72, desfile: 57, escada: 80, bonus: 88, publicar: 92, projetos: 96, fim: 100};
let ei = -1, ET = [];
const ctl = () => { const t = ET[ei] && ET[ei].tipo, via = cena === 'viagem' && t === 'trecho'; $('#volta').hidden = cena === 'estacao'; $('#pausa').hidden = $('#vel').hidden = !via; $('#inicio').hidden = cena === 'estacao'; $('#pausado').hidden = !(via && S.pausa); };
const vai = c => { cena = c; document.body.dataset.cena = c; $('#linha i').style.width = (c === 'viagem' ? caminhado() : PROG[c]) + '%'; ctl(); };
function fitNome() { const e = $('.nomeG'); e.style.fontSize = ''; const max = parseFloat(getComputedStyle(e).fontSize), r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width, lim = innerWidth < 761 ? innerWidth * .92 : innerWidth * .33; if (w > lim) e.style.fontSize = max * lim / w + 'px'; }

function ajustaPalavra() { const b = $('#palavra b'); if (!b.textContent) return; b.style.fontSize = '100px'; const r = document.createRange(); r.selectNodeContents(b); const w = r.getBoundingClientRect().width || 1; b.style.fontSize = Math.min(100 * W * (cel ? .84 : .56) / w, H * (cel ? .13 : .14)) + 'px'; }
// placa do alto: a história das marcas (Nei, 17/12/2026: VIP no começo, CLUB em 2025, PRO em 2026)
const ERAS = [['INEMA.VIP', 'a comunidade nos grupos do Telegram'], ['INEMA.CLUB', 'o portal aberto e gratuito'], ['INEMA.PRO', 'a área do assinante']];
// INEMA.CLUB: domínio registrado em 23/04/2025 → placa a partir de mai/2025; INEMA.PRO: monorepo em 27/04/2026 → abr/2026 (Nei, 17/12/2026)
const caminhado = () => 2 + 53 * (S.s - S0) / (N - S0), barra = () => { $('#linha i').style.width = caminhado() + '%'; };
function anosPassam() { const q = (S.s - S0) / PASSO, i = lim(0, HIST.length - 1, Math.floor(q)), de = HIST[i].ano, ate = i + 1 < HIST.length ? HIST[i + 1].ano : ESTS[0].ano, ano = Math.round(de + (ate - de) * lim(0, 1, (q - i - .1) / .8)), p = $('#palavra'); if (S.foco === 'a' + ano) return; p.dataset.era = 'ano'; const novo = !String(S.foco).startsWith('a'); S.foco = 'a' + ano; p.firstChild.textContent = ano; p.lastChild.textContent = `próxima estação: ${ate}`; if (novo) ajustaPalavra(); if (S.rodando) nota(700 + (ano % 10) * 40, .06, 'square', .03); }
const eraDe = m => CAM[m].m < '2025-05' ? 0 : CAM[m].m < '2026-04' ? 1 : 2;
function placa(e) { if (S.foco === e) return; S.foco = e; const p = $('#palavra'); p.dataset.era = e; p.firstChild.textContent = ERAS[e][0]; p.lastChild.textContent = ERAS[e][1]; ajustaPalavra(); p.classList.remove('bate'); void p.offsetWidth; p.classList.add('bate'); batida(); }
function foco(k) { if (S.foco === k) return; S.foco = k; const v = VAG.find(q => q[0] === k), p = $('#palavra'); p.firstChild.textContent = v[1]; ajustaPalavra(); p.classList.remove('bate'); void p.offsetWidth; p.classList.add('bate'); batida(); }

/* capas reais saem da chaminé */
const IMG = {}; const pega = u => IMG[u] || (IMG[u] = Object.assign(new Image(), {src: u.replace('/hqdefault.', '/mqdefault.')}));
const capasDe = i => CAM[i] ? (CAM[i].dest.length ? CAM[i].dest.map(d => d.img) : CAM[i].lives) : [];
function fumacaVelha(i) { const c = capasDe(i), q = cel ? 2 : 3; for (let j = 0; j < q; j++) if (c[j]) S.capas.push({img: pega(c[j]), n: -j * .42, r: rnd(i*7+j) - .5, y: rnd(i*3+j*5), k: i*9+j}); for (let j = 1; j < 3; j++) capasDe(i + j).slice(0, 3).forEach(pega); }

// o trem é maior que a tela: a câmera passeia por ele durante a viagem e volta à locomotiva nas estações
const nVag = () => S.inema ? VAG.length : S.hk + 1;
// a distância nunca muda. Entre uma estação e outra o trem se adianta, os vagões passam, e ele volta ao lugar antes de parar
const suave = q => { q = lim(0, 1, q); return q * q * (3 - 2 * q); };
const SPN = () => SP * 1.9, IDA = .42;
const passeio = () => {
  if (cena === 'desfile' || cena === 'juntos') return S.pan; if (cena !== 'viagem') return 0;
  const t = trechoDe(S.s), vao = t.d, u = (S.s - t.de) / t.vao; if (u >= 1) return 0;
  const sobra = Math.max(0, S.lw + nVag() * VW - FRENTE() + W * .05);
  // na volta ele recua na tela mais devagar que o chão, para nunca parecer que anda de ré
  return Math.min(sobra, .7 * SPN() * vao * (1 - IDA) / 1.5) * (u < IDA ? suave(u / IDA) : 1 - suave((u - IDA) / (1 - IDA)));
};
// ponta da locomotiva parada: no computador sobra ar na frente, e a borda esquerda não corta o nome do vagão (o Noel fica ali)
const FRENTE = () => W * (cel ? .985 : .915), trainX = () => FRENTE() + passeio(), trainY = () => H * (cel ? .8 : .85);

// cenário: uma tira só, do centro de uma estação ao centro da outra (pano-*), sem emenda e sem lugar repetido
const tela0 = () => { const c = document.createElement('canvas'); return {c, z: c.getContext('2d')}; }, LUA = tela0(), MASC = tela0();
const cenario = k => TODAS[k].ano + (TODAS[k].ano === 2023 && TODAS[k + 1].ano !== 2024 ? '-' + TODAS[k + 1].ano : '');
function desenhaCeu() {
  const h = Math.max(H * (cel ? 1 : 1.08), W / 1.777), w = h * 1672 / 941, topo = cel ? 0 : (H - h) / 2, tr = trechoDe(S.s), i = TRECHOS.indexOf(tr), u = (S.s - tr.de) / tr.vao, ul = TRECHOS.length - 1; a.imageSmoothingQuality = 'high';
  const pw = h * 6352 / 941, passo = pw - w, vis = [];                                     // passo = distância entre os centros de duas estações
  for (let k = Math.max(0, i - 1); k <= Math.min(ul, i + 1); k++) { const c0 = W / 2 + (k - i - u) * passo, e = Math.max(0, k ? c0 : 0), d = Math.min(W, k < ul ? c0 + passo : W); if (d > e) vis.push([k, c0 - w / 2, Math.max(0, e - 1), d]); }
  const pinta = (z, im, X, e, d, alt, dx = 0, dy = 0) => { const ep = im.naturalWidth / pw; z.drawImage(im, (e - X) * ep, 0, (d - e) * ep, im.naturalHeight, e - dx, topo - dy, d - e, alt); };
  for (const [k, X, e, d] of vis) pinta(a, ART['pano-' + cenario(k)], X, e, d, h);
  // a lua fica parada na tela e passa por trás de tudo; depois de 2023 o céu é da aurora e ela sai aos poucos
  const al = i < HIST.length - 1 ? 1 : i === HIST.length - 1 ? lim(0, 1, 1 - u / .16) : 0; if (!al) return;
  const R = H * (cel ? .03 : .042), lx = W * .78, ly = H * (cel ? .275 : .15), T = R * 4, q = 1.5, x0 = lx - T, y0 = ly - T;
  for (const o of [LUA, MASC]) { o.c.width = o.c.height = 2 * T * q; o.z.scale(q, q); }
  for (const [k, X, e, d] of vis) { const m = ART['ceu-' + cenario(k)], e1 = Math.max(e, x0), d1 = Math.min(d, x0 + 2 * T); if (d1 > e1) pinta(MASC.z, m, X, e1, d1, m.naturalHeight * pw / m.naturalWidth, x0, y0); }
  luz(LUA.z, T, T, T, 'rgba(190,215,255,.7)', .7); LUA.z.drawImage(ART.lua, T - R, T - R, 2 * R, 2 * R); LUA.z.globalCompositeOperation = 'destination-in'; LUA.z.drawImage(MASC.c, 0, 0, 2 * T, 2 * T);
  a.globalAlpha = al; a.drawImage(LUA.c, x0, y0, 2 * T, 2 * T); a.globalAlpha = 1;
}
function trilho() {
  const y = trainY(), e = Math.max(3, H * .006), dm = H * .045, x0 = 0, lg = W, of = ((chao(S.s) * SPN() + x0) % dm + dm) % dm;
  const gr = g.createLinearGradient(0, y - e, 0, y + H * .05); gr.addColorStop(0, 'rgba(18,24,46,.0)'); gr.addColorStop(.18, 'rgba(16,20,38,.8)'); gr.addColorStop(.55, 'rgba(24,32,60,.55)'); gr.addColorStop(1, 'rgba(24,32,60,0)'); g.fillStyle = gr; g.fillRect(x0, y - e, lg, H * .05 + e);
  for (let X = x0 - of; X < x0 + lg + dm; X += dm) { g.fillStyle = '#2c1f1b'; g.fillRect(X, y + e * 1.1, dm * .5, e * 1.7); g.fillStyle = 'rgba(214,228,255,.75)'; g.fillRect(X, y + e * .9, dm * .5, e * .45); }
  const m = g.createLinearGradient(0, y, 0, y + e * 1.1); m.addColorStop(0, '#f4f8ff'); m.addColorStop(.3, '#9fb0cf'); m.addColorStop(.6, '#4a5676'); m.addColorStop(1, '#161c30'); g.fillStyle = m; g.fillRect(x0, y, lg, e * 1.1);
}
function vapor(X, Y, tam, forca, dir) { for (let i = 0; i < 9; i++) { const t = (S.t * .55 + i / 9) % 1, z = tam * (.35 + t * 1.5); g.globalAlpha = (1 - t) * Math.min(1, t * 6) * forca; g.drawImage(nuvem, X - t * tam * dir - z / 2 + Math.sin(i * 9 + S.t) * tam * .1, Y - t * tam * 1.3 - z / 2, z, z); } g.globalAlpha = 1; }
function quadroEra(c, w) {                                                                // janela do portal, publicação ou vídeo vertical
  const tt = c.ep === 'tiktok', h = tt ? w * 1.5 : w * .68, b = Math.max(2, w * .02), top = c.ep === 'aventuras' ? w * .085 : c.ep === 'facebook' ? w * .11 : 0; if (tt) w *= .85;
  g.shadowColor = 'rgba(0,0,20,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = tt ? '#0c0d18' : '#fff'; g.beginPath(); g.roundRect(-w / 2 - b, -h / 2 - b - top, w + 2 * b, h + 2 * b + top, b * 2); g.fill(); g.shadowColor = 'transparent';
  const im = c.img, q = Math.min(im.naturalWidth / w, im.naturalHeight / h); g.drawImage(im, (im.naturalWidth - w * q) / 2, (im.naturalHeight - h * q) / 2, w * q, h * q, -w / 2, -h / 2, w, h);
  if (w < 60) return; g.textAlign = 'left'; g.textBaseline = 'middle';
  if (c.ep === 'aventuras') { ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => bola(g, -w / 2 + top * (.55 + i * .75), -h / 2 - top * .55, top * .22, k)); g.font = `700 ${top * .62}px Archivo`; if ('fontStretch' in g) g.fontStretch = 'normal'; g.fillStyle = '#3b4a6b'; g.fillText('aventuras.inema.club', -w / 2 + top * 3, -h / 2 - top * .5); }
  if (c.ep === 'facebook') { bola(g, -w / 2 + top * .55, -h / 2 - top * .55, top * .34, '#1877f2'); g.font = `800 ${top * .5}px Archivo`; if ('fontStretch' in g) g.fontStretch = 'normal'; g.fillStyle = '#1c2b4a'; g.fillText('Nei Maldaner', -w / 2 + top * 1.1, -h / 2 - top * .52); }
}
function desenhaCena(dt) {
  S.ab += ((cena === 'estacao' ? .5 : 1) - S.ab) * Math.min(1, dt * 3); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
  const tx = trainX(), ty = trainY(), mesF = lim(0, N - 1, Math.floor(S.s)), pt = perto();
  $('#palavra').style.opacity = lim(0, 1, (pt - .75) / .5);
  // capas reais saem do trem
  const fx = tx - LW * .3, fy = ty - LW * .26, gr = cel ? W * .46 : Math.min(W * .17, 260), op = lim(0, 1, (pt - .5) / .4) * (S.s < 0 ? 1 : lim(0, 1, 1.6 - passeio() / (LW * .4)));   // no INEMA as capas saem com a chaminé à vista; quando passam os vagões, só a carga e o número
  for (const c of S.capas) { c.n += dt * Math.max(.8, VEL); if (c.n < 0) continue; const t = c.n / 4.6, e = 1 - (1 - t) ** 2, X = Math.min(fx, W * 1.05) - t * W * 1.1, Y = fy - e * (fy - H * (.4 + .09 * c.y)), w = 14 + (gr - 14) * Math.min(1, t * 3.2); g.save(); g.globalAlpha = op; g.translate(X, Y); g.rotate(c.r * .3 + Math.sin(c.n * 2 + c.k) * .05); if (c.ic) { reacao(g, c.k, w * (cel ? .13 : .15), c.ic); g.restore(); continue; } if (c.ep && c.img.naturalWidth) { quadroEra(c, w * (c.ep === 'aventuras' ? 1.05 : .8)); g.restore(); continue; } if (c.img.complete && c.img.naturalWidth) { const h = w * .56, b = Math.max(2, w * .018); g.shadowColor = 'rgba(0,0,20,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = '#fff'; g.fillRect(-w/2 - b, -h/2 - b, w + b*2, h + b*2); g.shadowColor = 'transparent'; const iw = c.img.naturalWidth, ih = c.img.naturalHeight, sh = Math.min(ih, iw * .56), sw = sh / .56; g.drawImage(c.img, (iw-sw)/2, (ih-sh)/2, sw, sh, -w/2, -h/2, w, h); } g.restore(); }
  S.capas = S.capas.filter(c => c.n < 4.7);
  const CH = chao(S.s);
  trilho();
  const sombra = (X, w) => { g.save(); g.translate(X - w / 2, ty + H * .006); g.scale(1, H * .02 / (w * .56)); const q = g.createRadialGradient(0, 0, w * .3, 0, 0, w * .56); q.addColorStop(0, 'rgba(4,8,24,.62)'); q.addColorStop(1, 'rgba(4,8,24,0)'); g.fillStyle = q; g.fillRect(-w * .56, -w * .56, w * 1.12, w * 1.12); g.restore(); };
  const lwa = LWA(S.loco), hn = S.hk - ((S.hv || 0) > .5 ? 1 : 0); S.hv = Math.max(0, (S.hv || 0) - dt / 1.6); S.lw += (lwa - S.lw) * Math.min(1, dt * 4); S.hx = hn; S.trV = Math.max(0, S.trV - dt / 1.8); S.saltoT += dt;
  const vx = i => tx - S.lw * .995 - i * VW * 1.005, verInema = S.inema && S.trV <= .5, tot = verInema ? VAG.length : S.inema ? HIST.length : hn + 1;
  sombra(tx, lwa); for (let i = 0; i < tot; i++) sombra(vx(i), VW);
  const tq = trechoDe(S.s), mov = Math.min(1, S.v * tq.d / tq.vao * 1.3), bal = i => RM ? 0 : Math.sin(S.t * 11 + i * 1.7) * .7 * mov, dist = CH * SPN() + passeio(), ang = dist / (VW * .133);
  if (verInema) for (let i = VAG.length - 1; i >= 0; i--) { const X = vx(i); if (X < -4 || X - VW > W) continue; const pulo = S.salto === i ? 1 + .32 * Math.exp(-3.2 * S.saltoT) * Math.cos(S.saltoT * 13) : 1; vagao(g, X, ty + bal(i), VW, i, ang, val(VAG[i][0], S.s), HOJE[VAG[i][0]], TH * S.ab * pulo, cena !== 'estacao' && cena !== 'desfile' && cena !== 'juntos' && S.s > -.6 && X - VW > -VW * .3 && (!cel || X < W + VW * .25)); }
  else for (let j = 0; j < tot; j++) { const X = vx((S.inema ? HIST.length - 1 : S.hx) - j); if (X < -4 || X - VW > W) continue; vagaoHist(g, X, ty + bal(j), VW, HIST[j], ang); }
  S.tr = Math.max(0, (S.tr || 0) - dt / 1.8); const tr = S.tr, vira = tr > .5;               // troca de locomotiva dentro do vapor
  const ly = ty + bal(9) * .7; if (tr) { const q = lim(0, 1, (tr - .4) / .2); loco(g, tx, ly, LWA(S.locoAntes), S.locoAntes, q, dist); loco(g, tx, ly, lwa, S.loco, 1 - q, dist); } else loco(g, tx, ly, lwa, S.loco, 1, dist);
  const lv = vira ? S.locoAntes : S.loco, [px, py] = FAROL[lv], lv2 = LWA(lv), fxl = tx - lv2 * px, fyl = ly - lv2 / prop('loco-' + lv) * py;
  luz(g, fxl, fyl, LW * .3, 'rgba(255,236,190,.95)', .42 + .06 * Math.sin(S.t * 7)); luz(g, fxl + LW * .1, fyl, LW * .6, 'rgba(255,226,160,.4)', .2);
  if (lv === 2024) vapor(tx - LW * .14, ly - LW / prop('loco-2024') * .97, LW * .24, .9, .4 + 2.6 * mov);
  if (lv === 2027 || tr) for (let i = 0; i < (tr ? 90 : 46); i++) { const t = (S.t * (.25 + .3 * rnd(i)) + rnd(i + 7)) % 1, z = (2 + 7 * rnd(i + 3)) * (1 - t) * (tr ? 1.8 : 1), X = tx - LW * rnd(i + 11) - t * LW * .5, Y = ly - LW * .3 * rnd(i + 19) - t * H * .07; g.globalAlpha = (1 - t) * (tr ? Math.sin(tr * 3.14) : .8); g.drawImage(brilho(i % 3 ? C.ouro : '#8fd8ff'), X - z, Y - z, z * 2, z * 2); } g.globalAlpha = 1;
  const pt0 = lim(0, 1, 1 - mov) * .35; vapor(tx - LW * .3, ty + 4, LW * .22, Math.max(pt0, tr ? Math.sin(tr * 3.14) : 0), .5);
  if (tr) { const f = Math.sin(tr * 3.14); for (let i = 0; i < 18; i++) { const z = LW * (.3 + .3 * rnd(i)); g.save(); g.globalAlpha = Math.min(1, f * 1.25) * (.5 + .4 * rnd(i + 5)); g.translate(tx - LW * ((i * .618) % 1), ly - LW * (.02 + .24 * rnd(i + 21)) - (1 - tr) * LW * .14); g.rotate(i + S.t * .35 * (i % 2 ? 1 : -1)); g.drawImage(nuvem, -z / 2, -z / 2, z, z); g.restore(); } luz(g, tx - LW * .5, ly - LW * .12, LW * .75, 'rgba(255,206,110,.8)', f * .28); }
  if (S.trV) { const f = Math.sin(S.trV * 3.14), n = 26, larg = VW * VAG.length; for (let i = 0; i < n; i++) { const z = VW * (.7 + .6 * rnd(i)); g.save(); g.globalAlpha = Math.min(1, f * 1.4) * (.55 + .4 * rnd(i + 5)); g.translate(tx - S.lw - larg * ((i * .618) % 1), ly - VW * (.1 + .5 * rnd(i + 21))); g.rotate(i + S.t * .3 * (i % 2 ? 1 : -1)); g.drawImage(nuvem, -z / 2, -z / 2, z, z); g.restore(); } }
  if (S.hv && !RM) { const f = Math.sin(S.hv * 3.14); for (let i = 0; i < 22; i++) { const z = VW * (.6 + .5 * rnd(i)); g.save(); g.globalAlpha = Math.min(1, f * 1.5) * (.6 + .4 * rnd(i + 5)); g.translate(tx - S.lw - VW * (1.08 * ((i * .618) % 1) - .04), ly - VW * (.05 + .5 * rnd(i + 21))); g.rotate(i + S.t * .3 * (i % 2 ? 1 : -1)); g.drawImage(nuvem, -z / 2, -z / 2, z, z); g.restore(); } }   // o vagão novo sai do vapor
  if (cena === 'desfile' && S.salto >= 0 && !RM) { const X = vx(S.salto) - VW / 2, Y = ty - VW * .4 - TH, t = S.saltoT; if (t < 1.6) for (let i = 0; i < 70; i++) { const an = -1.57 + (rnd(i) - .5) * 2.6, v = VW * (.5 + 1.3 * rnd(i + 40)), z = (3 + 7 * rnd(i + 9)) * (1 - t / 1.6); g.globalAlpha = 1 - t / 1.6; g.drawImage(brilho([C.ouro, '#ffffff', VAG[S.salto][2]][i % 3]), X + Math.cos(an) * v * t - z, Y + Math.sin(an) * v * t + VW * .75 * t * t - z, z * 2, z * 2); } g.globalAlpha = 1; }
  // Papai Noel: sempre no mesmo ponto da tela, sem deslizar nem balançar. Aparece quando o trem para e some quando ele parte
  const est = S.rodando ? null : TODAS.find(e => Math.abs(e.s - S.s) < 1e-4), some = !est || cena === 'desfile' || cena === 'juntos';
  if (est && est.ano !== S.nk) { S.nk = est.ano; S.na = 0; } S.na = lim(0, 1, (S.na || 0) + (some ? -dt / .35 : dt / .45));
  if (S.na > 0 && S.nk) {
    const k = 'noel-' + S.nk, h = PESSOA, w = h * prop(k), Y = S.ny = H * (cel ? .975 : .99), X = S.nx = W * (cel ? .2 : H < 521 ? .45 : .41);
    g.globalAlpha = S.na; g.save(); g.translate(X, Y); g.scale(1, .13); const s = g.createRadialGradient(0, 0, 0, 0, 0, w * .55); s.addColorStop(0, 'rgba(6,12,36,.7)'); s.addColorStop(1, 'rgba(6,12,36,0)'); g.fillStyle = s; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore();
    g.drawImage(red(k, h), X - w / 2, Y - h, w, h); g.globalAlpha = 1;
  }
  // meses na neve
  for (let i = Math.max(0, mesF - 2); i < Math.min(N, mesF + 3) && cena === 'viagem' && S.s >= 0; i++) { const vao = SPN(), X = W * .83 + (chao(i + .5) - CH) * vao; if (X < -vao || X > W + vao) continue; const [m, , an] = CAM[i].nome.split(' '), lon = lim(0, 1, (pt - .55) / .4); g.globalAlpha = .92 * lon; letra(g, `${m.toUpperCase()} ${an}`, X, ty + (H - ty) * .62, Math.min(vao * .1, (H - ty) * .42), '#17306b', vao * .84); g.globalAlpha = 1; }
  // neve em duas distâncias
  if (!RM) for (let i = 0; i < (cel ? 70 : 130); i++) { const pr = rnd(i + 2), z = pr > .93 ? 9 + 12 * rnd(i + 8) : 1.6 + 3.2 * pr, X = ((rnd(i) * W * 1.3 - S.t * (18 + 40 * pr) - CH * SP * (.35 + pr * .7)) % (W + 40) + W + 40) % (W + 40) - 20, Y = (rnd(i + 90) * H + S.t * (34 + 70 * pr)) % (H + 30) - 15; g.globalAlpha = pr > .93 ? .3 : .85; g.drawImage(floco, X - z, Y - z, z * 2, z * 2); } g.globalAlpha = 1;
}
const floco = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const z = c.getContext('2d'), gr = z.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = gr; z.fillRect(0, 0, 32, 32); return c; })();
const LOCOS = {2024: 'a vapor', 2025: 'aerodinâmica', 2026: 'de alta velocidade', 2027: 'de luz'};
const anoDoTrem = () => { if (S.s < 0 && !S.inema) return 2024; let y = ESTS[0].ano; for (const e of ESTS) if (e.s <= S.s + .001) y = e.ano; return y; };
function trocaLoco(ano, ja) { if (S.loco === ano) return; S.locoAntes = S.loco || ano; S.loco = ano; if (ja || RM) { S.tr = 0; return; } S.tr = 1; ruido(1.4, 1800, .25); [659, 784, 988, 1319].forEach((f, i) => nota(f, .8, 'sine', .08, .5 + i * .1)); }

/* ---------- viagem ---------- */
const DUR = lim(2.3, 4.2, 64 / N), VELS = [[.6, 'devagar'], [1, 'normal'], [1.8, 'rápida']];
let VEL = 1, vi = 1;
const j26 = CAM.findIndex(m => m.m === '2026-01');
const P1 = j26 > 1 ? j26 : Math.max(.5, Math.floor(N / 2)), I20 = HIST.findIndex(e => e.ano === 2020);   // cidade e profissão são perguntadas na estação de 2020 (Nei, 22/12/2026)
let chug = 0;
// o que sai do trem em cada época: 2000 a 2010, fotos do portal Aventuras; 2010 a 2020, Facebook; depois, TikTok e Facebook
const epoca = () => { const a = HIST[lim(0, HIST.length - 1, Math.floor((S.s - S0) / PASSO + 1e-6))].ano; return a < 2000 ? '' : a < 2010 ? 'aventuras' : a < 2020 ? 'facebook' : (S.capI || 0) % 3 ? 'tiktok' : 'facebook'; };
function reacao(c, k, z, ep) {                                                            // curtida, coração, nota e vídeo, desenhados
  const t = ep === 'facebook' ? k % 2 : k % 3 + 1; c.lineJoin = c.lineCap = 'round';
  if (t < 2) { const gr = c.createLinearGradient(0, -z, 0, z); gr.addColorStop(0, t ? '#ff6b81' : '#4aa3ff'); gr.addColorStop(1, t ? '#e0245e' : '#1664e0'); c.shadowColor = 'rgba(0,0,30,.5)'; c.shadowBlur = z * .4; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, z, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#fff'; c.beginPath();
    if (t) { c.moveTo(0, z * .55); c.bezierCurveTo(-z * .95, -z * .1, -z * .45, -z * .75, 0, -z * .25); c.bezierCurveTo(z * .45, -z * .75, z * .95, -z * .1, 0, z * .55); }
    else { c.roundRect(-z * .58, -z * .08, z * .26, z * .56, z * .06); c.moveTo(-z * .24, z * .46); c.lineTo(-z * .24, -z * .06); c.lineTo(z * .02, -z * .62); c.quadraticCurveTo(z * .26, -z * .62, z * .2, -z * .3); c.lineTo(z * .14, -z * .12); c.lineTo(z * .46, -z * .12); c.quadraticCurveTo(z * .64, -z * .08, z * .58, z * .12); c.lineTo(z * .44, z * .4); c.quadraticCurveTo(z * .38, z * .5, z * .24, z * .5); }
    c.fill(); return; }
  if (t === 2) { for (const [d, cor] of [[-z * .07, '#25f4ee'], [z * .07, '#fe2c55'], [0, '#fff']]) { c.strokeStyle = c.fillStyle = cor; c.lineWidth = z * .22; c.beginPath(); c.moveTo(d + z * .2, z * .5); c.lineTo(d + z * .2, -z * .9); c.quadraticCurveTo(d + z * .3, -z * .45, d + z * .8, -z * .4); c.stroke(); c.beginPath(); c.ellipse(d - z * .12, z * .55, z * .36, z * .28, -.3, 0, 7); c.fill(); } return; }
  c.shadowColor = 'rgba(0,0,30,.5)'; c.shadowBlur = z * .4; const gv = c.createLinearGradient(0, -z * 1.5, 0, z * 1.5); gv.addColorStop(0, '#2a2f55'); gv.addColorStop(1, '#11142c'); c.fillStyle = gv; c.beginPath(); c.roundRect(-z * .85, -z * 1.45, z * 1.7, z * 2.9, z * .22); c.fill(); c.shadowColor = 'transparent'; c.lineWidth = z * .07; c.strokeStyle = '#25f4ee'; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-z * .28, -z * .42); c.lineTo(z * .46, 0); c.lineTo(-z * .28, z * .42); c.closePath(); c.fill();
}
function anda(dt) {
  if (!S.rodando || S.pausa) { S.v = 0; return; }
  const hist = S.s < 0, tr = trechoDe(S.s), dur = Math.max(DUR * (hist ? 0 : 1), TEMPO / tr.vao) / VEL, falta = S.alvo - S.s, vm = 1 / dur;
  if (RM) { S.passo = (S.passo || 0) + dt; if (S.passo > dur) { S.passo = 0; S.s = Math.min(S.alvo, Math.floor(S.s + 1)); } }
  else { S.v = Math.min(vm, S.v + vm * dt / 1.8, Math.sqrt(vm * Math.max(0, falta)) + vm * .05); S.s = Math.min(S.alvo, S.s + S.v * dt); }
  chug += dt * S.v * dur; if (chug > .19) { chug = 0; ruido(.09, 500 + 300 * Math.random(), .07); }
  if (hist) { anosPassam(); barra(); S.capT = (S.capT || 0) + dt * VEL; const ep = epoca(); if (ep && S.v > .02 && S.capT > (ep === 'aventuras' ? (cel ? .9 : .8) : cel ? 1.8 : 1.5)) { S.capT = 0; const i = S.capI = (S.capI || 0) + 1, l = FOTOS_ERA[ep] || []; if (l.length && (ep === 'aventuras' || i % 2)) S.capas.push({img: l[i % l.length], ep, n: 0, r: rnd(i * 7) - .5, y: 1 + (i % 3) * .65 + rnd(i * 3) * .2, k: i}); else if (ep !== 'aventuras') S.capas.push({ic: ep, n: 0, r: rnd(i * 7) - .5, y: rnd(i * 3) * 2.4 - 1, k: i}); } } else {
  const m = Math.min(N - 1, Math.floor(S.s)); S.capT = (S.capT || 0) + dt * VEL; if (S.capT > (cel ? 1.05 : .7) && S.v > .02) { S.capT = 0; const pool = [...new Set([...capasDe(m), ...capasDe(m + 1)])]; if (pool.length) { const u = pool[(S.capI = (S.capI || 0) + 1) % pool.length]; S.capas.push({img: pega(u), n: 0, r: rnd(S.capI * 7) - .5, y: rnd(S.capI * 3), k: S.capI}); } }
  if (m !== S.mes) { S.mes = m; placa(eraDe(m)); for (let j = 0; j < 3; j++) capasDe(m + j).forEach(pega); sino(m); }
  barra(); }
  if (S.s >= S.alvo - 1e-4) { S.s = S.alvo; S.rodando = false; S.v = 0; const f = S.cb; S.cb = null; f && f(); }
}
const ate = p => new Promise(r => { S.alvo = p; S.cb = r; S.rodando = true; });
const espera = ms => new Promise(r => { const t0 = performance.now(); S.pulaEsp = r; (function f() { if (performance.now() - t0 >= ms) r(); else setTimeout(f, 40); })(); });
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
const atualizaPalavra = () => { const m = Math.min(N - 1, Math.floor(S.s)); S.foco = ''; if (S.s >= 0) placa(eraDe(m)); else anosPassam(); barra(); trocaLoco(anoDoTrem(), true); };
const COR = {telegram: ['#229ED9', '#1577a8', C.papel], lives: [C.cereja, '#b01c21', C.papel], videos: [C.ouro, '#f09a00', C.tinta], cursos: ['#0b7a5b', '#005540', C.papel], projetos: [C.mar, '#1833a8', C.papel], topicos: [C.papel, '#f2cf8c', C.tinta]};
const NOTA = {telegram: 'Mensagens nos 30 grupos do INEMA no Telegram. Estimativa por baixo pelo número da mensagem em cada grupo, até o último tópico aberto; inclui avisos automáticos e mensagens apagadas.', videos: 'Publicados nos 12 canais do INEMA, contados a partir de março de 2026. Inclui cortes das lives.', topicos: 'Discutidos na comunidade. Guarde este número: ele volta à meia-noite.', lives: 'A mesma live em vários canais conta uma vez só.'};
const TOT = [...VAG.map(v => [v[0], v[1]]), ['topicos', 'ASSUNTOS']].filter(([k]) => DELTA(k) > 0);

const trecho = (nome, de, ate_, depois) => ({nome, tipo: 'trecho', de, ate: ate_, run: async g => { vai('viagem'); await ate(ate_); if (!vivo(g)) return; if (depois) await depois(); return 'segue'; }});
const pagina = n => ({nome: 'p' + n, tipo: 'bilhete', run: async g => {
  if (n > 1) { S.inema = false; S.s = HIST[I20].s; S.v = 0; S.hk = I20; S.trV = S.tr = 0; trocaLoco(2024, true); }
  vai('viagem'); if (n === 1) chips(); folha(n);
  const b = await clique(n === 1 ? '#p1ok' : `#p${n} [data-v]`); if (!vivo(g)) return;
  if (n === 2) eu.cidade = b.dataset.v === '0' ? '' : $('#cidade').value.trim();
  if (n === 3) { if (b.dataset.v === '0') eu.prof = ''; else if ($('#profOutra').value.trim()) eu.prof = $('#profOutra').value.trim(); }
  folha(0); return 'segue'; }});
const etapa = (nome, run, extra) => ({nome, tipo: nome, run, ...extra});

// desfile: a câmera corre pelo trem, vagão por vagão, e cada um solta o seu número (toque para adiantar)
async function desfileRun(g) {
  const d = $('#desfile'), lista = VAG.map((v, i) => [v, i]).filter(([v]) => DELTA(v[0]) > 0); let toque = false; d.onclick = () => { toque = true; };
  S.inema = true; S.trV = 0; S.s = N; S.pan = 0; S.salto = -1; trocaLoco(2027, true); vai('desfile'); $('#dDe').textContent = `Chegou desde ${CAM[0].nome}`;
  for (const [v, i] of lista) {
    const alvo = W * .5 + VW / 2 + S.lw * .995 + i * VW * 1.005 - FRENTE(), de = S.pan, tot = DELTA(v[0]), num = $('#dNum'), nome = $('#dNome'), anda = RM ? 1 : 400, dura = 950; toque = false;
    num.textContent = fmt(tot); num.style.fontSize = ''; { const rg = document.createRange(); rg.selectNodeContents(num); const w = rg.getBoundingClientRect().width, mx = innerWidth * .92; if (w > mx) num.style.fontSize = parseFloat(getComputedStyle(num).fontSize) * mx / w + 'px'; }
    num.textContent = '0'; nome.textContent = v[1]; nome.style.background = v[2]; nome.style.color = v[0] === 'videos' ? C.tinta : '#fff'; ruido(.4, 700, .15);
    await new Promise(r => { const t0 = performance.now(); let bateu = false; (function q() { if (!vivo(g)) return r(); const t = performance.now() - t0, p = Math.min(1, t / anda), e = 1 - (1 - p) ** 3; S.pan = de + (alvo - de) * e;
      if (p >= 1 && !bateu) { bateu = true; S.salto = i; S.saltoT = 0; batida(); sino(i); d.classList.remove('bate'); void d.offsetWidth; d.classList.add('bate'); }
      num.textContent = fmt(tot * lim(0, 1, (t - anda * .4) / 620)); if (t > anda + dura || (toque && p >= 1)) { num.textContent = fmt(tot); r(); } else requestAnimationFrame(q); })(); }); if (!vivo(g)) return;
  }
  return 'segue';
}
async function juntosRun(g) {                                                             // todos os números juntos, antes do túnel
  vai('juntos'); $('#jDe').textContent = `De ${CAM[0].nome} até ${ATE}`;
  $('#jGrade').replaceChildren(...TOT.map(([k, nome], i) => { const d = document.createElement('div'); d.className = 'tile'; Object.assign(d.style, {background: COR[k][0], color: COR[k][2], animationDelay: i * .12 + 's'}); d.innerHTML = `<strong data-k="${k}">0</strong><span>${nome}</span>`; return d; }));
  batida(); const t0 = performance.now();
  (function q() { if (!vivo(g)) return; const p = RM ? 1 : Math.min(1, (performance.now() - t0) / 1800), e = 1 - (1 - p) ** 3; $$('#jGrade strong').forEach(s => s.textContent = fmt(DELTA(s.dataset.k) * e)); if (p < 1) requestAnimationFrame(q); else [523, 659, 784].forEach((f, i) => nota(f, .6, 'triangle', .1, i * .08)); })();
  await clique('#jSegue'); return 'segue';
}
/* ---------- virada: uma faísca por assunto ---------- */
const AL = [['AL1','Você faz sozinho. A IA não entra.'],['AL2','A IA ajuda. Você pergunta, ela responde, você faz.'],['AL3','A IA colabora. Vocês vão juntos, passo a passo.'],['AL4','A IA conduz. Você só revisa antes de sair.'],['AL5','A IA roda sozinha. Você cuida de outra coisa.']];
const deg = i => { const w = W * .9 / 6; return {x: W * .05 + i * w, w: w - 5, y: H * (H < 520 ? .8 - i * .1 : cel ? .84 - i * .075 : .87 - i * .138)}; };
let K = null, F = null, L27 = []; const FRASE0 = $('#fraseAl').textContent;
// fogos: foguetes com rastro, 5 explosões de formas diferentes, estalinhos e clarão; uma faísca por assunto, que depois pousa na escada
const BRILHO = {}; const brilho = cor => { if (BRILHO[cor]) return BRILHO[cor]; const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'), gr = k.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.1, cor); gr.addColorStop(.42, cor + '66'); gr.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = gr; k.fillRect(0, 0, 32, 32); return BRILHO[cor] = c; };
const BOCAS = [[.5, .36, .8, 'peonia'], [.2, .3, 1.15, 'anel'], [.8, .27, 1.4, 'palmeira'], [.34, .18, 1.75, 'chuva'], [.66, .46, 2.05, 'estalo']];
const PALETA = [[C.ouro, '#ffffff', C.cereja], ['#5f86ff', '#9fe7ff', '#ffffff'], ['#27c491', C.ouro, '#b6ffdf'], ['#ffcf6b', '#ffb02e', '#fff3c4'], [C.cereja, '#ff8fb1', C.ouro]];
const FORMA = 3.5;                                                                        // quando as faíscas começam a escrever 2027
function letreiro(n, txt = '2027') {                                                                   // n pontos dentro do desenho de "2027"
  const c = document.createElement('canvas'), w = c.width = 700, h = c.height = 240, k = c.getContext('2d', {willReadFrequently: true}); k.font = '900 230px Archivo'; if ('fontStretch' in k) k.fontStretch = cel ? 'normal' : 'expanded'; k.textAlign = 'center'; k.textBaseline = 'middle'; const m = k.measureText(txt).width; if (m > w - 20) k.font = `900 ${230 * (w - 20) / m}px Archivo`; k.fillText(txt, w / 2, h / 2 + 10);
  const px = k.getImageData(0, 0, w, h).data, l = []; for (let y = 0; y < h; y += 3) for (let X = 0; X < w; X += 3) if (px[(y * w + X) * 4 + 3] > 128) l.push([X / w - .5, y / h - .5]);
  return Array.from({length: n}, (_, i) => l[Math.floor((i + Math.random()) / n * l.length) % l.length]);
}
const CORES = ['#ffc14d', '#ff4d5e', '#5aa0ff', '#3fe0a0', '#ffffff', '#ff7ac8', '#a97bff'];
const TIPOS = {                                                                           // [partículas, velocidade, arrasto, gravidade, vida, rastro]
  peonia: [120, 1, 2.6, .10, 1.9, .07], crisantemo: [110, 1.05, 2.1, .12, 2.5, .2], salgueiro: [90, .85, 1.5, .15, 3.4, .28], palmeira: [54, 1.15, 1.9, .17, 2.8, .34], anel: [64, 1, 2.6, .08, 1.8, .06], coroa: [130, 1, 2.4, .1, 2.2, .1]};
function bomba(t, fx, fy, tipo, cor, cor2, tam = 1) {
  const [n0, v, k, gr, vida, ras] = TIPOS[tipo], n = Math.round(n0 * (cel ? .5 : 1)), R = Math.min(W, H * 1.2) * .3 * tam, inc = Math.random() * 1.2, p = [];
  for (let i = 0; i < n; i++) {
    let vx, vy, vz; if (tipo === 'anel') { const an = i / n * 6.283; vx = Math.cos(an); vy = Math.sin(an) * Math.cos(inc); } else if (tipo === 'palmeira') { const an = Math.floor(i / 6) / 9 * 6.283 + (Math.random() - .5) * .1; const m = .55 + .45 * (i % 6) / 5; vx = Math.cos(an) * m; vy = Math.sin(an) * m; }
    else { vy = 1 - 2 * (i + .5) / n; const rr = Math.sqrt(1 - vy * vy), an = i * 2.39996 + inc; vx = Math.cos(an) * rr; vz = Math.sin(an) * rr; const m = tipo === 'coroa' && i % 3 === 0 ? .5 : .93 + Math.random() * .1; vx *= m; vy *= m; }
    p.push([vx * R * v, vy * R * v, tipo === 'coroa' && i % 3 === 0 ? cor2 : cor, .8 + Math.random() * .3, Math.random()]);
  }
  F.f.push({t, X: W * fx, Y: H * fy, x0: W * (.5 + (fx - .5) * .6), R, tipo, cor, k, gr, vida, ras, p}); nota(46, .9, 'sine', .2 * tam, .85); ruido(.5, 210, .16 * tam, .85); if (tipo !== 'anel') ruido(.7, 4200, .035, 1.5);
}
let ATO = 0;
function salva(t) {                                                                      // coreografia em pares simétricos; a cada sete, uma girândola
  const c = CORES[ATO % CORES.length], d = CORES[(ATO + 3) % CORES.length], alto = .14 + .13 * Math.random(), lado = .12 + .1 * Math.random();
  switch (ATO++ % 7) {
    case 0: bomba(t, lado, alto, 'crisantemo', c, d); bomba(t + .12, 1 - lado, alto, 'crisantemo', c, d); return .95;
    case 1: bomba(t, .5, .13, 'salgueiro', '#ffc766', '#fff', 1.35); return 1.15;
    case 2: bomba(t, .27, .24, 'anel', c, d, .8); bomba(t + .1, .73, .24, 'anel', c, d, .8); bomba(t + .28, .5, .16, 'coroa', d, c, .95); return 1;
    case 3: bomba(t, .15, .2, 'palmeira', '#ffb84a', '#fff', 1.05); bomba(t + .1, .85, .2, 'palmeira', '#ffb84a', '#fff', 1.05); return 1.05;
    case 4: bomba(t, .33, .14, 'coroa', c, d); bomba(t + .3, .67, .14, 'coroa', d, c); return .95;
    case 5: bomba(t, .1, .32, 'peonia', c, d, .7); bomba(t + .14, .3, .16, 'peonia', d, c, .75); bomba(t + .28, .5, .1, 'peonia', '#ffffff', c, .8); bomba(t + .42, .7, .16, 'peonia', d, c, .75); bomba(t + .56, .9, .32, 'peonia', c, d, .7); return 1.5;
    default: bomba(t, .22, .12, 'salgueiro', '#ffd98a', '#fff', 1.1); bomba(t + .15, .78, .12, 'salgueiro', '#ffd98a', '#fff', 1.1); return 1.3;
  }
}
function acende() {
  const n = DELTA('topicos'), R = Math.min(W, H) * (cel ? .55 : .5); L27 = letreiro(n); ATO = 0; F = {t: 0, p: [], f: [], prox: 2.4, desce: null};
  for (let i = 0; i < n; i++) {
    const d = i % 5, [bx, by, bt, forma] = BOCAS[d], u = Math.random(), pal = PALETA[d];
    let an = Math.random() * 6.283, r = R * Math.sqrt(Math.random());
    if (forma === 'anel') r = R * (.78 + Math.random() * .08);
    if (forma === 'palmeira') { an = Math.floor(Math.random() * 9) * .698 + (Math.random() - .5) * .12; r = R * (.35 + Math.random() * .65); }
    if (forma === 'chuva') r = R * (.5 + Math.random() * .5);
    F.p.push({b: [bx, by, bt], alvo: L27[i], forma, dx: Math.cos(an) * r, dy: Math.sin(an) * r * .85, c: pal[(Math.random() * 3) | 0], z: (cel ? 5 : 7) + Math.random() * (cel ? 4 : 6),
      u, v: Math.random() < .6 ? Math.random() * .03 : Math.random(), d, at: Math.random() * .8, pisca: forma === 'estalo' || Math.random() < .08});
  }
}
// contagem: faíscas douradas escrevem 3, 2 e 1 dentro de um relógio, diante da estação
function fundo27(esc, al = 1) { const im = ART['est-2027'], z = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * z, ih = im.naturalHeight * z; x.globalCompositeOperation = 'source-over'; x.globalAlpha = al; x.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); x.fillStyle = `rgba(6,10,34,${esc})`; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
function desenhaConta(dt) {
  K.t += dt; if (K.fim !== undefined) K.fim += dt; if (K.i < 0) return fundo27(.8); fundo27(.8, .5); const cx = W / 2, cy = H * .47, R = Math.min(W * .42, H * .37), e = suave(K.t / .7), lh = R * 1.5, lw = lh * 700 / 240, pul = 1 + .07 * Math.exp(-5 * K.t);
  x.globalCompositeOperation = 'lighter'; const gl = x.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5); gl.addColorStop(0, 'rgba(255,180,60,.16)'); gl.addColorStop(1, 'rgba(255,180,60,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  const q = (K.i + Math.min(1, K.t / 1.75)) / 3; x.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const an = -1.571 + i / 60 * 6.283, on = i / 60 < q, r1 = R * (i % 5 ? 1.06 : 1.03), r2 = R * 1.12; x.strokeStyle = on ? '#ffcf6b' : 'rgba(255,255,255,.22)'; x.lineWidth = (i % 5 ? 2 : 4) * (on ? 1.4 : 1); x.beginPath(); x.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); x.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2); x.stroke(); }
  const ap = -1.571 + q * 6.283; x.drawImage(brilho('#ffcf6b'), cx + Math.cos(ap) * R * 1.09 - 18, cy + Math.sin(ap) * R * 1.09 - 18, 36, 36);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = .4 * e; letra(x, String(3 - K.i), cx, cy + lh * .04, lh * .96 * pul, '#ffb52e', 0, cel ? 'normal' : 'expanded'); x.globalAlpha = 1; x.globalCompositeOperation = 'lighter';
  const est = K.fim ? 1 + (K.fim / .42) ** 2 * 5 : 1;
  for (const p of K.p) { const vor = (1 - e) * 2.2 * (p.a - .5), X0 = p.x0 + (p.X - p.x0) * e, Y0 = p.y0 + (p.Y - p.y0) * e; p.x = X0; p.y = Y0; const X = (X0 * Math.cos(vor) - Y0 * .34 * Math.sin(vor)) * lw * pul * est, Y = (Y0 * Math.cos(vor) + X0 * 2.9 * Math.sin(vor) * .3) * lh * pul * est, z = (cel ? 4 : 6.5) * (.7 + .8 * p.a); x.globalAlpha = .45 + .5 * Math.abs(Math.sin(K.t * 3 + p.a * 40)); x.drawImage(brilho(p.a > .82 ? '#ffffff' : p.a > .5 ? '#ffcf6b' : '#ff9f2e'), cx + X - z / 2, cy + Y - z / 2, z, z); }
  if (K.t < .5) { x.globalAlpha = (1 - K.t / .5) * .7; x.strokeStyle = '#ffe2a0'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R * (1.1 + K.t * 1.6), 0, 7); x.stroke(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; if (K.fim) { x.fillStyle = `rgba(255,244,214,${Math.min(1, (K.fim / .42) ** 2)})`; x.fillRect(0, 0, W, H); }
}
function desenhaFogos(dt) {
  F.t += dt; const t = RM ? 99 : F.t, noAr = F.desce === null, dq = noAr ? -1 : RM ? 99 : F.t - F.desce;
  x.globalCompositeOperation = 'source-over'; { const im = ART['est-2027'], z = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * z, ih = im.naturalHeight * z; x.globalAlpha = dq > 2.2 ? 1 : noAr ? .42 : .26; x.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); x.fillStyle = noAr ? 'rgba(6,10,34,.4)' : 'rgba(6,10,34,.62)'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'lighter';
  for (const [bx, by, bt] of BOCAS) {                                                     // foguetes subindo com rastro
    const q = (t - (bt - .75)) / .75; if (q < 0 || q > 1) continue;
    const e = 1 - (1 - q) ** 2, X = bx * W + Math.sin(q * 9) * 4, Y = H * 1.02 - e * (H * 1.02 - by * H);
    x.drawImage(brilho('#fff3c4'), X - 9, Y - 9, 18, 18); for (let k = 1; k < 7; k++) x.drawImage(brilho(C.ouro), X - 3 + (Math.random() - .5) * 4, Y + k * 9 - 3, 6, 6);
  }
  if (!RM && noAr && F.t > F.prox) F.prox = F.t + salva(F.t);
  x.lineCap = 'round';
  for (const s of F.f) {
    const q = F.t - s.t - .85; if (F.t < s.t) continue;
    if (q < 0) { const u = 1 + q / .85, e = 1 - (1 - u) ** 2.2, X = s.x0 + (s.X - s.x0) * e, Y = H - e * (H - s.Y); for (let k = 0; k < 9; k++) { const u2 = Math.max(0, u - k * .018), e2 = 1 - (1 - u2) ** 2.2, z = (9 - k) * .9; x.globalAlpha = (1 - k / 9) * .8; x.drawImage(brilho(k ? '#ffb84a' : '#ffffff'), s.x0 + (s.X - s.x0) * e2 - z / 2, H - e2 * (H - s.Y) - z / 2 + Math.random() * k * .5, z, z); } continue; }
    if (q > s.vida) continue;
    if (q < .3) { const f = 1 - q / .3, gr = x.createRadialGradient(s.X, s.Y, 0, s.X, s.Y, s.R * 1.7); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.12, s.cor); gr.addColorStop(1, s.cor + '00'); x.globalAlpha = .34 * f; x.fillStyle = gr; x.fillRect(s.X - s.R * 1.7, s.Y - s.R * 1.7, s.R * 3.4, s.R * 3.4); }
    { const f = Math.exp(-2.2 * q) * .2; x.save(); x.globalAlpha = f; x.translate(s.X, H * .9); x.scale(1, .2); const gn = x.createRadialGradient(0, 0, 0, 0, 0, W * .3); gn.addColorStop(0, s.cor); gn.addColorStop(1, s.cor + '00'); x.fillStyle = gn; x.fillRect(-W * .3, -W * .3, W * .6, W * .6); x.restore(); }   // luz na neve
    if (q > .15 && q < 2.4) { const zf = s.R * (1 + q * .5); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .05 * (1 - q / 2.4); x.drawImage(nuvem, s.X - zf + q * 14, s.Y - zf + q * 9, zf * 2, zf * 2); x.globalCompositeOperation = 'lighter'; }   // fumaça
    const pos = u => { const a = Math.max(0, u); return [(1 - Math.exp(-s.k * a)) / 1, s.gr * H * a * a * .5]; }, [e, gy] = pos(q), [e1, gy1] = pos(q - s.ras), vida = 1 - q / s.vida;
    for (const [dx, dy, cor, m, ac] of s.p) {
      if (vida < .4 && (s.tipo === 'crisantemo' || s.tipo === 'salgueiro' || s.tipo === 'coroa') && Math.random() < .45) continue;   // cintila no fim
      const X = s.X + dx * m * e, Y = s.Y + dy * m * e + gy, X1 = s.X + dx * m * e1, Y1 = s.Y + dy * m * e1 + gy1; x.globalAlpha = Math.min(1, vida * 1.5) * .5; x.strokeStyle = q < .16 ? '#fff6dd' : cor; x.lineWidth = (cel ? 1.1 : 1.7) * (.5 + vida * .8); x.beginPath(); x.moveTo(X1, Y1); x.lineTo(X, Y); x.stroke();
      const z = (cel ? 4 : 6) * (.35 + vida * .75); x.drawImage(brilho(vida < .35 && ac > .5 ? '#ffffff' : cor), X - z / 2, Y - z / 2, z, z);
    }
  } F.f = F.f.filter(s => F.t - s.t < .85 + s.vida); x.globalAlpha = 1;
  const lw = W * (cel ? .94 : .56), lh = lw * 240 / 700, lx = W * .5, ly = H * (cel ? .222 : .2), junta = lim(0, 1, (t - FORMA) / 1.6);
  if (noAr && junta > .5) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = (junta - .5) * .5; letra(x, '2027', lx, ly + lh * .04, lh * .96, '#d8921a', lw * .97, cel ? 'normal' : 'expanded'); x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; }
  for (const p of F.p) {
    const q = t - p.b[2]; if (q < 0) continue;
    const lento = p.forma === 'chuva' ? 2 : p.forma === 'palmeira' ? 2.6 : 3.4, e = 1 - Math.exp(-lento * q), g = p.forma === 'chuva' ? 46 : 26;
    let X = p.b[0] * W + p.dx * e, Y = p.b[1] * H + p.dy * e + g * q * q;
    const j0 = lim(0, 1, (t - FORMA - p.at) / 1.2), jt = j0 * j0 * (3 - 2 * j0); if (jt) { X += (lx + p.alvo[0] * lw + Math.sin(t * 2 + p.at * 9) * 1.5 - X) * jt; Y += (ly + p.alvo[1] * lh - Y) * jt; }
    const k = lim(0, 1, (dq - p.at) / 1.3), m = k * k * (3 - 2 * k);
    if (m) { const d = deg(p.d); X += (d.x + p.u * d.w - X) * m; Y += (d.y + p.v * (H - d.y) - Y) * m; }
    let a = m ? .35 + .65 * m : jt ? .3 + .4 * Math.abs(Math.sin(t * 2.3 + p.at * 40)) : Math.max(.2, .62 - q * .16); if (p.pisca && !m && q > .6 && Math.random() < .5) a *= .15;
    const z = p.z * (m ? .55 + .2 * m : jt ? (cel ? .5 : .85) * Math.max(1, Math.min(2.6, Math.sqrt(2200 / F.p.length))) : 1.1 - Math.min(.6, q * .15));
    x.globalAlpha = a; x.drawImage(brilho(p.c), X - z / 2, Y - z / 2, z, z);
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  if (noAr) { const h = PESSOA * 1.08, k = 'noel-2027', w = h * prop(k), nx = W * (cel ? .2 : .085); x.drawImage(red(k, h), nx - w / 2, H * .985 - h, w, h); }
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
  vai('conta'); K = {t: 0, i: -1, p: Array.from({length: cel ? 620 : 1100}, () => ({x: (Math.random() - .5) * 3, y: (Math.random() - .5) * 2.4, a: Math.random()}))};
  for (let i = 0; i < 3; i++) { const l = letreiro(K.p.length, String(3 - i)); K.p.forEach((p, j) => { p.x0 = p.x; p.y0 = p.y; p.X = l[j][0]; p.Y = l[j][1]; }); K.i = i; K.t = 0; batida(); nota([392, 440, 523][i], 1.4, 'sine', .16); nota([196, 220, 262][i], 1.6, 'triangle', .12); await espera(RM ? 700 : 1750); if (!vivo(g)) return; }
  K.fim = 0; ruido(.5, 2200, .2); await espera(RM ? 50 : 420); if (!vivo(g)) return;
  acende(); vai('virada'); somFogos(); [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 1.4, 'triangle', .1, 2.2 + i * .11));
  const v = $('#virada'); v.classList.remove('pronta'); await espera(RM ? 300 : 6400); if (!vivo(g)) return; v.classList.add('pronta'); [784, 988, 1175].forEach((f, i) => nota(f, .7, 'sine', .1, i * .12));
  await clique('#vSegue'); return 'segue';
}
// o AL6 só aparece depois da escolha, piscando: ainda está sendo construído (pedido do Nei, 22/12/2026)
function mostraAl6(ja) { if ($('#al6')) return; const b = document.createElement('button'), d = deg(5); b.id = 'al6'; b.innerHTML = '<b>AL6</b><small>em obras</small>'; b.setAttribute('aria-label', 'AL6: em obras'); Object.assign(b.style, {left: d.x + 'px', top: d.y + 'px', width: d.w + 'px', height: H - d.y + 'px'}); b.onclick = () => { $('#al6nota').hidden = false; }; $('#degraus').append(b); $('#al6nota').hidden = false; if (!ja) [523, 784, 1047, 1568].forEach((f, i) => nota(f, .5, 'sine', .09, .35 + i * .1)); }
function montaDegraus() { $('#al6nota').hidden = true; if (eu.al) setTimeout(() => mostraAl6(true), 0); $('#degraus').replaceChildren(...AL.map(([n, f], i) => { const b = document.createElement('button'), d = deg(i); b.innerHTML = `<b>${n}</b><small>${f.split('.')[0]}</small>`; b.setAttribute('aria-pressed', eu.al === n); b.setAttribute('aria-label', `${n}: ${f}`); Object.assign(b.style, {left: d.x + 'px', top: d.y + 'px', width: d.w + 'px', height: H - d.y + 'px', background: ['#1d2a78', '#2446D8', '#0b7a5b', C.cereja, C.ouro][i], color: i === 4 ? C.tinta : '#fff', animationDelay: i * .13 + 's'}); b.onclick = () => { eu.al = n; $('#fraseAl').textContent = f; $$('#degraus button').forEach(o => o.setAttribute('aria-pressed', o === b)); $('#escOk').hidden = false; mostraAl6(); for (let j = 0; j <= i; j++) nota([392, 440, 523, 587, 784][j], .25, 'triangle', .12, j * .07); }; return b; })); }

/* ---------- certificado ---------- */
function certificado(pub) {
  const mInt = !pub || $('#vInt').checked, mAl = !pub || $('#vAl').checked;
  const k = $('#cert'), c = k.getContext('2d'), w = 1080, h = 1350, txt = (t, X, Y, tam, cor, larg, est = 'normal', al = 'left', peso = 900) => { c.font = `${peso} ${tam}px Archivo`; if ('fontStretch' in c) c.fontStretch = est; const m = c.measureText(t).width; if (larg && m > larg) c.font = `${peso} ${tam * larg / m}px Archivo`; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillStyle = cor; c.fillText(t, X, Y); };
  const foto = eu.foto && (!pub || $('#vFoto').checked), dados = !pub || $('#vDados').checked;
  c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; ret(c, 0, 0, w, h, C.papel); ret(c, 0, 0, w, 560, C.cereja);
  txt('EXPRESSO 2027', 74, 108, 40, C.papel, 600, 'expanded'); txt('CERTIFICADO DE TRAJETÓRIA', 74, 154, 30, C.ouro, 620);
  txt((eu.nome.trim() || 'VIAJANTE').toUpperCase(), 70, 340, 210, C.papel, 620, 'expanded');
  txt('a bordo da comunidade INEMA', 74, 412, 38, C.papel, 620, 'normal', 'left', 700); txt(`desde ${CAM[0].nome}`, 74, 462, 38, C.ouro, 620, 'normal', 'left', 800);
  const dd = dados ? [eu.cidade, eu.prof].filter(Boolean).join(' · ') : ''; if (dd) txt(dd, 74, 514, 30, C.papel, 900, 'normal', 'left', 600);
  if (foto) { c.save(); c.translate(860, 270); c.rotate(.05); ret(c, -152, -172, 304, 344, C.papel); const f = eu.foto, m = Math.min(f.naturalWidth, f.naturalHeight); c.drawImage(f, (f.naturalWidth - m) / 2, (f.naturalHeight - m) / 2, m, m, -134, -154, 268, 268); txt(CAM[0].m.slice(0, 4) + ' → 2027', 0, 154, 30, C.tinta, 260, 'normal', 'center'); c.restore(); }
  else { c.save(); c.translate(860, 270); c.rotate(-.14); c.strokeStyle = 'rgba(255,241,214,.75)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 128, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 112, 0, 7); c.stroke(); txt('EXPRESSO', 0, -34, 34, 'rgba(255,241,214,.85)', 190, 'expanded', 'center'); txt('2027', 0, 34, 76, C.ouro, 200, 'expanded', 'center'); txt('INEMA', 0, 76, 32, 'rgba(255,241,214,.85)', 170, 'expanded', 'center'); c.restore(); }
  $('#fotoAqui').hidden = !!eu.foto;
  // trem com as pilhas do percurso
  c.save(); c.beginPath(); c.rect(0, 560, w, 360); c.clip(); c.imageSmoothingQuality = 'high'; const fim = ART['est-2027'], fh = w * fim.naturalHeight / fim.naturalWidth; c.drawImage(fim, 0, 520 - 20, w, fh * .74); c.fillStyle = 'rgba(8,14,44,.28)'; c.fillRect(0, 560, w, 360); const nv = c.createLinearGradient(0, 860, 0, 920); nv.addColorStop(0, 'rgba(226,236,255,0)'); nv.addColorStop(.4, '#e2ecff'); c.fillStyle = nv; c.fillRect(0, 850, w, 70); c.fillStyle = '#39456a'; c.fillRect(0, 896, w, 5);
  VAG.forEach((v, i) => vagao(c, 716 - i * 143, 897, 142, i, 1, DELTA(v[0]), Math.max(1, DELTA(v[0])), 92, true)); loco(c, 1066, 897, 348, 2027); c.restore(); RED.clear();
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
$('#foto').onchange = e => { const f = e.target.files[0]; if (!f) return; const i = new Image(); i.onload = () => { eu.foto = i; certificado(); $('.arq span').textContent = 'Trocar a foto'; $('.arq').classList.add('tem'); }; i.onerror = () => { $('.arq span').textContent = 'Não consegui abrir. Tente um JPG ou PNG'; }; i.src = URL.createObjectURL(f); };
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
if (!ENV) $$('[data-demo]').forEach(p => { p.textContent = p.dataset.demo; });                // sem código de membro, o arquivo é exemplo e não envia nada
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
// caminho: para em cada estação de ano novo e nos bilhetes; o último trecho chega a 2027
const historia = (e, i) => ({nome: 'h-' + e.ano, tipo: 'historia', volta: i ? 'h-' + HIST[i - 1].ano : '', run: async g => {
  S.inema = false; S.trV = S.tr = 0; trocaLoco(2024, true); S.s = e.s; S.v = 0; S.hv = i && !RM && S.hk !== i ? 1 : 0; S.hk = i; atualizaPalavra(); vai('viagem'); apito(); batida(); if (S.hv) ruido(.9, 1500, .2);
  $('#hAno').textContent = e.ano; $('#hTit').textContent = e.tit; $('#hTxt').textContent = e.txt; $('#hist').classList.add('on'); ctl();
  await clique('#hSegue'); if (!vivo(g)) return; $('#hist').classList.remove('on');
  if (i === HIST.length - 1) { S.hv = 0; S.inema = true; S.trV = 1; if (S.loco !== ESTS[0].ano) trocaLoco(ESTS[0].ano); ruido(1.2, 1500, .25); await espera(RM ? 200 : 1500); if (!vivo(g)) return; }
  apito(); return 'segue'; }});
const parada = (e, ant) => ({nome: 'parada-' + e.ano, tipo: 'parada', s: e.s, run: async g => { S.inema = true;
  vai('viagem'); S.s = e.s; S.v = 0; apito(); const c = $('#parada'), de = ant.s ? `Em ${ant.ano}, a comunidade ganhou` : CAM[0].m.endsWith('-12') ? `Em ${CAM[0].nome}, a comunidade ganhou` : `De ${CAM[0].nome.split(' ')[0]} a dezembro de ${ant.ano}, a comunidade ganhou`;
  $('#pAno').textContent = e.ano; $('#pDe').textContent = de;
  $('#pLista').replaceChildren(...VAG.map(v => [v, PTS[e.s][v[0]] - PTS[ant.s][v[0]]]).filter(([, d]) => d > 0).map(([v, d]) => { const l = document.createElement('li'), b = document.createElement('b'), t = document.createElement('span'); b.textContent = fmt(d); t.textContent = v[0] === 'telegram' ? 'mensagens no Telegram' : v[1].toLowerCase(); l.append(b, t); return l; }));
  $('#pLoco').textContent = `Daqui em diante, locomotiva ${LOCOS[e.ano]}.`; c.classList.add('on'); ctl();
  await clique('#pSegue'); if (!vivo(g)) return; c.classList.remove('on'); trocaLoco(e.ano); await espera(RM ? 200 : 1500); if (!vivo(g)) return; apito(); return 'segue'; }});
function CAMINHO() {
  const pts = [...ESTS.slice(1, -1).map((e, i) => ({s: e.s, ets: [parada(e, ESTS[i])]})), {s: P1, ets: [pagina(1)]}].sort((p, q) => p.s - q.s), r = []; let de = 0, n = 0;
  for (const p of pts) { if (p.s > de + .01) r.push(trecho('t' + ++n, de, p.s)); r.push(...p.ets); de = p.s; }
  r.push(trecho('t' + ++n, de, N)); return r;
}
ET = [
  ...HIST.flatMap((e, i) => [historia(e, i), ...(i === I20 ? [pagina(2), pagina(3)] : []), {...trecho('a' + e.ano, e.s, e.s + PASSO), volta: 'h-' + e.ano}]),
  etapa('embarque', async g => { S.inema = true; S.hk = HIST.length - 1; vai('viagem'); S.s = 0; atualizaPalavra(); $('#embarque').classList.add('on'); ctl(); apito(); await clique('#partir'); if (!vivo(g)) return; $('#embarque').classList.remove('on'); return 'segue'; }, {volta: 'h-2023'}),
  ...CAMINHO(),
  etapa('chegada', async g => { S.inema = true; S.s = N; vai('chegada'); trocaLoco(2027); apito(); await clique('#contar'); return 'segue'; }),
  etapa('desfile', desfileRun),
  etapa('juntos', juntosRun),
  etapa('tunel', async g => { vai('tunel'); await clique('#virar'); return 'segue'; }),
  etapa('virada', viradaRun, {volta: 'tunel'}),
  etapa('escada', async g => { if (!F) { acende(); F.t = 99; F.desce = 50; } if (F.desce === null) F.desce = F.t; montaDegraus(); vai('escada'); await clique('#escOk'); return 'segue'; }, {volta: 'tunel'}),
  etapa('bonus', g => new Promise(r => { vai('bonus'); certificado(); $('#irPub').onclick = () => r('segue'); $('#semPub').onclick = () => { quer.pub = false; fimMsg = 'Seu bilhete continua só com você.'; r(IX.projetos); }; })),
  etapa('publicar', g => new Promise(r => { ESCOLHAS(); vai('publicar'); certificado(true);
    $('#aprovo').onclick = () => { quer.pub = true; try { certPub = $('#cert').toDataURL('image/jpeg', .8); } catch (e) { certPub = null; }
      fimMsg = `Aprovado para ${[$('#oTg').checked && 'Telegram', $('#oCl').checked && 'INEMA.CLUB'].filter(Boolean).join(' e ')}.${ENV ? '' : ' É uma demonstração: nada foi enviado.'}`; apito(); r('segue'); };
    $('#naoPub').onclick = () => { quer.pub = false; fimMsg = 'Seu bilhete continua só com você.'; r('segue'); }; $('#corrigir').onclick = () => r('volta'); })),
  etapa('projetos', g => new Promise(r => { vai('projetos');
    $('#projOk').onclick = () => { eu.projetos = [{nome: $('#pj1').value.trim(), link: $('#pl1').value.trim()}].filter(x => x.nome);
      eu.conquista = ''; eu.divulgar = $('#divulgar').checked;
      const n = eu.projetos.length; quer.proj = !!n; if (quer.proj) fimMsg = [fimMsg, `Projeto anotado${eu.divulgar ? ', com permissão para divulgar' : ''}.${ENV || /nada foi enviado/.test(fimMsg) ? '' : ' Demonstração: nada foi enviado.'}`].filter(Boolean).join(' ');
      apito(); r('segue'); };
    $('#projPula').onclick = () => { quer.proj = false; r('segue'); }; }), {volta: 'bonus'}),
  etapa('fim', g => new Promise(r => { termina(fimMsg); $('#fimEnvio').hidden = true; $('#reenvia').hidden = true; mandaRespostas(); $('#voltaCert').onclick = () => r(IX.bonus); }), {volta: 'bonus'}),
];
const IX = Object.fromEntries(ET.map((e, i) => [e.nome, i]));
async function irEtapa(i, deVolta) {
  const g = ++GEN; S.rodando = false; S.cb = null; S.pulaTot = null; folha(0); $('#embarque').classList.remove('on'); $('#parada').classList.remove('on'); $('#hist').classList.remove('on'); pausa(false);
  if (i < 0) { ei = -1; S.s = S0; S.v = 0; S.mes = -1; S.capas = []; S.inema = false; S.hk = S.hx = -1; S.hv = 0; S.pan = S.trV = S.tr = 0; F = null; eu.al = ''; $('#escOk').hidden = true; $('#fraseAl').textContent = FRASE0; trocaLoco(2024, true); vai('estacao'); musica('viagem'); return; }
  ei = i; const e = ET[i]; musica(trilhaDe(e.nome));
  if (deVolta && e.tipo === 'trecho' && e.de >= 0) { S.s = Math.max(e.de, ...MARCOS.filter(m => m < e.ate - .05)); S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); }
  if (deVolta && e.tipo === 'bilhete') { S.s = e.nome === 'p1' ? P1 : HIST[I20].s; S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); }
  if (deVolta && e.tipo === 'parada') { S.s = e.s; S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); trocaLoco(ESTS[ESTS.findIndex(q => q.s === e.s) - 1].ano, true); }
  if (!deVolta && i >= IX.escada) try { history.pushState({ei: i}, ''); } catch {}
  const r = await e.run(g); if (!vivo(g) || r === undefined) return;
  if (r === 'volta') return voltar();
  irEtapa(typeof r === 'number' ? r : i + 1);
}
// paradas da viagem para o Voltar: o início, cada troca de placa (VIP, CLUB, PRO) e os bilhetes (Nei, 17/12/2026)
const MARCOS = [...new Set([0, P1, ...ESTS.slice(1, -1).map(e => e.s), ...CAM.map((m, i) => i && eraDe(i) !== eraDe(i - 1) ? i : null).filter(v => v !== null)])].sort((a, b) => a - b);
function voltar() {
  if (cena === 'estacao' || ei < 0) return;
  const e = ET[ei];
  if ((e.tipo === 'parada' && !$('#parada').classList.contains('on')) || (e.tipo === 'historia' && !$('#hist').classList.contains('on'))) return irEtapa(ei, true);   // voltou no meio da troca de locomotiva
  if (e.tipo === 'trecho') { const alvo = Math.max(...MARCOS.filter(m => m < S.s - .3)); if (alvo > e.de + .05) { S.s = alvo; S.v = 0; S.mes = -1; S.capas = []; atualizaPalavra(); return; } }
  irEtapa(e.volta ? IX[e.volta] : ei - 1, true);
}

/* ---------- comandos e laço ---------- */
const comeca = () => { S.s = S0; S.mes = -1; S.capas = []; irEtapa(0); };
$('#inicio').onclick = () => irEtapa(-1);
$('#embarcar').onclick = () => { ligaSom(true); comeca(); }; $('#mudo').onclick = comeca;
$('#som').onclick = () => ligaSom(!som);
const pausa = v => { S.pausa = v; $('#pausa').innerHTML = v ? '<i>▶</i><em>Seguir</em>' : '<i>❚❚</i><em>Pausar</em>'; $('#pausa').setAttribute('aria-label', v ? 'Seguir' : 'Pausar'); ctl(); };
$('#pausa').onclick = () => pausa(!S.pausa);
$('#volta').onclick = voltar;
$('#vel').onclick = () => { vi = (vi + 1) % VELS.length; VEL = VELS[vi][0]; $('#velT').textContent = VELS[vi][1]; };
addEventListener('click', e => { if (cena !== 'viagem' || $('#pausa').hidden || e.target.closest('button,a,input,label,header,.tk')) return; pausa(!S.pausa); });
addEventListener('keydown', e => { if (e.target.closest('input,textarea') || cena === 'estacao') return; if (e.key === ' ' && !$('#pausa').hidden) { e.preventDefault(); pausa(!S.pausa); } if (e.key === 'ArrowLeft') voltar(); });
addEventListener('resize', () => { mede(); });
let ult = performance.now();
function laco(t) { requestAnimationFrame(laco); const dt = lim(0, .05, (t - ult) / 1000); ult = t; if (!document.hidden) { if (cena === 'estacao' || cena === 'viagem' || cena === 'chegada' || cena === 'tunel' || cena === 'desfile' || cena === 'juntos') { if (!S.pausa) S.t += dt; anda(dt); desenhaCeu(); desenhaCena(S.pausa ? 0 : dt); } else if ((cena === 'virada' || cena === 'escada') && F) desenhaFogos(dt); else if (cena === 'conta' && K) desenhaConta(dt); } }
mede(); vai('estacao'); capasDe(0).slice(0, 3).forEach(pega); capasDe(1).slice(0, 3).forEach(pega);
Promise.all([carrega(), Promise.race([document.fonts.load('900 40px Archivo').catch(() => {}), new Promise(r => setTimeout(r, 4000))])]).finally(() => { document.body.classList.add('pronto'); mede(); requestAnimationFrame(laco); });
window.__audio = AUD; window.__exp = {HIST, trocaLoco, get F() { return F; }, irEtapa: i => irEtapa(i), get IX() { return IX; }, S, eu, N, P1, get VEL() { return VEL; }, get etapa() { return ET[ei] && ET[ei].nome; }, vai, certificado, FOCO, ANTES, HOJE, quer, mandaRespostas};
})();
