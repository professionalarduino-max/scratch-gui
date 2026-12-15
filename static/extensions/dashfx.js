/* DashFX Ultra v2 | Author: ABDev */
(function (Scratch) {
'use strict';
if (!Scratch.extensions.unsandboxed) {
    throw new Error('DashFX Ultra должен запускаться в unsandboxed-режиме!');
}

/* ====================================================================
 *  УТИЛИТЫ
 * ==================================================================== */
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
// Number() с нормальной обработкой нуля (в старой версии 0 превращался в значение по умолчанию)
const num = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
};
// Детерминированный «случайный» шум по номеру буквы (для анимаций по буквам)
const hrand = (i, k) => {
    const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return s - Math.floor(s);
};

const colorCache = new Map();
function parseColor(c, fallback = [255, 255, 255]) {
    const key = String(c);
    if (colorCache.has(key)) return colorCache.get(key);
    let res = fallback;
    try {
        const o = Scratch.Cast.toRgbColorObject(c);
        res = [o.r, o.g, o.b];
    } catch (e) { /* ignore */ }
    if (colorCache.size > 300) colorCache.clear();
    colorCache.set(key, res);
    return res;
}

// Кэш мягких спрайтов (для дыма, свечения и т.д.)
const softCache = new Map();
function softSprite(r, g, b) {
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    let c = softCache.get(key);
    if (c) return c;
    const R = (r >> 4) * 17, G = (g >> 4) * 17, B = (b >> 4) * 17;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${R},${G},${B},1)`);
    gr.addColorStop(0.4, `rgba(${R},${G},${B},0.5)`);
    gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    softCache.set(key, c);
    return c;
}

/* ====================================================================
 *  ПЛАВНОСТИ (EASINGS)
 * ==================================================================== */
const bounceOut = (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
};
const EASINGS = {
    linear: (t) => t,
    easeInQuad: (t) => t * t,
    easeOutQuad: (t) => t * (2 - t),
    easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    easeInCubic: (t) => t * t * t,
    easeOutCubic: (t) => 1 + Math.pow(t - 1, 3),
    easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),
    easeInQuart: (t) => t * t * t * t,
    easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
    easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
    easeInSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
    easeOutSine: (t) => Math.sin((t * Math.PI) / 2),
    easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    easeInExpo: (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
    easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    easeInOutExpo: (t) => (t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
    easeInCirc: (t) => 1 - Math.sqrt(1 - t * t),
    easeOutCirc: (t) => Math.sqrt(1 - Math.pow(t - 1, 2)),
    easeInOutCirc: (t) => (t < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2),
    easeInBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
    easeOutBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    easeInOutBack: (t) => {
        const c2 = 1.70158 * 1.525;
        return t < 0.5
            ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
            : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
    },
    easeInElastic: (t) => {
        const c4 = TAU / 3;
        return t === 0 ? 0 : t === 1 ? 1 : -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4);
    },
    easeOutElastic: (t) => {
        const c4 = TAU / 3;
        return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    },
    easeInOutElastic: (t) => {
        const c5 = TAU / 4.5;
        return t === 0 ? 0 : t === 1 ? 1 : t < 0.5
            ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2
            : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1;
    },
    easeInBounce: (t) => 1 - bounceOut(1 - t),
    easeOutBounce: bounceOut,
    easeInOutBounce: (t) => (t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2)
};

/* ====================================================================
 *  ПРЕСЕТЫ ЧАСТИЦ
 *  Скорости — px/сек, гравитация — px/сек², dir: 0 = вверх, 90 = вправо, 180 = вниз
 * ==================================================================== */
const CONFETTI_PAL = ['#ff7675', '#74b9ff', '#55efc4', '#ffeaa7', '#a29bfe', '#fd79a8'];
const PRESETS = {
    'искры':     { shape: 'круг', speed: [100, 420], life: [0.4, 1], size: [1.5, 3], grow: 0.3, gravity: 260, drag: 1.2, add: true, glow: true, trail: 6 },
    'конфетти':  { shape: 'прямоугольник', palette: CONFETTI_PAL, dir: 0, spread: 140, speed: [200, 520], life: [1.6, 2.6], size: [4, 7], gravity: 420, drag: 1.8, spin: 8, flip: 9, fadeK: 2 },
    'снег':      { shape: 'круг', palette: ['#ffffff', '#dfe6e9'], dir: 180, spread: 20, speed: [50, 100], life: [4, 6], size: [1.5, 3.5], alpha: 0.9, sway: [18, 2.2], fadeK: 4 },
    'дождь':     { shape: 'линия', palette: ['#74b9ff', '#a5d8ff'], dir: 190, spread: 4, speed: [650, 900], life: [0.5, 0.8], size: [2, 3.5], alpha: 0.8, align: true, fadeK: 5 },
    'огонь':     { shape: 'круг', palette: ['#ffeaa7', '#fdcb6e', '#e17055', '#d63031'], end: '#b33939', dir: 0, spread: 35, speed: [50, 150], life: [0.45, 1], size: [5, 10], grow: 0.1, gravity: -150, add: true, glow: true, alpha: 0.9, fadeK: 2.5, sway: [25, 6] },
    'звёзды':    { shape: 'звезда', palette: ['#ffeaa7', '#ffffff'], speed: [30, 160], life: [0.8, 1.6], size: [3, 6], grow: 0.3, spin: 3, add: true, glow: true },
    'дым':       { shape: 'мягкий круг', palette: ['#b2bec3', '#636e72', '#dfe6e9'], dir: 0, spread: 40, speed: [25, 70], life: [1.6, 3], size: [8, 14], grow: 2.6, gravity: -25, drag: 0.5, alpha: 0.45, fadeK: 1.3, sway: [12, 1.5] },
    'пузыри':    { shape: 'пузырь', palette: ['#74b9ff', '#81ecec', '#a29bfe'], dir: 0, spread: 50, speed: [30, 110], life: [1.5, 3], size: [3, 8], grow: 1.1, gravity: -40, drag: 0.4, sway: [20, 3], fadeK: 4 },
    'сердечки':  { shape: 'сердце', palette: ['#ff7675', '#fd79a8', '#e84393'], dir: 0, spread: 70, speed: [60, 180], life: [1.2, 2.2], size: [4, 8], grow: 0.7, gravity: -30, drag: 0.8, sway: [15, 3], upright: true },
    'листья':    { shape: 'лист', palette: ['#e17055', '#fdcb6e', '#00b894', '#d63031', '#badc58'], dir: 180, spread: 100, speed: [30, 90], life: [3, 5], size: [4, 7], gravity: 25, drag: 0.8, spin: 3, flip: 3, sway: [35, 2], fadeK: 4 },
    'салют':     { shape: 'круг', palette: CONFETTI_PAL, spread: 360, speed: [120, 420], life: [1, 1.8], size: [2, 3.5], grow: 0.2, gravity: 180, drag: 1.8, add: true, glow: true, trail: 8 },
    'магия':     { shape: 'искра', palette: ['#a29bfe', '#00cec9', '#fd79a8', '#ffffff'], speed: [20, 130], life: [0.8, 1.6], size: [3, 7], grow: 0.2, gravity: -20, drag: 1, spin: 4, add: true, glow: true, flicker: true, sway: [20, 5] },
    'лазер':     { shape: 'линия', speed: [500, 1000], life: [0.2, 0.5], size: [3, 6], add: true, glow: true, align: true, fadeK: 2 },
    'молнии':    { shape: 'молния', palette: ['#ffffff', '#ffeaa7', '#81ecec'], speed: [0, 40], life: [0.1, 0.3], size: [10, 26], add: true, glow: true, flicker: true, fadeK: 1.5 },
    'пыль':      { shape: 'мягкий круг', palette: ['#b2a28c', '#c8b9a5', '#8d7f6e'], speed: [10, 70], life: [0.8, 1.8], size: [4, 9], grow: 2, gravity: 6, drag: 2, alpha: 0.4, fadeK: 1.5 },
    'золото':    { shape: 'монета', palette: ['#ffeaa7', '#fdcb6e', '#f6b93b'], dir: 0, spread: 110, speed: [180, 430], life: [1.2, 2], size: [3, 5.5], gravity: 520, drag: 0.3, flip: 8, spin: 2 },
    'кристаллы': { shape: 'ромб', palette: ['#81ecec', '#a29bfe', '#dfe6e9', '#74b9ff'], speed: [60, 260], life: [0.8, 1.5], size: [3, 6], grow: 0.4, gravity: 160, drag: 1, spin: 6, add: true, glow: true },
    'пух':       { shape: 'мягкий круг', palette: ['#ffffff', '#f5f6fa'], speed: [10, 50], life: [2, 4], size: [3, 6], gravity: -6, drag: 1.5, alpha: 0.7, sway: [18, 1.6], fadeK: 2 },
    'неон':      { shape: 'кольцо', speed: [40, 200], life: [0.5, 1.1], size: [3, 7], grow: 1.6, drag: 1.5, add: true, glow: true, lineW: 2, fadeK: 2 },
    'пиксели':   { shape: 'квадрат', speed: [80, 300], life: [0.7, 1.4], size: [2, 4], gravity: 360, drag: 0.6, noRot: true },
    'угольки':   { shape: 'круг', palette: ['#ff7675', '#fdcb6e', '#e17055'], dir: 0, spread: 50, speed: [30, 130], life: [1, 2.5], size: [1.5, 3], grow: 0.3, gravity: -45, drag: 0.6, add: true, glow: true, flicker: true, sway: [25, 4] },
    'взрыв':     { shape: 'круг', palette: ['#ffeaa7', '#fdcb6e', '#e17055', '#d63031', '#636e72'], speed: [80, 520], life: [0.4, 1.1], size: [4, 10], grow: 0.2, gravity: 80, drag: 3, add: true, glow: true },
    'осколки':   { shape: 'треугольник', palette: ['#dfe6e9', '#74b9ff', '#b2bec3'], speed: [120, 420], life: [0.8, 1.4], size: [3, 6], grow: 0.6, gravity: 600, drag: 0.5, spin: 10, flip: 5 },
    'светлячки': { shape: 'круг', palette: ['#f9ca24', '#badc58', '#ffeaa7'], speed: [8, 35], life: [3, 5], size: [1.8, 3], drag: 0.3, add: true, glow: true, flicker: true, sway: [18, 1.5], fadeIn: 0.2, fadeK: 3 },
    'сакура':    { shape: 'лист', palette: ['#fd79a8', '#fab1a0', '#ffcccc', '#ff9ff3'], dir: 180, spread: 90, speed: [25, 70], life: [3.5, 5.5], size: [3, 5], gravity: 15, drag: 0.6, spin: 2, flip: 3, sway: [30, 1.8], fadeK: 4 },
    'кольцо':    { shape: 'кольцо', spread: 0, speed: [0, 0], life: [0.5, 0.7], size: [4, 4], grow: 16, add: true, lineW: 3, fadeK: 1, noRot: true }
};

const SHAPES = ['круг', 'мягкий круг', 'квадрат', 'прямоугольник', 'линия', 'звезда', 'искра', 'сердце', 'ромб', 'треугольник', 'кольцо', 'лист', 'пузырь', 'молния', 'монета'];

// Погода: где спавнить эмиттер
const WEATHER = {
    'снег': { y: 200, h: 0 },
    'дождь': { y: 200, h: 0 },
    'листья': { y: 200, h: 0 },
    'сакура': { y: 200, h: 0 },
    'светлячки': { y: 0, h: 340 },
    'пыль': { y: 0, h: 340 },
    'угольки': { y: -185, h: 0 },
    'пух': { y: 0, h: 340 }
};

/* ====================================================================
 *  СТИЛИ ТЕКСТА
 * ==================================================================== */
const TEXT_STYLES = [
    'обычный', 'печатная машинка', 'всплытие', 'неон', 'радуга', 'волна', 'глитч', 'дрожание',
    'пульсация', 'прыжок', 'матрица', 'выцветание', 'появление', 'тень', 'обводка', 'печатание+неон',
    'огонь', 'лёд', 'киберпанк', 'золото', 'вращение', 'мигание', 'пружина', 'градиент',
    // --- новые: появление и движение всего текста ---
    'вылет слева', 'вылет справа', 'вылет сверху', 'вылет снизу', 'увеличение', 'отскок', 'кручение',
    'фокус', 'сердцебиение', 'маятник',
    // --- новые: оформление ---
    'эхо', 'хром', 'блик', 'RGB-сдвиг',
    // --- новые: анимации по буквам ---
    'буквы-волна', 'буквы-каскад', 'буквы-прыжки', 'буквы-радуга', 'буквы-поп', 'буквы-флип',
    'буквы-мерцание', 'буквы-тряска', 'буквы-свет', 'сборка-разлёт', 'буквы-растворение'
];

/* ====================================================================
 *  ГЕНЕРАЦИЯ МОЛНИЙ
 * ==================================================================== */
function boltPoints(x1, y1, x2, y2, jag) {
    let pts = [[x1, y1], [x2, y2]];
    let disp = jag;
    for (let i = 0; i < 5; i++) {
        const np = [pts[0]];
        for (let j = 0; j < pts.length - 1; j++) {
            const [ax, ay] = pts[j], [bx, by] = pts[j + 1];
            const dx = bx - ax, dy = by - ay;
            const len = Math.hypot(dx, dy) || 1;
            const off = rnd(-disp, disp);
            np.push([(ax + bx) / 2 - (dy / len) * off, (ay + by) / 2 + (dx / len) * off], pts[j + 1]);
        }
        pts = np;
        disp /= 2;
    }
    return pts;
}
function buildBolt(l) {
    const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1);
    l.main = boltPoints(l.x1, l.y1, l.x2, l.y2, len * 0.18);
    l.branches = [];
    for (let i = 0; i < 2; i++) {
        const s = l.main[Math.floor(l.main.length * rnd(0.2, 0.7))];
        const ang = Math.atan2(l.y2 - s[1], l.x2 - s[0]) + rnd(-0.9, 0.9);
        const bl = len * rnd(0.15, 0.35);
        l.branches.push(boltPoints(s[0], s[1], s[0] + Math.cos(ang) * bl, s[1] + Math.sin(ang) * bl, bl * 0.2));
    }
}

/* ====================================================================
 *  ОТРИСОВКА ФОРМ ЧАСТИЦ
 * ==================================================================== */
function drawShape(ctx, p, s, r, g, b) {
    switch (p.shape) {
        case 'мягкий круг':
            ctx.drawImage(softSprite(r, g, b), -s, -s, s * 2, s * 2);
            break;
        case 'квадрат':
            ctx.fillRect(-s, -s, s * 2, s * 2);
            break;
        case 'прямоугольник':
            ctx.fillRect(-s, -s * 0.5, s * 2, s);
            break;
        case 'линия':
            ctx.lineWidth = Math.max(1, s * 0.5);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-s * 2, 0);
            ctx.lineTo(s * 2, 0);
            ctx.stroke();
            break;
        case 'звезда': {
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
                const a = (i * Math.PI) / 5 - Math.PI / 2;
                const rr = i % 2 === 0 ? s * 1.4 : s * 0.6;
                ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            break;
        }
        case 'искра':
            ctx.beginPath();
            ctx.moveTo(0, -s * 1.3);
            ctx.quadraticCurveTo(s * 0.15, -s * 0.15, s * 1.3, 0);
            ctx.quadraticCurveTo(s * 0.15, s * 0.15, 0, s * 1.3);
            ctx.quadraticCurveTo(-s * 0.15, s * 0.15, -s * 1.3, 0);
            ctx.quadraticCurveTo(-s * 0.15, -s * 0.15, 0, -s * 1.3);
            ctx.fill();
            break;
        case 'сердце':
            ctx.beginPath();
            ctx.moveTo(0, s * 0.9);
            ctx.bezierCurveTo(-s * 1.3, s * 0.1, -s * 0.7, -s * 0.9, 0, -s * 0.3);
            ctx.bezierCurveTo(s * 0.7, -s * 0.9, s * 1.3, s * 0.1, 0, s * 0.9);
            ctx.fill();
            break;
        case 'ромб':
            ctx.beginPath();
            ctx.moveTo(0, -s * 1.3);
            ctx.lineTo(s * 0.75, 0);
            ctx.lineTo(0, s * 1.3);
            ctx.lineTo(-s * 0.75, 0);
            ctx.closePath();
            ctx.fill();
            break;
        case 'треугольник':
            ctx.beginPath();
            ctx.moveTo(0, -s * 1.2);
            ctx.lineTo(s * 1.1, s * 0.8);
            ctx.lineTo(-s * 1.1, s * 0.6);
            ctx.closePath();
            ctx.fill();
            break;
        case 'кольцо':
            ctx.lineWidth = p.lineW || 2;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.5, s), 0, TAU);
            ctx.stroke();
            break;
        case 'лист':
            ctx.beginPath();
            ctx.ellipse(0, 0, s * 1.4, s * 0.6, 0, 0, TAU);
            ctx.fill();
            break;
        case 'пузырь': {
            const ga = ctx.globalAlpha;
            ctx.globalAlpha = ga * 0.2;
            ctx.beginPath();
            ctx.arc(0, 0, s, 0, TAU);
            ctx.fill();
            ctx.globalAlpha = ga;
            ctx.lineWidth = Math.max(1, s * 0.12);
            ctx.stroke();
            ctx.globalAlpha = ga * 0.8;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-s * 0.35, -s * 0.35, s * 0.18, 0, TAU);
            ctx.fill();
            break;
        }
        case 'молния':
            ctx.lineWidth = Math.max(1, s * 0.12);
            ctx.lineJoin = 'round';
            ctx.beginPath();
            p.pts.forEach((pt, i) => (i ? ctx.lineTo(pt[0] * s, pt[1] * s) : ctx.moveTo(pt[0] * s, pt[1] * s)));
            ctx.stroke();
            break;
        case 'монета':
            ctx.beginPath();
            ctx.arc(0, 0, s, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = Math.max(1, s * 0.15);
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.65, 0, TAU);
            ctx.stroke();
            break;
        default: // круг
            ctx.beginPath();
            ctx.arc(0, 0, s, 0, TAU);
            ctx.fill();
    }
}

function fontFamily(f) {
    const generic = ['monospace', 'cursive', 'fantasy', 'system-ui', 'serif', 'sans-serif'];
    f = String(f || 'Arial');
    return generic.includes(f) ? f : `"${f}", sans-serif`;
}

/* ====================================================================
 *  OVERLAY — ГЛАВНЫЙ ДВИЖОК ЭФФЕКТОВ
 * ==================================================================== */
class OverlayManager {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.host = null;
        this.stageCanvas = null;
        this.particles = [];
        this.texts = [];
        this.lines = [];
        this.emitters = new Map();
        this.shake = { t: 0, total: 1, power: 0, active: false };
        this.flash = { a: 0, rgb: [255, 255, 255] };
        this.fade = { rgb: [0, 0, 0], a: 0, from: 0, to: 0, t: 0, dur: 0 };
        this.vignette = { s: 0, rgb: [0, 0, 0] };
        this.running = false;
        this.last = 0;
        this.scale = 1;
        this.resetSettings();
    }

    resetSettings() {
        this.gravityAdd = 0;
        this.wind = 0;
        this.timeScale = 1;
        this.sizeMul = 1;
        this.speedMul = 1;
        this.lifeMul = 1;
        this.maxParticles = 1500;
        this.colorMode = 'авто';
        this.blend = 'авто';
        this.shapeOverride = 'авто';
        this.floor = null;
        this.floorBounce = 0.5;
        this.attractor = null;
    }

    toX(x) { return 240 + num(x); }
    toY(y) { return 180 - num(y); }

    /* ---------- холст ---------- */
    _stageCanvas() {
        if (Scratch.renderer && Scratch.renderer.canvas) return Scratch.renderer.canvas;
        for (const c of document.querySelectorAll('canvas')) {
            if (c.id !== 'dashfx-overlay-canvas' && c.width >= 300 && c.height >= 200) return c;
        }
        return null;
    }

    ensure() {
        const sc = this._stageCanvas();
        if (!sc || !sc.parentElement) return false;
        this.stageCanvas = sc;
        if (!this.canvas) {
            const canvas = document.createElement('canvas');
            canvas.id = 'dashfx-overlay-canvas';
            Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none', zIndex: '50' });
            canvas.width = 480;
            canvas.height = 360;
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
        }
        if (this.canvas.parentElement !== sc.parentElement) {
            this.host = sc.parentElement;
            if (getComputedStyle(this.host).position === 'static') this.host.style.position = 'relative';
            this.host.appendChild(this.canvas);
        }
        this.wake();
        return true;
    }

    wake() {
        if (this.running) return;
        this.running = true;
        this.last = performance.now();
        requestAnimationFrame((t) => this._loop(t));
    }

    _fit() {
        const sc = this.stageCanvas;
        const cs = this.canvas.style;
        const w = sc.clientWidth || 480, h = sc.clientHeight || 360;
        cs.left = sc.offsetLeft + 'px';
        cs.top = sc.offsetTop + 'px';
        cs.width = w + 'px';
        cs.height = h + 'px';
        const dpr = window.devicePixelRatio || 1;
        const pw = Math.max(240, Math.round(w * dpr));
        const ph = Math.round(pw * 0.75);
        if (this.canvas.width !== pw || this.canvas.height !== ph) {
            this.canvas.width = pw;
            this.canvas.height = ph;
        }
        this.scale = pw / 480;
        this.cssScale = w / 480;
    }

    /* ---------- частицы ---------- */
    _make(pr, cx, cy, o) {
        const fixed = !!o.fixed;
        const sm = fixed ? 1 : this.sizeMul;
        const vm = fixed ? 1 : this.speedMul;
        const lm = fixed ? 1 : this.lifeMul;
        const dir = o.dir !== undefined ? o.dir : (pr.dir || 0);
        const spread = o.spread !== undefined ? o.spread : (pr.spread !== undefined ? pr.spread : 360);
        const a = ((dir + rnd(-spread / 2, spread / 2)) * Math.PI) / 180;
        const sp = rnd(pr.speed[0], pr.speed[1]) * vm;
        const life = Math.max(0.05, rnd(pr.life[0], pr.life[1]) * lm);
        const size = Math.max(0.5, rnd(pr.size[0], pr.size[1]) * sm);

        let rgb;
        if (this.colorMode === 'мой цвет' || !pr.palette) rgb = o.rgb || [0, 206, 201];
        else rgb = parseColor(pick(pr.palette));
        const rgb2 = o.rgb2 || (pr.end ? parseColor(pr.end) : null);

        const shape = this.shapeOverride !== 'авто' ? this.shapeOverride : (o.shape || pr.shape || 'круг');
        const add = this.blend === 'авто' ? !!pr.add : this.blend === 'свечение';

        const p = {
            shape,
            x: cx + (o.areaW ? rnd(-o.areaW / 2, o.areaW / 2) : 0),
            y: cy + (o.areaH ? rnd(-o.areaH / 2, o.areaH / 2) : 0),
            vx: Math.sin(a) * sp,
            vy: -Math.cos(a) * sp,
            age: 0,
            life,
            size,
            size2: size * (pr.grow !== undefined ? pr.grow : 1),
            gravity: pr.gravity || 0,
            drag: pr.drag || 0,
            rgb, rgb2,
            add,
            glow: !!pr.glow,
            alpha: pr.alpha !== undefined ? pr.alpha : 1,
            fadeK: pr.fadeK || 3,
            fadeIn: pr.fadeIn || 0,
            flicker: !!pr.flicker,
            align: !!pr.align || shape === 'линия',
            upright: !!pr.upright,
            flip: pr.flip || 0,
            sway: pr.sway || null,
            lineW: pr.lineW,
            ph: rnd(0, TAU),
            rot: 0,
            vRot: 0,
            trail: pr.trail ? [] : null,
            trailMax: pr.trail || 0,
            pts: null
        };
        if (!pr.noRot && !p.upright && !p.align) {
            p.rot = rnd(0, TAU);
            p.vRot = rnd(-1, 1) * (pr.spin || 0);
        }
        if (o.size2 !== undefined) p.size2 = o.size2;
        if (shape === 'молния') {
            p.pts = [];
            const n = 7;
            for (let i = 0; i <= n; i++) p.pts.push([-1 + (2 * i) / n, i === 0 || i === n ? 0 : rnd(-0.35, 0.35)]);
        }
        return p;
    }

    // без ensure() — для эмиттеров и внутреннего использования
    emit(type, sx, sy, count, o = {}) {
        const pr = o.preset || PRESETS[type] || PRESETS['искры'];
        const n = clamp(Math.floor(num(count, 1)), 1, 500);
        const cx = this.toX(sx), cy = this.toY(sy);
        for (let i = 0; i < n; i++) {
            if (this.particles.length >= this.maxParticles) break;
            this.particles.push(this._make(pr, cx, cy, o));
        }
    }

    spawn(type, sx, sy, count, o = {}) {
        if (!this.ensure()) return;
        this.emit(type, sx, sy, count, o);
    }

    addEmitter(id, type, x, y, rate, rgb, extra = {}) {
        if (!this.ensure()) return;
        this.emitters.set(String(id), Object.assign({
            id: String(id), type, x, y, rate: Math.max(0, rate), rgb,
            follow: null, acc: 0, time: Infinity, areaW: 0, areaH: 0, weather: false
        }, extra));
    }

    /* ---------- тексты ---------- */
    addAnimatedText(id, text, x, y, style, color, size, duration) {
        if (!this.ensure()) return;
        this.texts = this.texts.filter((t) => t.id !== String(id));
        this.texts.push({
            id: String(id),
            text: String(text),
            x: this.toX(x),
            y: this.toY(y),
            style: style || 'обычный',
            color: color || '#ffffff',
            font: 'Arial',
            size: clamp(num(size, 20), 8, 160),
            duration: Math.max(0.1, num(duration, 3)),
            elapsed: 0
        });
    }
    removeText(id) { this.texts = this.texts.filter((t) => t.id !== String(id)); }

    /* ---------- эффекты экрана ---------- */
    triggerShake(power, dur) {
        if (!this.ensure()) return;
        this.shake.power = Math.max(0, num(power, 8));
        this.shake.total = Math.max(0.05, num(dur, 0.4));
        this.shake.t = this.shake.total;
    }
    triggerFlash(color, alpha) {
        if (!this.ensure()) return;
        this.flash.rgb = parseColor(color);
        this.flash.a = clamp(num(alpha, 0.8), 0, 1);
    }
    startFade(color, alpha, sec) {
        if (!this.ensure()) return;
        this.fade.rgb = parseColor(color, [0, 0, 0]);
        this.fade.from = this.fade.a;
        this.fade.to = clamp(num(alpha, 1), 0, 1);
        this.fade.t = 0;
        this.fade.dur = Math.max(0.01, num(sec, 1));
    }
    setVignette(strength, color) {
        if (!this.ensure()) return;
        this.vignette.s = clamp(num(strength, 0.5), 0, 1);
        this.vignette.rgb = parseColor(color, [0, 0, 0]);
    }
    addBolt(x1, y1, x2, y2, color, width, life) {
        if (!this.ensure()) return;
        const l = {
            kind: 'bolt', x1: this.toX(x1), y1: this.toY(y1), x2: this.toX(x2), y2: this.toY(y2),
            rgb: parseColor(color), width: Math.max(0.5, num(width, 3)), life: Math.max(0.05, num(life, 0.4)), age: 0, gen: 0
        };
        buildBolt(l);
        this.lines.push(l);
        this.emit('искры', x2, y2, 8, { rgb: l.rgb, fixed: true });
    }
    addBeam(x1, y1, x2, y2, color, width, life) {
        if (!this.ensure()) return;
        this.lines.push({
            kind: 'beam', x1: this.toX(x1), y1: this.toY(y1), x2: this.toX(x2), y2: this.toY(y2),
            rgb: parseColor(color), width: Math.max(0.5, num(width, 4)), life: Math.max(0.05, num(life, 0.3)), age: 0
        });
    }

    clearParticles() { this.particles = []; }
    clearAll() {
        this.particles = [];
        this.texts = [];
        this.lines = [];
        this.emitters.clear();
        this.shake.t = 0;
        this.flash.a = 0;
        this.fade.a = 0; this.fade.dur = 0; this.fade.to = 0;
        this.vignette.s = 0;
        if (this.ctx && this.canvas) {
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
        this._endShake();
    }

    _endShake() {
        if (this.shake.active && this.host) {
            this.host.style.transform = '';
            this.shake.active = false;
        }
    }

    _active() {
        return this.particles.length > 0 || this.texts.length > 0 || this.lines.length > 0 ||
            this.emitters.size > 0 || this.flash.a > 0 || this.shake.t > 0 ||
            this.fade.a > 0 || this.fade.dur > 0 || this.vignette.s > 0;
    }

    /* ---------- главный цикл ---------- */
    _loop(now) {
        if (!this.running) return;
        if (!this.canvas || !this.canvas.isConnected || !this.stageCanvas || !this.stageCanvas.isConnected) {
            if (!this.ensure()) { this.running = false; return; }
        }
        const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
        this.last = now;
        const sdt = dt * this.timeScale;

        this._fit();
        const ctx = this.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);

        // тряска
        if (this.shake.t > 0) {
            this.shake.t -= dt;
            const k = Math.max(0, this.shake.t / this.shake.total);
            const m = this.shake.power * k * (this.cssScale || 1);
            if (this.host) this.host.style.transform = `translate(${rnd(-m, m)}px, ${rnd(-m, m)}px)`;
            this.shake.active = true;
        } else this._endShake();

        this._updateEmitters(sdt);
        this._drawBackdrop(ctx, dt);
        this._stepParticles(ctx, sdt, now);
        this._drawLines(ctx, dt);
        this._drawTexts(ctx, dt, now);
        this._drawFlash(ctx, dt);

        if (!this._active()) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.running = false;
            return;
        }
        requestAnimationFrame((t) => this._loop(t));
    }

    _updateEmitters(dt) {
        if (!this.emitters.size) return;
        const rt = Scratch.vm.runtime;
        for (const [id, e] of this.emitters) {
            if (e.follow) {
                if (!rt.targets.includes(e.follow)) { this.emitters.delete(id); continue; }
                e.x = e.follow.x;
                e.y = e.follow.y;
            }
            if (e.time !== Infinity) {
                e.time -= dt;
                if (e.time <= 0) { this.emitters.delete(id); continue; }
            }
            e.acc += e.rate * dt;
            let n = Math.min(60, Math.floor(e.acc));
            e.acc -= Math.floor(e.acc);
            if (n > 0) this.emit(e.type, e.x, e.y, n, { rgb: e.rgb, areaW: e.areaW, areaH: e.areaH });
        }
    }

    _drawBackdrop(ctx, dt) {
        // виньетка
        if (this.vignette.s > 0) {
            const [r, g, b] = this.vignette.rgb;
            const gr = ctx.createRadialGradient(240, 180, 110, 240, 180, 320);
            gr.addColorStop(0, `rgba(${r},${g},${b},0)`);
            gr.addColorStop(1, `rgba(${r},${g},${b},${this.vignette.s})`);
            ctx.fillStyle = gr;
            ctx.fillRect(0, 0, 480, 360);
        }
        // затемнение/заливка
        const f = this.fade;
        if (f.dur > 0) {
            f.t += dt;
            const k = Math.min(1, f.t / f.dur);
            f.a = lerp(f.from, f.to, k);
            if (k >= 1) f.dur = 0;
        }
        if (f.a > 0) {
            ctx.globalAlpha = f.a;
            ctx.fillStyle = `rgb(${f.rgb[0]},${f.rgb[1]},${f.rgb[2]})`;
            ctx.fillRect(0, 0, 480, 360);
            ctx.globalAlpha = 1;
        }
    }

    _drawFlash(ctx, dt) {
        if (this.flash.a > 0) {
            const [r, g, b] = this.flash.rgb;
            ctx.globalAlpha = this.flash.a;
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(0, 0, 480, 360);
            ctx.globalAlpha = 1;
            this.flash.a = Math.max(0, this.flash.a - dt * 2.5);
        }
    }

    _stepParticles(ctx, dt, now) {
        const ps = this.particles;
        const fy = this.floor === null ? null : this.toY(this.floor);
        const att = this.attractor;
        const ax = att ? this.toX(att.x) : 0, ay = att ? this.toY(att.y) : 0;
        let w = 0;
        for (let i = 0; i < ps.length; i++) {
            const p = ps[i];
            p.age += dt;
            if (p.age >= p.life) continue;
            ps[w++] = p;
            const t = p.age / p.life;

            // физика
            if (p.drag) { const k = 1 / (1 + p.drag * dt); p.vx *= k; p.vy *= k; }
            p.vy += (p.gravity + this.gravityAdd) * dt;
            p.vx += this.wind * dt;
            if (att) {
                const dx = ax - p.x, dy = ay - p.y;
                const d = Math.max(20, Math.hypot(dx, dy));
                const acc = att.strength * 300;
                p.vx += (dx / d) * acc * dt;
                p.vy += (dy / d) * acc * dt;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.sway) p.x += Math.sin(p.age * p.sway[1] + p.ph) * p.sway[0] * dt;
            if (fy !== null && p.y > fy && p.vy > 0) {
                p.y = fy;
                p.vy = -p.vy * this.floorBounce;
                p.vx *= 0.8;
                if (Math.abs(p.vy) < 20) p.vy = 0;
            }
            if (p.align) p.rot = Math.atan2(p.vy, p.vx);
            else if (p.upright) p.rot = Math.sin(p.age * 3 + p.ph) * 0.35;
            else p.rot += p.vRot * dt;

            // вид
            const s = Math.max(0.3, lerp(p.size, p.size2, t));
            let a = p.alpha * Math.min(1, (1 - t) * p.fadeK);
            if (p.fadeIn) a *= Math.min(1, t / p.fadeIn);
            if (p.flicker) a *= 0.65 + 0.35 * Math.sin(now * 0.03 + p.ph * 5);
            if (a <= 0.01) continue;

            let r = p.rgb[0], g = p.rgb[1], b = p.rgb[2];
            if (p.rgb2) {
                r = lerp(r, p.rgb2[0], t);
                g = lerp(g, p.rgb2[1], t);
                b = lerp(b, p.rgb2[2], t);
            }
            r |= 0; g |= 0; b |= 0;
            const col = `rgb(${r},${g},${b})`;

            ctx.save();
            ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';

            // хвост
            if (p.trail) {
                p.trail.push(p.x, p.y);
                if (p.trail.length > p.trailMax * 2) p.trail.splice(0, 2);
                const n = p.trail.length / 2;
                if (n > 1) {
                    ctx.strokeStyle = col;
                    ctx.lineCap = 'round';
                    ctx.lineWidth = Math.max(1, s * 0.8);
                    for (let k = 1; k < n; k++) {
                        ctx.globalAlpha = a * (k / n) * 0.55;
                        ctx.beginPath();
                        ctx.moveTo(p.trail[(k - 1) * 2], p.trail[(k - 1) * 2 + 1]);
                        ctx.lineTo(p.trail[k * 2], p.trail[k * 2 + 1]);
                        ctx.stroke();
                    }
                }
            }

            ctx.translate(p.x, p.y);
            // свечение
            if (p.glow) {
                ctx.globalAlpha = a * 0.55;
                ctx.drawImage(softSprite(r, g, b), -s * 3, -s * 3, s * 6, s * 6);
            }
            ctx.globalAlpha = a;
            ctx.rotate(p.rot);
            if (p.flip) ctx.scale(1, Math.cos(p.age * p.flip + p.ph));
            ctx.fillStyle = col;
            ctx.strokeStyle = col;
            drawShape(ctx, p, s, r, g, b);
            ctx.restore();
        }
        ps.length = w;
    }

    _drawLines(ctx, dt) {
        if (!this.lines.length) return;
        const keep = [];
        const strokePts = (pts) => {
            ctx.beginPath();
            pts.forEach((pt, i) => (i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])));
            ctx.stroke();
        };
        for (const l of this.lines) {
            l.age += dt;
            if (l.age >= l.life) continue;
            keep.push(l);
            const t = l.age / l.life;
            let a = 1 - t;
            if (l.kind === 'bolt') {
                if (l.age - l.gen > 0.05) { buildBolt(l); l.gen = l.age; }
                a *= 0.6 + Math.random() * 0.4;
            }
            const sets = l.kind === 'bolt' ? [l.main, ...l.branches] : [[[l.x1, l.y1], [l.x2, l.y2]]];
            const w = l.width * (l.kind === 'beam' ? (1 - t * 0.7) : 1);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            const [r, g, b] = l.rgb;
            const passes = [
                [w * 4, a * 0.22, `rgb(${r},${g},${b})`],
                [w * 2, a * 0.5, `rgb(${r},${g},${b})`],
                [w * 0.8, a, `rgb(${Math.min(255, r + 140)},${Math.min(255, g + 140)},${Math.min(255, b + 140)})`]
            ];
            for (const [lw, al, c] of passes) {
                ctx.lineWidth = lw;
                ctx.globalAlpha = al;
                ctx.strokeStyle = c;
                sets.forEach((pts, idx) => {
                    if (idx > 0) ctx.lineWidth = lw * 0.5;
                    strokePts(pts);
                });
            }
            ctx.restore();
        }
        this.lines = keep;
    }

    _drawTexts(ctx, dt, now) {
        if (!this.texts.length) return;
        for (const t of this.texts) {
            t.elapsed += dt;
            if (t.elapsed >= t.duration) continue;
            const progress = t.elapsed / t.duration;
            // прогресс «входа» анимации за sec секунд (0..1)
            const inT = (sec) => clamp(t.elapsed / sec, 0, 1);
            ctx.save();
            ctx.font = `bold ${t.size}px ${fontFamily(t.font)}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            let text = t.text, x = t.x, y = t.y, alpha = 1, scale = 1, angle = 0, fill = t.color;
            let stroke = false, strokeCol = '#000000', gradient = false;
            let perChar = false, pivot = 0, echo = false, rgbSplit = false, shine = false, chrome = false, blur = 0;
            switch (t.style) {
                case 'печатная машинка':
                case 'печатание+неон':
                    text = t.text.slice(0, Math.floor(t.text.length * Math.min(1, progress * 1.5)));
                    if (t.style === 'печатание+неон') { ctx.shadowColor = t.color; ctx.shadowBlur = 14; }
                    break;
                case 'всплытие': y -= progress * 35; alpha = 1 - progress; break;
                case 'неон': ctx.shadowColor = t.color; ctx.shadowBlur = 12 + Math.sin(now / 150) * 6; break;
                case 'радуга': fill = `hsl(${(now / 5) % 360}, 90%, 65%)`; break;
                case 'волна': y += Math.sin(now / 180) * 8; break;
                case 'глитч':
                    if (Math.random() < 0.25) { x += rnd(-5, 5); y += rnd(-3, 3); }
                    ctx.shadowColor = '#ff0055'; ctx.shadowBlur = 6;
                    break;
                case 'дрожание': x += rnd(-2, 2); y += rnd(-2, 2); break;
                case 'пульсация': scale = 1 + Math.sin(now / 150) * 0.15; break;
                case 'прыжок': y -= Math.abs(Math.sin(now / 200)) * 18; break;
                case 'матрица': fill = '#00ff66'; ctx.shadowColor = '#00ff66'; ctx.shadowBlur = 8; break;
                case 'выцветание': alpha = 1 - progress; break;
                case 'появление': alpha = Math.min(1, progress * 3); break;
                case 'тень':
                    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3; ctx.shadowBlur = 4;
                    break;
                case 'обводка': stroke = true; break;
                case 'огонь': fill = '#ff7675'; ctx.shadowColor = '#fdcb6e'; ctx.shadowBlur = 14 + Math.random() * 6; break;
                case 'лёд': fill = '#74b9ff'; ctx.shadowColor = '#00cec9'; ctx.shadowBlur = 12; break;
                case 'киберпанк': fill = '#00cec9'; ctx.shadowColor = '#ff007f'; ctx.shadowBlur = 14; break;
                case 'золото': fill = '#ffeaa7'; ctx.shadowColor = '#fdcb6e'; ctx.shadowBlur = 10; break;
                case 'вращение': angle = Math.sin(now / 300) * 0.2; break;
                case 'мигание': alpha = Math.sin(now / 120) > 0 ? 1 : 0.2; break;
                case 'пружина': scale = Math.max(0.001, EASINGS.easeOutBack(Math.min(1, t.elapsed / 0.5))); break;
                case 'градиент': gradient = true; break;

                /* ---------- НОВОЕ: появление и движение всего текста ---------- */
                case 'вылет слева':
                    x -= (1 - EASINGS.easeOutCubic(inT(0.6))) * 280; alpha = inT(0.25); break;
                case 'вылет справа':
                    x += (1 - EASINGS.easeOutCubic(inT(0.6))) * 280; alpha = inT(0.25); break;
                case 'вылет сверху':
                    y -= (1 - EASINGS.easeOutCubic(inT(0.6))) * 200; alpha = inT(0.25); break;
                case 'вылет снизу':
                    y += (1 - EASINGS.easeOutCubic(inT(0.6))) * 200; alpha = inT(0.25); break;
                case 'увеличение':
                    scale = Math.max(0.001, EASINGS.easeOutCubic(inT(0.5))); alpha = inT(0.2); break;
                case 'отскок':
                    y -= (1 - bounceOut(inT(0.9))) * 140; alpha = inT(0.15); break;
                case 'кручение': {
                    const e = EASINGS.easeOutCubic(inT(0.9));
                    angle = -(1 - e) * TAU * 1.5;
                    scale = Math.max(0.001, e);
                    alpha = inT(0.2);
                    break;
                }
                case 'фокус':
                    blur = (1 - inT(1)) * 10; alpha = inT(0.6); break;
                case 'сердцебиение': {
                    const ph = ((now / 900) % 1) * TAU;
                    const b1 = Math.pow(Math.max(0, Math.sin(ph)), 6);
                    const b2 = Math.pow(Math.max(0, Math.sin(ph - 1.4)), 6);
                    scale = 1 + 0.16 * b1 + 0.1 * b2;
                    break;
                }
                case 'маятник':
                    pivot = -t.size * 1.3; angle = Math.sin(now / 450) * 0.35; break;

                /* ---------- НОВОЕ: оформление ---------- */
                case 'эхо': echo = true; break;
                case 'хром':
                    chrome = true;
                    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
                    break;
                case 'блик': shine = true; break;
                case 'RGB-сдвиг': rgbSplit = true; break;

                /* ---------- НОВОЕ: анимации по буквам ---------- */
                case 'буквы-свет':
                    perChar = true;
                    ctx.shadowColor = t.color; ctx.shadowBlur = 12;
                    break;
                case 'буквы-волна':
                case 'буквы-каскад':
                case 'буквы-прыжки':
                case 'буквы-радуга':
                case 'буквы-поп':
                case 'буквы-флип':
                case 'буквы-мерцание':
                case 'буквы-тряска':
                case 'сборка-разлёт':
                case 'буквы-растворение':
                    perChar = true;
                    break;
                default: break;
            }
            // плавное исчезновение в конце
            alpha *= clamp((t.duration - t.elapsed) / 0.3, 0, 1);
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.translate(x, y);
            if (angle) {
                if (pivot) { ctx.translate(0, pivot); ctx.rotate(angle); ctx.translate(0, -pivot); }
                else ctx.rotate(angle);
            }
            if (scale !== 1) ctx.scale(scale, scale);
            if (blur > 0.2) ctx.filter = `blur(${blur.toFixed(1)}px)`;

            if (gradient) {
                const hw = Math.max(10, ctx.measureText(text).width / 2);
                const gr = ctx.createLinearGradient(-hw, 0, hw, 0);
                gr.addColorStop(0, t.color);
                gr.addColorStop(1, `hsl(${(now / 10) % 360}, 90%, 65%)`);
                fill = gr;
            }
            if (shine) {
                // светлая полоса, пробегающая по тексту
                const hw = Math.max(10, ctx.measureText(text).width / 2);
                const gr = ctx.createLinearGradient(-hw, 0, hw, 0);
                const pos = ((now / 1100) % 1.7) - 0.35;
                const c = (v) => clamp(v, 0, 1);
                gr.addColorStop(0, t.color);
                gr.addColorStop(c(pos - 0.15), t.color);
                gr.addColorStop(c(pos), '#ffffff');
                gr.addColorStop(c(pos + 0.15), t.color);
                gr.addColorStop(1, t.color);
                fill = gr;
            }
            if (chrome) {
                // металлический вертикальный градиент
                const hh = t.size * 0.6;
                const gr = ctx.createLinearGradient(0, -hh, 0, hh);
                gr.addColorStop(0, '#ffffff');
                gr.addColorStop(0.45, '#b2bec3');
                gr.addColorStop(0.5, '#636e72');
                gr.addColorStop(0.55, '#dfe6e9');
                gr.addColorStop(1, '#ffffff');
                fill = gr;
                stroke = true;
                strokeCol = '#2d3436';
            }

            if (perChar) {
                this._drawChars(ctx, text, t, t.style, now, fill, stroke, strokeCol);
            } else {
                if (stroke) {
                    ctx.strokeStyle = strokeCol;
                    ctx.lineWidth = chrome ? 3 : 4;
                    ctx.lineJoin = 'round';
                    ctx.strokeText(text, 0, 0);
                }
                if (echo) {
                    // затухающие «призраки» вокруг текста
                    const ga = ctx.globalAlpha;
                    ctx.fillStyle = fill;
                    for (let k = 3; k >= 1; k--) {
                        ctx.globalAlpha = ga * (0.5 - k * 0.13);
                        ctx.fillText(text, Math.cos(now / 400) * k * 5, Math.sin(now / 400) * k * 5);
                    }
                    ctx.globalAlpha = ga;
                }
                if (rgbSplit) {
                    // цветовое расслоение: красный и голубой сдвинуты в стороны
                    const d = 2 + Math.abs(Math.sin(now / 150)) * 4 + (Math.random() < 0.1 ? rnd(0, 6) : 0);
                    const ga = ctx.globalAlpha;
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.fillStyle = '#ff0040';
                    ctx.fillText(text, -d, 0);
                    ctx.fillStyle = '#00ffff';
                    ctx.fillText(text, d, 0);
                    ctx.globalAlpha = ga * 0.85;
                    ctx.fillStyle = fill;
                    ctx.fillText(text, 0, 0);
                } else {
                    ctx.fillStyle = fill;
                    ctx.fillText(text, 0, 0);
                }
            }
            ctx.restore();
        }
        this.texts = this.texts.filter((t) => t.elapsed < t.duration);
    }

    /* ---------- анимации по буквам ---------- */
    _drawChars(ctx, text, t, style, now, fill, stroke, strokeCol) {
        const chars = Array.from(text);
        const n = chars.length;
        if (!n) return;
        const widths = chars.map((c) => ctx.measureText(c).width);
        const total = widths.reduce((a, b) => a + b, 0);
        const el = t.elapsed, dur = t.duration, size = t.size;
        const baseAlpha = ctx.globalAlpha;
        // задержка между буквами: не больше половины длительности на весь текст
        const step = Math.min(0.07, (dur * 0.5) / Math.max(1, n));
        const seg = Math.min(0.7, dur * 0.35);
        let cx = -total / 2;
        ctx.textAlign = 'center';

        for (let i = 0; i < n; i++) {
            const w = widths[i];
            const px = cx + w / 2;
            cx += w;
            const ch = chars[i];
            if (ch === ' ' || ch === '\n' || ch === '\t') continue;

            let dx = 0, dy = 0, sc = 1, rot = 0, al = 1, flipX = 1, col = fill;
            switch (style) {
                case 'буквы-волна':
                    dy = Math.sin(now / 200 + i * 0.55) * size * 0.35;
                    break;
                case 'буквы-каскад': {
                    const l = clamp((el - i * step) / 0.5, 0, 1);
                    dy = -(1 - bounceOut(l)) * size * 2.5;
                    al = clamp(l * 4, 0, 1);
                    break;
                }
                case 'буквы-прыжки':
                    dy = -Math.abs(Math.sin(now / 260 - i * 0.45)) * size * 0.6;
                    break;
                case 'буквы-радуга':
                    col = `hsl(${(now / 6 + i * 28) % 360}, 90%, 65%)`;
                    break;
                case 'буквы-поп': {
                    const l = clamp((el - i * step) / 0.35, 0, 1);
                    sc = Math.max(0.001, EASINGS.easeOutBack(l));
                    al = clamp(l * 5, 0, 1);
                    break;
                }
                case 'буквы-флип': {
                    flipX = Math.cos(now / 350 + i * 0.7);
                    if (Math.abs(flipX) < 0.03) flipX = 0.03;
                    break;
                }
                case 'буквы-мерцание':
                    al = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 110 + hrand(i, 1) * TAU * 2));
                    break;
                case 'буквы-тряска':
                    dx = rnd(-2, 2);
                    dy = rnd(-2, 2);
                    break;
                case 'буквы-свет': {
                    // световая волна бежит по буквам
                    const pos = ((now / 80) % (n + 6)) - 3;
                    const k = clamp(1 - Math.abs(i - pos) / 3, 0, 1);
                    al = 0.3 + 0.7 * k;
                    sc = 1 + 0.2 * k;
                    break;
                }
                case 'сборка-разлёт': {
                    // сначала буквы слетаются, в конце разлетаются
                    const eIn = EASINGS.easeOutCubic(clamp(el / seg, 0, 1));
                    const eOut = EASINGS.easeInCubic(clamp((el - (dur - seg)) / seg, 0, 1));
                    const away = (1 - eIn) + eOut;
                    const ang = hrand(i, 2) * TAU;
                    const dist = 80 + hrand(i, 3) * 160;
                    dx = Math.cos(ang) * dist * away;
                    dy = Math.sin(ang) * dist * away;
                    rot = (hrand(i, 4) - 0.5) * 6 * away;
                    al = eIn * (1 - eOut);
                    break;
                }
                case 'буквы-растворение': {
                    const l = clamp((el - (dur * 0.5 + (i / n) * dur * 0.35)) / 0.3, 0, 1);
                    al = 1 - l;
                    dy = -l * 14;
                    sc = 1 + l * 0.3;
                    break;
                }
                default: break;
            }

            ctx.save();
            ctx.globalAlpha = baseAlpha * clamp(al, 0, 1);
            ctx.translate(px + dx, dy);
            if (rot) ctx.rotate(rot);
            if (sc !== 1 || flipX !== 1) ctx.scale(sc * flipX, sc);
            if (stroke) {
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = 4;
                ctx.lineJoin = 'round';
                ctx.strokeText(ch, 0, 0);
            }
            ctx.fillStyle = col;
            ctx.fillText(ch, 0, 0);
            ctx.restore();
        }
    }
}

/* ====================================================================
 *  РАСШИРЕНИЕ
 * ==================================================================== */
const N = (d) => ({ type: Scratch.ArgumentType.NUMBER, defaultValue: d });
const S = (d, menu) => (menu ? { type: Scratch.ArgumentType.STRING, menu, defaultValue: d } : { type: Scratch.ArgumentType.STRING, defaultValue: d });
const C = (d) => ({ type: Scratch.ArgumentType.COLOR, defaultValue: d });

class DashFXUltra {
    constructor() {
        this.overlay = new OverlayManager();
        this.tweens = new Map();
        try {
            Scratch.vm.runtime.on('PROJECT_STOP_ALL', () => {
                this.overlay.clearAll();
                this.overlay.resetSettings();
                this._cancelAllTweens();
            });
        } catch (e) { /* ignore */ }
    }

    getInfo() {
        return {
            id: 'dashFXUltra',
            name: 'DashFX Ultra',
            color1: '#E84393',
            color2: '#D63031',
            color3: '#B33771',
            menus: {
                easings: { acceptReporters: true, items: Object.keys(EASINGS) },
                particleTypes: { acceptReporters: true, items: Object.keys(PRESETS) },
                shapes: { acceptReporters: true, items: SHAPES },
                shapesAuto: { acceptReporters: true, items: ['авто', ...SHAPES] },
                weatherTypes: { acceptReporters: true, items: Object.keys(WEATHER) },
                blendModes: { acceptReporters: true, items: ['авто', 'обычный', 'свечение'] },
                colorModes: { acceptReporters: true, items: ['авто', 'мой цвет'] },
                textProps: { acceptReporters: true, items: ['текст', 'x', 'y', 'цвет', 'размер', 'стиль', 'шрифт'] },
                fonts: {
                    acceptReporters: true,
                    items: ['Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Courier New', 'Trebuchet MS', 'Impact', 'Comic Sans MS', 'Tahoma', 'Lucida Console', 'Palatino', 'Garamond', 'Bookman', 'Segoe UI', 'Roboto', 'Open Sans', 'Montserrat', 'Lato', 'Poppins', 'Oswald', 'Raleway', 'Nunito', 'Ubuntu', 'Merriweather', 'Playfair Display', 'Fira Code', 'JetBrains Mono', 'Consolas', 'Monaco', 'system-ui', 'monospace', 'cursive', 'fantasy', 'PT Sans', 'PT Serif', 'PT Mono', 'Rubik', 'Comfortaa', 'Inter', 'Manrope', 'Nunito Sans', 'Exo 2', 'Jura', 'Russo One', 'Press Start 2P', 'Lobster', 'Pacifico', 'Caveat', 'Bad Script', 'Marck Script', 'Cormorant Garamond', 'Yanone Kaffeesatz', 'Fira Sans', 'IBM Plex Sans', 'Source Sans 3', 'Noto Sans', 'Noto Serif']
                },
                textStyles: { acceptReporters: true, items: TEXT_STYLES }
            },
            blocks: [
                /* ---------------- СПРАЙТ ---------------- */
                { blockType: Scratch.BlockType.LABEL, text: 'Плавные анимации спрайта (Tween)' },
                { opcode: 'tweenXY', blockType: Scratch.BlockType.COMMAND, text: 'плавно в x:[X] y:[Y] за [SEC] сек стиль [EASE]', arguments: { X: N(0), Y: N(0), SEC: N(0.8), EASE: S('easeOutBack', 'easings') } },
                { opcode: 'tweenX', blockType: Scratch.BlockType.COMMAND, text: 'плавно x до [X] за [SEC] сек стиль [EASE]', arguments: { X: N(100), SEC: N(0.6), EASE: S('easeInOutQuad', 'easings') } },
                { opcode: 'tweenY', blockType: Scratch.BlockType.COMMAND, text: 'плавно y до [Y] за [SEC] сек стиль [EASE]', arguments: { Y: N(100), SEC: N(0.6), EASE: S('easeInOutQuad', 'easings') } },
                { opcode: 'tweenToMouse', blockType: Scratch.BlockType.COMMAND, text: 'плавно к указателю мыши за [SEC] сек стиль [EASE]', arguments: { SEC: N(0.5), EASE: S('easeOutCubic', 'easings') } },
                { opcode: 'tweenSize', blockType: Scratch.BlockType.COMMAND, text: 'плавно размер до [SIZE]% за [SEC] сек стиль [EASE]', arguments: { SIZE: N(120), SEC: N(0.5), EASE: S('easeOutElastic', 'easings') } },
                { opcode: 'tweenAngle', blockType: Scratch.BlockType.COMMAND, text: 'плавно повернуть к [DIR]° за [SEC] сек стиль [EASE]', arguments: { DIR: N(90), SEC: N(0.6), EASE: S('easeInOutCubic', 'easings') } },
                { opcode: 'tweenGhost', blockType: Scratch.BlockType.COMMAND, text: 'плавно прозрачность до [GHOST] за [SEC] сек', arguments: { GHOST: N(0), SEC: N(0.5) } },
                { opcode: 'tweenColor', blockType: Scratch.BlockType.COMMAND, text: 'плавно эффект цвета до [COLOR] за [SEC] сек', arguments: { COLOR: N(100), SEC: N(1) } },
                { opcode: 'tweenBrightness', blockType: Scratch.BlockType.COMMAND, text: 'плавно яркость до [VAL] за [SEC] сек', arguments: { VAL: N(50), SEC: N(0.5) } },
                { opcode: 'pulseSprite', blockType: Scratch.BlockType.COMMAND, text: 'пульсация спрайта [SCALE]% за [SEC] сек', arguments: { SCALE: N(115), SEC: N(0.3) } },
                { opcode: 'jumpSprite', blockType: Scratch.BlockType.COMMAND, text: 'прыжок спрайта на [HEIGHT] за [SEC] сек', arguments: { HEIGHT: N(40), SEC: N(0.4) } },
                { opcode: 'wobbleSprite', blockType: Scratch.BlockType.COMMAND, text: 'покачивание на [ANGLE]° за [SEC] сек', arguments: { ANGLE: N(15), SEC: N(0.5) } },
                { opcode: 'shakeSprite', blockType: Scratch.BlockType.COMMAND, text: 'потрясти спрайт силой [POWER] на [SEC] сек', arguments: { POWER: N(6), SEC: N(0.4) } },
                { opcode: 'stopTweens', blockType: Scratch.BlockType.COMMAND, text: 'остановить анимации этого спрайта' },
                '---',

                /* ---------------- ТЕКСТ ---------------- */
                { blockType: Scratch.BlockType.LABEL, text: 'Анимированный текст поверх сцены' },
                { opcode: 'showText', blockType: Scratch.BlockType.COMMAND, text: 'текст id:[ID] "[TEXT]" x:[X] y:[Y] стиль:[STYLE] цвет:[COLOR] размер:[SIZE] на [SEC] сек', arguments: { ID: S('title'), TEXT: S('Привет, DashBlocks!'), X: N(0), Y: N(100), STYLE: S('неон', 'textStyles'), COLOR: C('#00cec9'), SIZE: N(24), SEC: N(3) } },
                { opcode: 'editText', blockType: Scratch.BlockType.COMMAND, text: 'изменить текст id:[ID] [PROP] на [VAL]', arguments: { ID: S('title'), PROP: S('текст', 'textProps'), VAL: S('Новый текст!') } },
                { opcode: 'setTextFont', blockType: Scratch.BlockType.COMMAND, text: 'шрифт текста id:[ID] [FONT]', arguments: { ID: S('title'), FONT: S('Arial', 'fonts') } },
                { opcode: 'hideText', blockType: Scratch.BlockType.COMMAND, text: 'удалить текст id:[ID]', arguments: { ID: S('title') } },
                { opcode: 'textExists', blockType: Scratch.BlockType.BOOLEAN, text: 'текст id:[ID] существует?', arguments: { ID: S('title') } },
                '---',

                /* ---------------- ЧАСТИЦЫ: ВЗРЫВЫ ---------------- */
                { blockType: Scratch.BlockType.LABEL, text: 'Частицы: выброс' },
                { opcode: 'spawnParticles', blockType: Scratch.BlockType.COMMAND, text: 'частицы [TYPE] в x:[X] y:[Y] кол-во:[COUNT] цвет:[COLOR]', arguments: { TYPE: S('конфетти', 'particleTypes'), X: N(0), Y: N(0), COUNT: N(40), COLOR: C('#00cec9') } },
                { opcode: 'spawnAtSprite', blockType: Scratch.BlockType.COMMAND, text: 'частицы [TYPE] на этом спрайте кол-во:[COUNT] цвет:[COLOR]', arguments: { TYPE: S('искры', 'particleTypes'), COUNT: N(30), COLOR: C('#00cec9') } },
                { opcode: 'spawnAtMouse', blockType: Scratch.BlockType.COMMAND, text: 'частицы [TYPE] у указателя мыши кол-во:[COUNT] цвет:[COLOR]', arguments: { TYPE: S('магия', 'particleTypes'), COUNT: N(10), COLOR: C('#a29bfe') } },
                { opcode: 'spawnDirected', blockType: Scratch.BlockType.COMMAND, text: 'частицы [TYPE] в x:[X] y:[Y] кол-во:[COUNT] направление:[DIR]° разброс:[SPREAD]° цвет:[COLOR]', arguments: { TYPE: S('искры', 'particleTypes'), X: N(0), Y: N(0), COUNT: N(30), DIR: N(0), SPREAD: N(40), COLOR: C('#fdcb6e') } },
                { opcode: 'customParticles', blockType: Scratch.BlockType.COMMAND, text: 'свои частицы форма:[SHAPE] x:[X] y:[Y] кол-во:[COUNT] цвет:[COLOR] → [COLOR2] размер:[SIZE] скорость:[SPEED] жизнь:[LIFE] сек напр.:[DIR]° разброс:[SPREAD]° гравитация:[GRAV]', arguments: { SHAPE: S('звезда', 'shapes'), X: N(0), Y: N(0), COUNT: N(30), COLOR: C('#ffeaa7'), COLOR2: C('#d63031'), SIZE: N(5), SPEED: N(200), LIFE: N(1.2), DIR: N(0), SPREAD: N(360), GRAV: N(200) } },
                { opcode: 'shockwave', blockType: Scratch.BlockType.COMMAND, text: 'волна-кольцо в x:[X] y:[Y] радиус:[R] за [SEC] сек цвет:[COLOR]', arguments: { X: N(0), Y: N(0), R: N(80), SEC: N(0.6), COLOR: C('#ffffff') } },
                { opcode: 'lightning', blockType: Scratch.BlockType.COMMAND, text: 'молния от x:[X1] y:[Y1] до x:[X2] y:[Y2] цвет:[COLOR] толщина:[W] на [SEC] сек', arguments: { X1: N(0), Y1: N(180), X2: N(0), Y2: N(-120), COLOR: C('#81ecec'), W: N(3), SEC: N(0.4) } },
                { opcode: 'beam', blockType: Scratch.BlockType.COMMAND, text: 'луч от x:[X1] y:[Y1] до x:[X2] y:[Y2] цвет:[COLOR] толщина:[W] на [SEC] сек', arguments: { X1: N(-100), Y1: N(0), X2: N(100), Y2: N(0), COLOR: C('#ff7675'), W: N(4), SEC: N(0.3) } },
                '---',

                /* ---------------- ЧАСТИЦЫ: ЭМИТТЕРЫ ---------------- */
                { blockType: Scratch.BlockType.LABEL, text: 'Частицы: эмиттеры и погода' },
                { opcode: 'startEmitter', blockType: Scratch.BlockType.COMMAND, text: 'эмиттер id:[ID] [TYPE] в x:[X] y:[Y] [RATE] част/сек цвет:[COLOR] работать [SEC] сек (0 = всегда)', arguments: { ID: S('em1'), TYPE: S('огонь', 'particleTypes'), X: N(0), Y: N(-100), RATE: N(40), COLOR: C('#00cec9'), SEC: N(0) } },
                { opcode: 'startEmitterOnSprite', blockType: Scratch.BlockType.COMMAND, text: 'эмиттер id:[ID] [TYPE] на этом спрайте [RATE] част/сек цвет:[COLOR]', arguments: { ID: S('trail'), TYPE: S('искры', 'particleTypes'), RATE: N(30), COLOR: C('#00cec9') } },
                { opcode: 'moveEmitter', blockType: Scratch.BlockType.COMMAND, text: 'переместить эмиттер id:[ID] в x:[X] y:[Y]', arguments: { ID: S('em1'), X: N(0), Y: N(0) } },
                { opcode: 'setEmitterRate', blockType: Scratch.BlockType.COMMAND, text: 'частота эмиттера id:[ID] = [RATE] част/сек', arguments: { ID: S('em1'), RATE: N(60) } },
                { opcode: 'stopEmitter', blockType: Scratch.BlockType.COMMAND, text: 'остановить эмиттер id:[ID]', arguments: { ID: S('em1') } },
                { opcode: 'stopAllEmitters', blockType: Scratch.BlockType.COMMAND, text: 'остановить все эмиттеры' },
                { opcode: 'emitterExists', blockType: Scratch.BlockType.BOOLEAN, text: 'эмиттер id:[ID] работает?', arguments: { ID: S('em1') } },
                { opcode: 'weatherOn', blockType: Scratch.BlockType.COMMAND, text: 'включить погоду [TYPE] интенсивность [RATE] част/сек цвет:[COLOR]', arguments: { TYPE: S('снег', 'weatherTypes'), RATE: N(30), COLOR: C('#ffffff') } },
                { opcode: 'weatherOff', blockType: Scratch.BlockType.COMMAND, text: 'выключить всю погоду' },
                '---',

                /* ---------------- ЧАСТИЦЫ: НАСТРОЙКИ ---------------- */
                { blockType: Scratch.BlockType.LABEL, text: 'Частицы: физика и настройки' },
                { opcode: 'setWind', blockType: Scratch.BlockType.COMMAND, text: 'ветер [WIND] гравитация [GRAV] (для всех частиц)', arguments: { WIND: N(0), GRAV: N(0) } },
                { opcode: 'setFloor', blockType: Scratch.BlockType.COMMAND, text: 'пол для частиц y:[Y] отскок:[BOUNCE]%', arguments: { Y: N(-150), BOUNCE: N(50) } },
                { opcode: 'removeFloor', blockType: Scratch.BlockType.COMMAND, text: 'убрать пол для частиц' },
                { opcode: 'setAttractor', blockType: Scratch.BlockType.COMMAND, text: 'притягивать частицы к x:[X] y:[Y] сила:[POWER] (минус = отталкивать)', arguments: { X: N(0), Y: N(0), POWER: N(1) } },
                { opcode: 'removeAttractor', blockType: Scratch.BlockType.COMMAND, text: 'убрать притяжение частиц' },
                { opcode: 'setMultipliers', blockType: Scratch.BlockType.COMMAND, text: 'множители частиц: размер [SIZE]% скорость [SPEED]% жизнь [LIFE]%', arguments: { SIZE: N(100), SPEED: N(100), LIFE: N(100) } },
                { opcode: 'setTimeScale', blockType: Scratch.BlockType.COMMAND, text: 'скорость времени частиц [PERCENT]%', arguments: { PERCENT: N(100) } },
                { opcode: 'setMaxParticles', blockType: Scratch.BlockType.COMMAND, text: 'максимум частиц [MAX]', arguments: { MAX: N(1500) } },
                { opcode: 'setColorMode', blockType: Scratch.BlockType.COMMAND, text: 'цвет частиц: [MODE]', arguments: { MODE: S('авто', 'colorModes') } },
                { opcode: 'setBlend', blockType: Scratch.BlockType.COMMAND, text: 'смешивание частиц: [MODE]', arguments: { MODE: S('авто', 'blendModes') } },
                { opcode: 'setShapeOverride', blockType: Scratch.BlockType.COMMAND, text: 'форма всех частиц: [SHAPE]', arguments: { SHAPE: S('авто', 'shapesAuto') } },
                { opcode: 'resetParticleSettings', blockType: Scratch.BlockType.COMMAND, text: 'сбросить настройки частиц' },
                { opcode: 'particleCount', blockType: Scratch.BlockType.REPORTER, text: 'количество частиц' },
                { opcode: 'emitterCount', blockType: Scratch.BlockType.REPORTER, text: 'количество эмиттеров' },
                '---',

                /* ---------------- ЭКРАН ---------------- */
                { blockType: Scratch.BlockType.LABEL, text: 'Эффекты экрана' },
                { opcode: 'screenShake', blockType: Scratch.BlockType.COMMAND, text: 'тряска экрана сила:[POWER] на [SEC] сек', arguments: { POWER: N(10), SEC: N(0.4) } },
                { opcode: 'screenFlash', blockType: Scratch.BlockType.COMMAND, text: 'вспышка экрана цвет:[COLOR] яркость:[ALPHA]', arguments: { COLOR: C('#ffffff'), ALPHA: N(0.8) } },
                { opcode: 'screenFade', blockType: Scratch.BlockType.COMMAND, text: 'затемнить экран цвет:[COLOR] до [ALPHA] за [SEC] сек (0 = убрать)', arguments: { COLOR: C('#000000'), ALPHA: N(1), SEC: N(1) } },
                { opcode: 'screenVignette', blockType: Scratch.BlockType.COMMAND, text: 'виньетка сила:[STRENGTH] цвет:[COLOR] (0 = выкл)', arguments: { STRENGTH: N(0.6), COLOR: C('#000000') } },
                { opcode: 'clearParticles', blockType: Scratch.BlockType.COMMAND, text: 'убрать все частицы' },
                { opcode: 'clearAllFX', blockType: Scratch.BlockType.COMMAND, text: 'очистить все эффекты и тексты' }
            ]
        };
    }

    /* ============ TWEEN-движок ============ */
    _cancelKeys(target, keys) {
        for (const k of keys) {
            const key = target.id + ':' + k;
            const tw = this.tweens.get(key);
            if (tw) { tw.cancel(); this.tweens.delete(key); }
        }
    }
    _cancelAllTweens() {
        for (const tw of this.tweens.values()) tw.cancel();
        this.tweens.clear();
    }
    _tween(target, key, sec, easeName, update, cancelAlso = []) {
        this._cancelKeys(target, [key, ...cancelAlso]);
        const dur = Math.max(0.01, num(sec, 0.5)) * 1000;
        const easeFn = EASINGS[easeName] || EASINGS.linear;
        const id = target.id + ':' + key;
        return new Promise((resolve) => {
            const tw = { cancelled: false, cancel() { this.cancelled = true; resolve(); } };
            this.tweens.set(id, tw);
            const start = performance.now();
            const step = (now) => {
                if (tw.cancelled) return;
                const t = clamp((now - start) / dur, 0, 1);
                try { update(easeFn(t)); } catch (e) { t >= 0 && (tw.cancelled = true); }
                if (tw.cancelled) { resolve(); return; }
                if (t < 1) requestAnimationFrame(step);
                else {
                    if (this.tweens.get(id) === tw) this.tweens.delete(id);
                    resolve();
                }
            };
            requestAnimationFrame(step);
        });
    }

    /* ============ БЛОКИ СПРАЙТА ============ */
    tweenXY(args, util) {
        const tg = util.target, sx = tg.x, sy = tg.y, ex = num(args.X), ey = num(args.Y);
        return this._tween(tg, 'pos', args.SEC, args.EASE, (p) => tg.setXY(lerp(sx, ex, p), lerp(sy, ey, p)), ['x', 'y']);
    }
    tweenX(args, util) {
        const tg = util.target, sx = tg.x, ex = num(args.X);
        return this._tween(tg, 'x', args.SEC, args.EASE, (p) => tg.setXY(lerp(sx, ex, p), tg.y), ['pos']);
    }
    tweenY(args, util) {
        const tg = util.target, sy = tg.y, ey = num(args.Y);
        return this._tween(tg, 'y', args.SEC, args.EASE, (p) => tg.setXY(tg.x, lerp(sy, ey, p)), ['pos']);
    }
    tweenToMouse(args, util) {
        const tg = util.target, sx = tg.x, sy = tg.y;
        const ex = util.ioQuery('mouse', 'getScratchX'), ey = util.ioQuery('mouse', 'getScratchY');
        return this._tween(tg, 'pos', args.SEC, args.EASE, (p) => tg.setXY(lerp(sx, ex, p), lerp(sy, ey, p)), ['x', 'y']);
    }
    tweenSize(args, util) {
        const tg = util.target, s0 = tg.size, s1 = num(args.SIZE, 100);
        return this._tween(tg, 'size', args.SEC, args.EASE, (p) => tg.setSize(lerp(s0, s1, p)));
    }
    tweenAngle(args, util) {
        const tg = util.target, d0 = tg.direction, d1 = num(args.DIR, 90);
        return this._tween(tg, 'dir', args.SEC, args.EASE, (p) => tg.setDirection(lerp(d0, d1, p)));
    }
    tweenGhost(args, util) {
        const tg = util.target, g0 = tg.effects.ghost || 0, g1 = clamp(num(args.GHOST), 0, 100);
        return this._tween(tg, 'ghost', args.SEC, 'easeInOutQuad', (p) => tg.setEffect('ghost', lerp(g0, g1, p)));
    }
    tweenColor(args, util) {
        const tg = util.target, c0 = tg.effects.color || 0, c1 = num(args.COLOR);
        return this._tween(tg, 'color', args.SEC, 'linear', (p) => tg.setEffect('color', lerp(c0, c1, p)));
    }
    tweenBrightness(args, util) {
        const tg = util.target, b0 = tg.effects.brightness || 0, b1 = num(args.VAL);
        return this._tween(tg, 'bright', args.SEC, 'easeInOutQuad', (p) => tg.setEffect('brightness', lerp(b0, b1, p)));
    }
    async pulseSprite(args, util) {
        const tg = util.target, orig = tg.size, peak = num(args.SCALE, 115), half = num(args.SEC, 0.3) / 2;
        await this._tween(tg, 'size', half, 'easeOutQuad', (p) => tg.setSize(lerp(orig, peak, p)));
        await this._tween(tg, 'size', half, 'easeInQuad', (p) => tg.setSize(lerp(peak, orig, p)));
    }
    async jumpSprite(args, util) {
        const tg = util.target, y0 = tg.y, h = num(args.HEIGHT, 40), half = num(args.SEC, 0.4) / 2;
        await this._tween(tg, 'y', half, 'easeOutQuad', (p) => tg.setXY(tg.x, y0 + h * p), ['pos']);
        await this._tween(tg, 'y', half, 'easeInQuad', (p) => tg.setXY(tg.x, y0 + h * (1 - p)), ['pos']);
    }
    async wobbleSprite(args, util) {
        const tg = util.target, orig = tg.direction, ang = num(args.ANGLE, 15), dur = num(args.SEC, 0.5) / 4;
        await this._tween(tg, 'dir', dur, 'easeOutSine', (p) => tg.setDirection(orig + ang * p));
        await this._tween(tg, 'dir', dur * 2, 'easeInOutSine', (p) => tg.setDirection(orig + ang - ang * 2 * p));
        await this._tween(tg, 'dir', dur, 'easeInSine', (p) => tg.setDirection(orig - ang + ang * p));
    }
    shakeSprite(args, util) {
        const tg = util.target, ox = tg.x, oy = tg.y, pw = num(args.POWER, 6);
        return this._tween(tg, 'shake', args.SEC, 'linear', (p) => {
            const m = pw * (1 - p);
            tg.setXY(p >= 1 ? ox : ox + rnd(-m, m), p >= 1 ? oy : oy + rnd(-m, m));
        }, ['pos', 'x', 'y']);
    }
    stopTweens(args, util) {
        this._cancelKeys(util.target, ['pos', 'x', 'y', 'size', 'dir', 'ghost', 'color', 'bright', 'shake']);
    }

    /* ============ ТЕКСТ ============ */
    showText(args) {
        this.overlay.addAnimatedText(args.ID, args.TEXT, args.X, args.Y, args.STYLE, args.COLOR, args.SIZE, args.SEC);
    }
    editText(args) {
        const t = this.overlay.texts.find((i) => i.id === String(args.ID));
        if (!t) return;
        const v = args.VAL;
        switch (String(args.PROP)) {
            case 'текст': t.text = String(v); break;
            case 'x': t.x = this.overlay.toX(v); break;
            case 'y': t.y = this.overlay.toY(v); break;
            case 'цвет': t.color = String(v); break;
            case 'размер': t.size = clamp(num(v, 20), 8, 160); break;
            case 'стиль': t.style = String(v); break;
            case 'шрифт': t.font = String(v); break;
        }
    }
    setTextFont(args) {
        const t = this.overlay.texts.find((i) => i.id === String(args.ID));
        if (t) t.font = String(args.FONT || 'Arial');
    }
    hideText(args) { this.overlay.removeText(args.ID); }
    textExists(args) { return this.overlay.texts.some((t) => t.id === String(args.ID)); }

    /* ============ ЧАСТИЦЫ: ВЫБРОС ============ */
    spawnParticles(args) {
        this.overlay.spawn(args.TYPE, num(args.X), num(args.Y), num(args.COUNT, 20), { rgb: parseColor(args.COLOR) });
    }
    spawnAtSprite(args, util) {
        this.overlay.spawn(args.TYPE, util.target.x, util.target.y, num(args.COUNT, 20), { rgb: parseColor(args.COLOR) });
    }
    spawnAtMouse(args, util) {
        const x = util.ioQuery('mouse', 'getScratchX'), y = util.ioQuery('mouse', 'getScratchY');
        this.overlay.spawn(args.TYPE, x, y, num(args.COUNT, 5), { rgb: parseColor(args.COLOR) });
    }
    spawnDirected(args) {
        this.overlay.spawn(args.TYPE, num(args.X), num(args.Y), num(args.COUNT, 20), {
            rgb: parseColor(args.COLOR), dir: num(args.DIR), spread: clamp(num(args.SPREAD, 40), 0, 360)
        });
    }
    customParticles(args) {
        const sp = Math.max(0, num(args.SPEED, 200)), life = Math.max(0.1, num(args.LIFE, 1)), size = Math.max(1, num(args.SIZE, 5));
        const preset = {
            shape: String(args.SHAPE), speed: [sp * 0.5, sp], life: [life * 0.7, life], size: [size * 0.7, size],
            grow: 0.3, gravity: num(args.GRAV, 0), drag: 0.8, add: false, glow: false
        };
        this.overlay.spawn('', num(args.X), num(args.Y), num(args.COUNT, 20), {
            preset, rgb: parseColor(args.COLOR), rgb2: parseColor(args.COLOR2),
            dir: num(args.DIR), spread: clamp(num(args.SPREAD, 360), 0, 360), shape: String(args.SHAPE)
        });
    }
    shockwave(args) {
        const R = Math.max(5, num(args.R, 80)), sec = Math.max(0.1, num(args.SEC, 0.6));
        const preset = { shape: 'кольцо', speed: [0, 0], life: [sec, sec], size: [2, 2], grow: R / 2, add: true, lineW: 3, fadeK: 1, noRot: true };
        this.overlay.spawn('', num(args.X), num(args.Y), 1, { preset, rgb: parseColor(args.COLOR), fixed: true });
    }
    lightning(args) {
        this.overlay.addBolt(num(args.X1), num(args.Y1), num(args.X2), num(args.Y2), args.COLOR, args.W, args.SEC);
    }
    beam(args) {
        this.overlay.addBeam(num(args.X1), num(args.Y1), num(args.X2), num(args.Y2), args.COLOR, args.W, args.SEC);
    }

    /* ============ ЭМИТТЕРЫ ============ */
    startEmitter(args) {
        const sec = num(args.SEC, 0);
        this.overlay.addEmitter(args.ID, args.TYPE, num(args.X), num(args.Y), num(args.RATE, 20), parseColor(args.COLOR), {
            time: sec > 0 ? sec : Infinity
        });
    }
    startEmitterOnSprite(args, util) {
        this.overlay.addEmitter(args.ID, args.TYPE, util.target.x, util.target.y, num(args.RATE, 20), parseColor(args.COLOR), {
            follow: util.target
        });
    }
    moveEmitter(args) {
        const e = this.overlay.emitters.get(String(args.ID));
        if (e && !e.follow) { e.x = num(args.X); e.y = num(args.Y); }
    }
    setEmitterRate(args) {
        const e = this.overlay.emitters.get(String(args.ID));
        if (e) e.rate = Math.max(0, num(args.RATE));
    }
    stopEmitter(args) { this.overlay.emitters.delete(String(args.ID)); }
    stopAllEmitters() { this.overlay.emitters.clear(); }
    emitterExists(args) { return this.overlay.emitters.has(String(args.ID)); }
    weatherOn(args) {
        const type = String(args.TYPE);
        const w = WEATHER[type] || WEATHER['снег'];
        this.overlay.addEmitter('погода:' + type, type, 0, w.y, num(args.RATE, 30), parseColor(args.COLOR), {
            areaW: 600, areaH: w.h, weather: true
        });
    }
    weatherOff() {
        for (const [id, e] of this.overlay.emitters) if (e.weather) this.overlay.emitters.delete(id);
    }

    /* ============ НАСТРОЙКИ ЧАСТИЦ ============ */
    setWind(args) {
        this.overlay.wind = num(args.WIND);
        this.overlay.gravityAdd = -num(args.GRAV); // как в Scratch: плюс = вверх
    }
    setFloor(args) {
        this.overlay.floor = num(args.Y, -150);
        this.overlay.floorBounce = clamp(num(args.BOUNCE, 50) / 100, 0, 1);
    }
    removeFloor() { this.overlay.floor = null; }
    setAttractor(args) { this.overlay.attractor = { x: num(args.X), y: num(args.Y), strength: num(args.POWER, 1) }; }
    removeAttractor() { this.overlay.attractor = null; }
    setMultipliers(args) {
        this.overlay.sizeMul = Math.max(0.05, num(args.SIZE, 100) / 100);
        this.overlay.speedMul = Math.max(0, num(args.SPEED, 100) / 100);
        this.overlay.lifeMul = Math.max(0.05, num(args.LIFE, 100) / 100);
    }
    setTimeScale(args) { this.overlay.timeScale = clamp(num(args.PERCENT, 100) / 100, 0, 5); }
    setMaxParticles(args) { this.overlay.maxParticles = clamp(Math.floor(num(args.MAX, 1500)), 10, 10000); }
    setColorMode(args) { this.overlay.colorMode = String(args.MODE); }
    setBlend(args) { this.overlay.blend = String(args.MODE); }
    setShapeOverride(args) { this.overlay.shapeOverride = String(args.SHAPE); }
    resetParticleSettings() { this.overlay.resetSettings(); }
    particleCount() { return this.overlay.particles.length; }
    emitterCount() { return this.overlay.emitters.size; }

    /* ============ ЭКРАН ============ */
    screenShake(args) { this.overlay.triggerShake(args.POWER, args.SEC); }
    screenFlash(args) { this.overlay.triggerFlash(args.COLOR, args.ALPHA); }
    screenFade(args) { this.overlay.startFade(args.COLOR, args.ALPHA, args.SEC); }
    screenVignette(args) { this.overlay.setVignette(args.STRENGTH, args.COLOR); }
    clearParticles() { this.overlay.clearParticles(); }
    clearAllFX() { this.overlay.clearAll(); }
}

Scratch.extensions.register(new DashFXUltra());
})(Scratch);