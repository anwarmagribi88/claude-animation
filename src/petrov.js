import {
  THREE, PI, scene, camera, composer, bokeh, hemi, sun, mesh, sphere, box, cyl, basic, ease, inout, back, lerp, clamp01,
  canvasTex, texPlane, FONT, fitText, sky, hero, idle, hold, setMouth
} from './toon.js';

const TIMING = await (await fetch('petrov.timing.json')).json();
const SCENES = [];
const T_ = si => TIMING.scenes[si];
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const wordT = (si, word) => { const w = T_(si).words.find(o => norm(o.w) === word); return w ? w.s : 0; };
const cue = (si, name) => T_(si).cues[name] ?? 0;
const rnd = (seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280)(31);
function addScene(def) { const g = new THREE.Group(); g.visible = false; scene.add(g); def.root = g; def.i = SCENES.length; def.build(g); SCENES.push(def); }
const plane = (w, h, color, parent) => mesh(new THREE.PlaneGeometry(w, h), color, { o: 0, parent });
const skyPlane = (top, bot, parent, z = -26) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ map: sky(top, bot) })); m.position.set(0, 12, z); parent.add(m); return m; };
const floorP = (parent, color, z = 4) => { const f = plane(60, 40, color, parent); f.rotation.x = -PI / 2; f.position.z = z; return f; };
const shakeCam = (amp, t) => { camera.position.x += Math.sin(t * 61) * amp; camera.position.y += Math.cos(t * 53) * amp; };
const fear = (h, k = 1.35) => h.userData.eyes.forEach(e => e.scale.set(k, k, 1));
const OLIVE = 0x5a6a42, CONC = 0x6a7a6a;
const officer = (o = {}, parent) => hero({ body: OLIVE, hat: 'officer', hatColor: 0x4a5a38, tie: 0x23232b, ...o }, parent);

// ---------- props ----------
function drawScreen(x, w, h, st = {}) {
  x.fillStyle = '#021a0e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#0b4a2a'; x.lineWidth = 1; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
  const land = (pts, label, lx, ly) => { x.fillStyle = '#0f5a34'; x.strokeStyle = '#2fd878'; x.lineWidth = 4; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#9affc4'; x.font = `900 26px ${FONT}`; x.textAlign = 'center'; x.fillText(label, lx, ly); };
  land([[24, 220], [60, 150], [150, 126], [200, 170], [176, 250], [90, 276]], 'USA', 112, 205); land([[300, 96], [400, 66], [500, 104], [492, 206], [404, 236], [322, 196]], 'USSR', 402, 156);
  if (st.m > 0) for (let i = 0; i < 5; i++) {
    const p = clamp01(st.m * 1.25 - i * 0.05), sx = 150 + i * 10, sy = 160 + i * 12, ex = 350 + i * 14, ey = 140 + (i - 2) * 16; x.strokeStyle = '#ff4a3a'; x.lineWidth = 3; x.beginPath();
    for (let k = 0; k <= 24; k++) { const q = k / 24 * p, px = lerp(sx, ex, q), py = lerp(sy, ey, q) - Math.sin(q * PI) * 90; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    const px = lerp(sx, ex, p), py = lerp(sy, ey, p) - Math.sin(p * PI) * 90; x.fillStyle = '#ff2a1a'; x.beginPath(); x.arc(px, py, 8, 0, 2 * PI); x.fill(); x.fillStyle = 'rgba(255,80,60,.35)'; x.beginPath(); x.arc(px, py, 16, 0, 2 * PI); x.fill();
  }
  if (st.alert) { const f = 0.5 + 0.5 * Math.sin(st.t * 14); x.fillStyle = `rgba(255,0,0,${0.18 + 0.3 * f})`; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `900 36px ${FONT}`; x.textAlign = 'center'; x.fillText('! LAUNCH DETECTED !', w / 2, 44); }
  if (st.ok) { x.fillStyle = 'rgba(0,160,60,.35)'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8ffd8'; x.font = `900 40px ${FONT}`; x.textAlign = 'center'; x.fillText('FALSE ALARM', w / 2, 52); }
}
function screenBoard(w, h) { const g = new THREE.Group(); const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const ctx = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; mesh(box(w + 0.3, h + 0.3, 0.25), 0x2a2f2a, { parent: g, o: 0.03 }); texPlane(w, h, tex, g).position.z = 0.14; g.userData.draw = st => { drawScreen(ctx, 512, 400, st); tex.needsUpdate = true; }; return g; }
function bunker(g, { lightsN = 36 } = {}) {
  plane(60, 18, CONC, g).position.set(0, 6, -5); floorP(g, 0x4a4f4a);
  for (let i = -5; i <= 5; i++) { const p = mesh(box(0.25, 14, 0.3), 0x5a6a5a, { parent: g, o: 0.015 }); p.position.set(i * 2.4, 6, -4.8); }
  for (let i = 0; i < 4; i++) { const pipe = mesh(cyl(0.18, 40, 12), 0x8a8f8a, { parent: g, o: 0.02 }); pipe.rotation.z = PI / 2; pipe.position.set(0, 7.4 + i * 0.5, -4.4); }
  const lights = []; for (let i = 0; i < lightsN; i++) { const l = mesh(box(0.2, 0.2, 0.06), 0x2a8a3a, { parent: g, o: 0.01, mat: basic(0x2aff5a) }); l.position.set(-4.4 + (i % 12) * 0.4 + (i % 12 > 5 ? 6.2 : 0), 1.2 + Math.floor(i / 12) * 0.35, -4.6); lights.push(l); }
  const pnl = mesh(box(3.6, 1.3, 0.2), 0x3a443a, { parent: g, o: 0.03 }); pnl.position.set(-5.4, 1.5, -4.4); return lights;
}
function desk(g, z = -1.0) { const d = new THREE.Group(); g.add(d); mesh(box(3.4, 0.2, 1.2), 0x6a6f60, { parent: d, o: 0.02 }).position.set(0, 1.25, z); mesh(box(3.4, 1.2, 0.1), 0x555a4c, { parent: d, o: 0.02 }).position.set(0, 0.65, z + 0.55); return d; }
function redPhone() { const g = new THREE.Group(); mesh(box(0.6, 0.2, 0.46), 0xc0262e, { parent: g, o: 0.02 }); const hs = mesh(box(0.54, 0.1, 0.14), 0xa81e26, { parent: g, o: 0.015 }); hs.position.y = 0.17; for (const s of [-1, 1]) { const e = mesh(sphere(0.1), 0xa81e26, { parent: g, o: 0.012 }); e.position.set(s * 0.27, 0.15, 0); } g.userData.hs = hs; return g; }
function glassTea() { const g = new THREE.Group(); mesh(cyl(0.12, 0.3, 14), 0xe8a838, { parent: g, o: 0.012 }); const h = mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 18), 0xc8ccd0, { parent: g, o: 0.006 }); h.position.y = -0.02; const w = new THREE.Group(); g.position.y = -0.1; w.add(g); return w; }
function beacon(g) { const o = new THREE.Group(); g.add(o); mesh(cyl(0.3, 0.2, 14), 0x23232b, { parent: o, o: 0.02 }); const dome = mesh(sphere(0.32), 0xff2a1a, { parent: o, o: 0.02, mat: basic(0xff2a1a) }); dome.position.y = 0.25; dome.scale.y = 0.8; o.userData.dome = dome; const pl = new THREE.PointLight(0xff2a1a, 0, 18, 1.4); pl.position.y = 0.6; o.add(pl); o.userData.pl = pl; return o; }
const alarmFx = (b, t, on) => { const f = on ? 0.5 + 0.5 * Math.sin(t * 12) : 0; b.userData.pl.intensity = f * 70; b.userData.dome.material.color.setRGB(0.3 + 0.7 * f * on, 0.1 * (1 - f), 0.05); if (on) { hemi.color.setRGB(1, 0.45 + 0.4 * (1 - f), 0.45 + 0.4 * (1 - f)); hemi.intensity = 0.9; } };
function signBoard(lines, { w = 3.4, h = 1.4, bg = '#1d3f7a', fg = '#fff3d0', hl = '#ffd23f' } = {}) { const g = new THREE.Group(); const tex = canvasTex(1024, Math.round(1024 * h / w), (x, cw, ch) => { x.fillStyle = bg; x.fillRect(0, 0, cw, ch); x.strokeStyle = hl; x.lineWidth = 14; x.strokeRect(14, 14, cw - 28, ch - 28); lines.forEach(([txt, col], i) => { x.save(); x.translate(0, (i - (lines.length - 1) / 2) * ch * 0.4); fitText(x, txt, cw, ch, 130, col || fg); x.restore(); }); }); mesh(box(w, h, 0.14), 0x2b2b35, { parent: g, o: 0.02 }); texPlane(w * 0.97, h * 0.94, tex, g).position.z = 0.08; return g; }
function qMark(color = '#ffd23f') { return new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(128, 160, (x, w, h) => { x.font = `900 140px ${FONT}`; x.textAlign = 'center'; x.lineWidth = 16; x.strokeStyle = '#14101c'; x.lineJoin = 'round'; x.strokeText('?', w / 2, 125); x.fillStyle = color; x.fillText('?', w / 2, 125); }), transparent: true })); }
const sweat = (g, n = 6) => { const a = []; for (let i = 0; i < n; i++) { const m = mesh(sphere(0.07), 0x7ad0ff, { parent: g, o: 0, mat: basic(0x7ad0ff) }); m.scale.y = 1.5; a.push({ m, ph: i / n, s: i % 2 ? 1 : -1 }); } return a; };
const updSweat = (a, t, c, show = true) => a.forEach(o => { const k = (t * 1.1 + o.ph) % 1; o.m.visible = show; o.m.position.set(c.x + o.s * (0.55 + 0.05 * Math.sin(k * 6)), c.y + 0.3 - k * 1.0, c.z); });
function checkTex() { return new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(200, 200, (x, w, h) => { x.strokeStyle = '#14101c'; x.lineWidth = 56; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(30, 105); x.lineTo(80, 155); x.lineTo(170, 45); x.stroke(); x.strokeStyle = '#4dff7a'; x.lineWidth = 34; x.stroke(); }), transparent: true })); }
function rocket(s = 1) { const g = new THREE.Group(); mesh(cyl(0.12, 0.7, 12), 0xe8e8ee, { parent: g, o: 0.015 }); const n = mesh(new THREE.ConeGeometry(0.12, 0.3, 12), 0xc0262e, { parent: g, o: 0.015 }); n.position.y = 0.5; const f = mesh(new THREE.ConeGeometry(0.1, 0.4, 10), 0xffb030, { parent: g, o: 0, mat: basic(0xffb030) }); f.position.y = -0.55; f.rotation.x = PI; g.scale.setScalar(s); return g; }

// ============ 0: hook — the alarm ============
addScene({
  bg: 0x3a403a, fog: [0x3a403a, 16, 44],
  build(g) {
    this.lights = bunker(g); this.scr = screenBoard(3.6, 2.8); this.scr.position.set(0.2, 4.4, -4.3); g.add(this.scr); this.bc = beacon(g); this.bc.position.set(-2.8, 6.6, -3.6);
    desk(g); this.h = officer({}, g); this.h.position.set(0, 0, -1.7); this.ph = redPhone(); this.ph.position.set(0.9, 1.45, -1.0); g.add(this.ph); this.tea = glassTea(); this.tea.position.set(-0.9, 1.45, -1.0); g.add(this.tea);
  },
  update(t) {
    const h = this.h, u = h.userData, W = cue(0, 'siren'); idle(h, t); const on = t > W ? 1 : 0; this.scr.userData.draw({ t, alert: on, m: on ? clamp01((t - W) / 3) : 0 }); alarmFx(this.bc, t, on);
    this.lights.forEach((l, i) => l.material.color.setHex(on ? (Math.sin(t * 12 + i) > 0 ? 0xff2a1a : 0x5a1010) : (Math.sin(t * 2 + i * 1.7) > 0.3 ? 0x2aff5a : 0x145a22)));
    const p = ease((t - W + 0.2) / 0.3); fear(h, lerp(1, 1.5, p)); setMouth(h, p > 0.3 ? 'open' : 'flat'); u.head.rotation.y = lerp(0.1, -0.35, ease((t - 0.4) / 0.6)); u.arms[0].rotation.set(-0.8, 0, -0.5); u.arms[1].rotation.set(lerp(-0.8, -2.5, p), 0, 0.5 + p * 0.4);
    const k = ease(t / 6.8); camera.position.set(lerp(0.0, 0.1, k), lerp(2.6, 2.8, k), lerp(14.0, 9.6, k)); camera.lookAt(0.0, lerp(3.2, 2.9, k), 0); camera.rotateZ(0.012); if (on) shakeCam(0.02, t);
    return 12;
  }
});

// ============ 1: Sept 26, 1983 — on duty, then detection ============
addScene({
  bg: 0x3a403a, fog: [0x3a403a, 16, 44],
  build(g) {
    this.lights = bunker(g); this.scr = screenBoard(3.6, 2.8); this.scr.position.set(0.2, 4.4, -4.3); g.add(this.scr); this.bc = beacon(g); this.bc.position.set(-2.8, 6.6, -3.6);
    desk(g); this.h = officer({}, g); this.h.position.set(0, 0, -1.7); this.tea = glassTea(); this.ph = redPhone(); this.ph.position.set(1.1, 1.45, -1.0); g.add(this.ph); this.cup = new THREE.Group(); g.add(this.cup);
    this.cal = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(160, 200, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0262e'; x.fillRect(0, 0, w, 52); x.fillStyle = '#fff'; x.font = `900 32px ${FONT}`; x.textAlign = 'center'; x.fillText('SEP', w / 2, 38); x.fillStyle = '#14101c'; x.font = `900 100px ${FONT}`; x.fillText('26', w / 2, 150); }) })); this.cal.position.set(-3.6, 3.6, -4.6); g.add(this.cal);
    this.sw = sweat(g);
  },
  update(t) {
    const h = this.h, u = h.userData, D = cue(1, 'siren'), on = t > D ? 1 : 0; idle(h, t);
    this.scr.userData.draw({ t, alert: on, m: on ? clamp01((t - D - 0.4) / 4) : 0 }); alarmFx(this.bc, t, on);
    this.lights.forEach((l, i) => l.material.color.setHex(on ? (Math.sin(t * 12 + i) > 0 ? 0xff2a1a : 0x5a1010) : (Math.sin(t * 2 + i * 1.7) > 0.3 ? 0x2aff5a : 0x145a22)));
    const sip = Math.max(0, Math.sin(t * 1.3)); if (!on) { u.arms[1].rotation.set(-1.2 - sip * 1.0, 0, 0.4); hold(h, this.tea, 1, { x: 0.05, y: -0.55, z: 0.12 }); setMouth(h, 'flat'); u.eyes.forEach(e => e.scale.y *= 0.7); }
    else { const k = t - D; this.tea.parent !== this.cup && this.cup.add(this.tea); this.tea.position.set(-0.4 + k * 0.4, 1.9 - k * k * 6 > 0.3 ? 1.9 - k * k * 6 : 0.3, 0.3); this.tea.rotation.z = k * 3; u.arms[1].rotation.set(-2.4, 0, 0.5); fear(h, 1.5); setMouth(h, 'open'); }
    u.arms[0].rotation.set(-0.7, 0, -0.5); u.head.rotation.y = lerp(0.1, -0.3, on);
    const cp = back((t - 0.6) / 0.5); this.cal.scale.setScalar(Math.max(0.001, cp)); this.cal.visible = t < D;
    updSweat(this.sw, t, { x: 0, y: 3.0, z: -1.2 }, on > 0);
    const k = ease(t / 12); camera.position.set(lerp(0.4, 0.0, k), lerp(2.6, 2.8, k), lerp(14.5, 9.8, k)); camera.lookAt(0.0, lerp(3.2, 2.9, k), 0); camera.rotateZ(0.012); if (on) shakeCam(0.025, t);
    return 12;
  }
});

// ============ 2: "five missiles heading towards the Soviet Union" ============
addScene({
  bg: 0x1a241a, fog: [0x1a241a, 14, 40],
  build(g) {
    this.lights = bunker(g, { lightsN: 0 }); this.scr = screenBoard(3.5, 2.75); this.scr.position.set(0.0, 4.2, -2.4); g.add(this.scr); this.bc = beacon(g); this.bc.position.set(-2.6, 7.0, -3.6);
    this.h = officer({}, g); this.h.position.set(-1.0, 0, 0.6); this.sw = sweat(g);
  },
  update(t) {
    const D = cue(2, 'ding'), h = this.h, u = h.userData; this.scr.userData.draw({ t, alert: 1, m: clamp01((t - D) / 2.4) }); alarmFx(this.bc, t, 1); idle(h, t); fear(h, 1.4); setMouth(h, 'open'); u.arms[1].rotation.set(-2.0, 0, 0.9); u.arms[0].rotation.set(-0.5, 0, -0.4); u.head.rotation.y = 0.5; u.head.rotation.x = -0.1;
    updSweat(this.sw, t, { x: -1.0, y: 2.9, z: 0.7 });
    const k = ease(t / 4.4); camera.position.set(lerp(-0.2, 0.0, k), lerp(2.9, 3.4, k), lerp(14.0, 11.0, k)); camera.lookAt(-0.1, 3.0, 0); camera.rotateZ(-0.012); shakeCam(0.012, t);
    return 11;
  }
});

// ============ 3: protocol — report immediately ============
addScene({
  bg: 0x3a403a, fog: [0x3a403a, 16, 44],
  build(g) {
    this.lights = bunker(g); this.scr = screenBoard(3.2, 2.5); this.scr.position.set(0.2, 4.6, -4.3); g.add(this.scr); this.bc = beacon(g); this.bc.position.set(-2.8, 6.8, -3.6);
    desk(g); this.h = officer({}, g); this.h.position.set(0, 0, -1.7); this.ph = redPhone(); this.ph.scale.setScalar(1.5); this.ph.position.set(0, 1.55, -0.5); g.add(this.ph);
    const man = mesh(box(0.9, 0.08, 1.2), 0x2a4a8a, { parent: g, o: 0.02 }); man.position.set(-1.1, 1.38, -0.7); man.rotation.y = 0.2; this.sw = sweat(g, 8);
    this.manL = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 80, (x, w, h) => { x.fillStyle = '#fff'; x.font = `900 44px ${FONT}`; x.textAlign = 'center'; x.fillText('PROTOCOL', w / 2, 56); }), transparent: true })); this.manL.rotation.x = -PI / 2; this.manL.rotation.z = 0.2; this.manL.position.set(-1.1, 1.43, -0.7); g.add(this.manL);
  },
  update(t) {
    const h = this.h, u = h.userData, R = cue(3, 'thud'), tR = wordT(3, 'report'); idle(h, t); this.scr.userData.draw({ t, alert: 1, m: 0.5 + 0.5 * Math.sin(t * 0.7) * 0.0 + 0.9 }); alarmFx(this.bc, t, 1);
    this.lights.forEach((l, i) => l.material.color.setHex(Math.sin(t * 12 + i) > 0 ? 0xff2a1a : 0x5a1010));
    const hov = ease((t - tR + 0.3) / 0.6); u.arms[1].rotation.set(lerp(-0.3, -1.45, hov) + Math.sin(t * 22) * 0.04 * hov, 0, lerp(0.3, 0.05, hov)); u.arms[0].rotation.set(-0.3, 0, -0.4); u.head.rotation.x = 0.25; u.head.rotation.y = 0; fear(h, 1.4); setMouth(h, 'frown');
    this.ph.position.x = Math.sin(t * 40) * 0.008 * hov; updSweat(this.sw, t, { x: 0, y: 3.0, z: -1.2 });
    const k = ease(t / 8.1); camera.position.set(lerp(0.0, 0.1, k), lerp(2.6, 2.5, k), lerp(14.0, 9.6, k)); camera.lookAt(0.0, lerp(2.3, 1.9, k), -1); camera.rotateZ(0.012); if (t > R) shakeCam(0.06 * Math.exp(-(t - R) * 3), t); else shakeCam(0.012, t);
    return 11;
  }
});

// ============ 4: "something didn't feel right" ============
addScene({
  bg: 0x2e342e, fog: [0x2e342e, 12, 36],
  build(g) {
    this.lights = bunker(g, { lightsN: 0 }); desk(g); this.h = officer({}, g); this.h.position.set(0, 0, -0.2); this.bc = beacon(g); this.bc.position.set(-2.8, 6.8, -3.6);
    this.q = [0, 1, 2].map(() => { const q = qMark(); g.add(q); return q; });
    this.tc = new THREE.Group(); g.add(this.tc); const f = mesh(cyl(0.6, 0.1, 40), 0xf1e6c8, { parent: this.tc, o: 0.03 }); f.rotation.x = PI / 2; this.hand = mesh(box(0.05, 0.45, 0.03), 0x14101c, { parent: this.tc, o: 0 }); this.hand.position.z = 0.08; this.tc.position.set(2.0, 4.6, -3.9);
  },
  update(t) {
    const h = this.h, u = h.userData; idle(h, t * 0.7); alarmFx(this.bc, t, 1); u.eyes.forEach(e => { e.scale.y = 0.55; e.rotation.z = 0; }); u.eyes[0].rotation.z = -0.4; u.eyes[1].rotation.z = 0.1; setMouth(h, 'flat'); u.head.rotation.z = 0.2; u.head.rotation.y = -0.2;
    u.arms[1].rotation.set(-2.5, 0, 0.9); u.arms[0].rotation.set(-0.4, 0, -0.3);
    this.q.forEach((q, i) => { const k = back((t - 0.4 - i * 0.35) / 0.4); q.scale.setScalar(Math.max(0.001, k)); q.position.set([-1.4, -0.4, 1.0][i], [3.9, 4.5, 3.8][i] + 0.1 * Math.sin(t * 3 + i), 0.6); q.rotation.z = Math.sin(t * 2 + i) * 0.15; });
    this.hand.rotation.z = -t * 6; this.hand.position.set(Math.sin(t * 6) * 0.2, Math.cos(t * 6) * 0.2, 0.08);
    const k = ease(t / 2.4); camera.position.set(0, lerp(2.4, 2.5, k), lerp(11.0, 8.2, k)); camera.lookAt(0, 2.5, 0); camera.rotateZ(-0.018);
    return 9;
  }
});

// ============ 5: "Why would America launch just five?" ============
addScene({
  bg: 0x2e342e, fog: [0x2e342e, 14, 40],
  build(g) {
    this.lights = bunker(g, { lightsN: 0 }); this.h = officer({}, g); this.h.position.set(-1.0, 0, 0.6); this.trail = [0, 1, 2].map(i => { const m = mesh(sphere(0.12 + i * 0.1), 0xffffff, { parent: g, o: 0.02 }); m.position.set(-0.5 + i * 0.35, 3.6 + i * 0.5, 0.5); return m; });
    this.cloud = new THREE.Group(); g.add(this.cloud); this.cloud.position.set(0.7, 5.8, 0.2); for (const [x, y, r] of [[0, 0, 1.4], [-1.3, -0.1, 1.0], [1.3, -0.1, 1.05], [-0.7, 0.8, 0.9], [0.8, 0.8, 0.9], [0, -0.7, 1.0]]) mesh(sphere(r), 0xf4f4fb, { parent: this.cloud, o: 0.03 }).position.set(x, y, 0);
    this.us = hero({ body: 0x2a4a8a, hat: 'officer', hatColor: 0x2a3a5a, tie: 0xc0262e }, this.cloud); this.us.scale.setScalar(0.45); this.us.position.set(-0.9, -1.0, 0.8);
    this.btn = mesh(cyl(0.22, 0.12, 20), 0xff2a1a, { parent: this.cloud, o: 0.015 }); this.btn.position.set(0.3, -0.7, 1.1); this.btn.rotation.x = -0.3; this.rk = [0, 1, 2, 3, 4].map(i => { const r = rocket(0.7); this.cloud.add(r); return r; });
    this.q = qMark(); this.q.scale.setScalar(1.3); this.cloud.add(this.q); this.q.position.set(0, 1.6, 1.1);
  },
  update(t) {
    const h = this.h, u = h.userData, D = cue(5, 'ding'); idle(h, t); setMouth(h, 'flat'); u.eyes.forEach(e => e.scale.y *= 0.6); u.arms[1].rotation.set(-2.5, 0, 0.9); u.arms[0].rotation.set(-0.4, 0, -0.3); u.head.rotation.x = -0.2; u.head.rotation.y = 0.3;
    const p = back((t - 0.15) / 0.5); this.cloud.scale.setScalar(Math.max(0.001, p)); this.trail.forEach((m, i) => m.scale.setScalar(Math.max(0.001, back((t - 0.05 - i * 0.08) / 0.3))));
    idle(this.us, t * 1.4); const us = this.us.userData; us.arms[1].rotation.set(-1.3, 0, 0.3); us.arms[0].rotation.set(0, 0, -0.3); setMouth(this.us, 'grin');
    this.rk.forEach((r, i) => { const k = Math.max(0, t - D - i * 0.12); r.visible = k > 0; r.position.set(-0.4 + i * 0.4, -0.2 + k * 1.2, 0.9); r.rotation.z = -0.1 + i * 0.05; }); this.q.scale.setScalar(Math.max(0.001, back((t - D - 0.5) / 0.4)) * 1.3);
    const k = ease(t / 3.9); camera.position.set(lerp(0.0, 0.3, k), lerp(3.2, 3.4, k), lerp(16.0, 13.0, k)); camera.lookAt(0.0, 3.6, 0); camera.rotateZ(0.01);
    return 13;
  }
});

// ============ 6: he trusts his instincts, reports a false alarm ============
addScene({
  bg: 0x3a403a, fog: [0x3a403a, 16, 44],
  build(g) {
    this.lights = bunker(g); this.scr = screenBoard(3.2, 2.5); this.scr.position.set(0.2, 4.6, -4.3); g.add(this.scr); this.bc = beacon(g); this.bc.position.set(-2.8, 6.8, -3.6);
    desk(g); this.h = officer({}, g); this.h.position.set(0, 0, -1.7); this.ph = redPhone(); this.ph.position.set(0.9, 1.45, -1.0); g.add(this.ph);
    this.pc = new THREE.Group(); g.add(this.pc); mesh(box(1.1, 0.8, 0.9), 0x8a8f80, { parent: this.pc, o: 0.03 }).position.y = 0.4; const sc = mesh(box(0.8, 0.5, 0.04), 0x0a2a14, { parent: this.pc, o: 0.01 }); sc.position.set(0, 0.45, 0.47); this.pc.position.set(-0.9, 1.35, -0.9);
    this.ck = checkTex(); this.ck.position.set(0, 4.2, 0.5); g.add(this.ck);
  },
  update(t) {
    const h = this.h, u = h.userData, F = cue(6, 'ding'), tP = wordT(6, 'petrov'); idle(h, t); const ok = t > F;
    this.scr.userData.draw({ t, alert: ok ? 0 : 1, ok, m: ok ? 0 : 0.9 }); alarmFx(this.bc, t, ok ? 0 : 1); this.lights.forEach((l, i) => l.material.color.setHex(ok ? 0x2aff5a : (Math.sin(t * 12 + i) > 0 ? 0xff2a1a : 0x5a1010)));
    const push = ease((t - 0.8) / 0.6); this.pc.position.x = lerp(-0.9, -2.6, push); this.pc.rotation.z = push * 0.4;
    const tap = ease((t - 0.2) / 0.4); const ph = ease((t - tP + 0.1) / 0.5);
    u.arms[0].rotation.set(lerp(-0.3, -2.4, tap * (1 - push)) + (t < 0.8 ? 0 : 0), 0, -0.4); u.arms[1].rotation.set(lerp(-0.3, -2.7, ph), 0, lerp(0.3, 0.7, ph)); if (ph > 0.01) hold(h, this.ph, 1, { x: 0.0, y: -0.5, z: 0.1 }); else { if (this.ph.parent !== this.root) this.root.add(this.ph); this.ph.position.set(0.9, 1.45, -1.0); this.ph.rotation.set(0, 0, 0); }
    u.head.rotation.x = 0; setMouth(h, ok ? 'smile' : 'flat'); u.eyes.forEach(e => e.scale.y *= ok ? 1 : 0.7);
    const cp = back((t - F + 0.05) / 0.5); this.ck.scale.setScalar(Math.max(0.001, cp));
    const k = ease(t / 5.3); camera.position.set(lerp(0.2, 0.0, k), lerp(2.7, 2.9, k), lerp(14.0, 10.8, k)); camera.lookAt(0.0, 2.6, -0.5); camera.rotateZ(0.01);
    return 11;
  }
});

// ============ 7: "And he was right." ============
addScene({
  bg: 0xa8c8a0, fog: [0xa8c8a0, 16, 44], flashIn: 0.12,
  build(g) {
    this.lights = bunker(g); this.scr = screenBoard(3.2, 2.5); this.scr.position.set(0.2, 4.6, -4.3); g.add(this.scr); desk(g); this.h = officer({}, g); this.h.position.set(0, 0, -1.2);
    this.ck = checkTex(); this.ck.scale.setScalar(1.6); this.ck.position.set(0.0, 4.9, 0.5); g.add(this.ck);
  },
  update(t) {
    const h = this.h, u = h.userData, C = cue(7, 'chime'); idle(h, t); this.scr.userData.draw({ t, ok: true }); this.lights.forEach((l, i) => l.material.color.setHex(Math.sin(t * 3 + i) > 0 ? 0x2aff5a : 0x145a22));
    setMouth(h, 'smile'); u.arms[1].rotation.set(-2.8 + Math.sin(t * 9) * 0.15, 0, 0.5); u.arms[0].rotation.set(-0.3, 0, -0.3); u.head.rotation.x = -0.1; hemi.intensity = 1.2;
    this.ck.scale.setScalar(Math.max(0.001, back((t - C + 0.2) / 0.4)) * 1.5);
    const k = ease(t / 1.6); camera.position.set(0.0, 2.8, lerp(13.0, 11.0, k)); camera.lookAt(0, 2.8, 0); camera.rotateZ(0.012);
    return 11;
  }
});

// ============ 8: sunlight on clouds fooled the satellite ============
addScene({
  bg: 0x050914, fog: [0x050914, 40, 120],
  build(g) {
    this.st = []; for (let i = 0; i < 80; i++) { const s = new THREE.Mesh(box(0.06, 0.06, 0.02), basic(0xffffff)); s.position.set((rnd() - 0.5) * 24, rnd() * 20 - 2, -14); g.add(s); this.st.push(s); }
    this.earth = mesh(sphere(9), 0x2a6ab8, { parent: g, o: 0 }); this.earth.position.set(0, -7.5, -6);
    for (let i = 0; i < 7; i++) { const c = mesh(sphere(0.8 + rnd() * 0.5), 0xffffff, { parent: g, o: 0.02 }); c.scale.set(1.8, 0.6, 1); c.position.set(-4 + i * 1.4 + rnd(), 1.6 + Math.sin(i) * 0.15, -3.6 + rnd()); this.clouds = this.clouds || []; this.clouds.push(c); }
    this.sun = new THREE.Group(); g.add(this.sun); mesh(cyl(1.4, 0.1, 40), 0xffd23f, { parent: this.sun, o: 0.03, mat: basic(0xffd23f) }).rotation.x = PI / 2; for (let i = 0; i < 12; i++) { const r = mesh(box(0.16, 0.8, 0.04), 0xffb020, { parent: this.sun, o: 0, mat: basic(0xffb020) }); const a = i / 12 * 2 * PI; r.position.set(Math.sin(a) * 2.1, Math.cos(a) * 2.1, 0); r.rotation.z = -a; } this.sun.position.set(3.2, 7.4, -8);
    this.sat = new THREE.Group(); g.add(this.sat); mesh(box(0.9, 0.6, 0.6), 0xc8ccd6, { parent: this.sat, o: 0.03 }).position.y = 0; for (const s of [-1, 1]) { const p = mesh(box(1.4, 0.7, 0.05), 0x2a4a8a, { parent: this.sat, o: 0.02 }); p.position.set(s * 1.3, 0, 0); } this.lamp = mesh(sphere(0.14), 0xff2a1a, { parent: this.sat, o: 0.01, mat: basic(0xff2a1a) }); this.lamp.position.set(0, 0.45, 0.2); this.sat.position.set(-2.2, 5.6, -2.6); this.sat.rotation.set(0.2, 0.4, 0.2);
    this.beam = new THREE.Mesh(box(0.1, 1, 0.05), basic(0xfff3a0)); g.add(this.beam); this.beam2 = new THREE.Mesh(box(0.1, 1, 0.05), basic(0xfff3a0)); g.add(this.beam2); this.warn = qMark('#ff4a3a'); this.warn.scale.setScalar(1.5); g.add(this.warn);
  },
  update(t) {
    const D = cue(8, 'ding'); hemi.intensity = 0.9; this.sun.rotation.z = t * 0.3; this.sat.position.y = 5.6 + 0.12 * Math.sin(t * 1.4); this.sat.rotation.y = 0.4 + 0.15 * Math.sin(t * 0.8);
    const gl = new THREE.Vector3(-0.4, 1.9, -3.4), sp = this.sun.position, sa = this.sat.position;
    const seg = (m, a, b, vis) => { m.visible = vis; m.position.copy(a).add(b).multiplyScalar(0.5); const d = new THREE.Vector3().subVectors(b, a); m.scale.set(1, d.length(), 1); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    seg(this.beam, sp, gl, t > D - 0.4); seg(this.beam2, gl, sa, t > D - 0.2);
    this.lamp.material.color.setRGB(t > D ? 1 : 0.2, 0.05, 0.05); this.lamp.scale.setScalar(t > D ? 1 + 0.5 * Math.abs(Math.sin(t * 12)) : 1);
    const wq = wordT(8, 'incoming'); this.warn.scale.setScalar(Math.max(0.001, back((t - wq) / 0.4)) * 1.5); this.warn.position.set(-2.2, 7.4, -2.2);
    this.clouds.forEach((c, i) => { c.material.color.setRGB(1, 1, 1); c.scale.x = 1.8 + 0.1 * Math.sin(t + i); });
    const k = ease(t / 4.6); camera.position.set(lerp(0.2, 0.6, k), lerp(4.4, 4.8, k), lerp(15.5, 12.4, k)); camera.lookAt(0.2, 4.3, 0); camera.rotateZ(0.01);
    return 13;
  }
});

// ============ 9: what if — the doomsday clock ============
addScene({
  bg: 0x1a0a0a, fog: [0x1a0a0a, 14, 44], flashIn: 0.15,
  build(g) {
    plane(60, 20, 0x2a1210, g).position.set(0, 6, -6); floorP(g, 0x1a0e0e); this.clock = new THREE.Group(); g.add(this.clock); this.clock.position.set(0, 5.0, -1.5); this.clock.scale.setScalar(0.72);
    const face = mesh(cyl(2.4, 0.3, 48), 0xf1e6c8, { parent: this.clock, o: 0.04 }); face.rotation.x = PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, tk = mesh(box(0.1, i % 3 ? 0.25 : 0.45, 0.05), 0x14101c, { parent: this.clock, o: 0 }); tk.position.set(Math.sin(a) * 2.0, Math.cos(a) * 2.0, 0.2); tk.rotation.z = -a; }
    this.mh = mesh(box(0.14, 1.9, 0.06), 0xc0262e, { parent: this.clock, o: 0 }); this.hh = mesh(box(0.2, 1.2, 0.06), 0x14101c, { parent: this.clock, o: 0 }); this.mh.geometry.translate(0, 0.95, 0); this.hh.geometry.translate(0, 0.6, 0); this.mh.position.z = this.hh.position.z = 0.22;
    this.glow = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0, depthWrite: false })); this.glow.position.set(0, 5.0, -1.9); this.glow.scale.setScalar(0.8); g.add(this.glow);
    this.globe = mesh(sphere(1.5), 0x2a6ab8, { parent: g, o: 0.04 }); this.globe.position.set(0, 1.5, 0.3); for (const [x, y, z, r] of [[0.7, 0.5, 1.2, 0.5], [-0.8, -0.2, 1.2, 0.6], [0.2, -0.9, 1.1, 0.4]]) mesh(sphere(r), 0x4a9a52, { parent: this.globe, o: 0.02 }).position.set(x, y, z);
    this.h = officer({}, g); this.h.position.set(-1.5, 0, 1.0); this.h.scale.setScalar(0.75); this.ph = redPhone(); this.ph.position.set(-1.5, 0.2, 2.0); g.add(this.ph);
  },
  update(t) {
    const B = cue(9, 'boom'), h = this.h, u = h.userData; idle(h, t); fear(h, 1.4); setMouth(h, 'frown'); u.arms[1].rotation.set(-1.3, 0, 0.4); u.arms[0].rotation.set(-0.3, 0, -0.3);
    const prog = clamp01(t / B); const ang = lerp(-0.18, 0, ease(prog)); this.mh.rotation.z = -(PI * 2 * (1 - 0) - 0.18 * 0) * 0 + ang * PI * 0 + (-0.2 + 0.2 * ease(prog)) * 0; this.mh.rotation.z = lerp(0.35, 0, ease(prog)); this.hh.rotation.z = 0.08;
    this.globe.rotation.y = t * 0.5; const after = Math.max(0, t - B); const red = ease(after / 0.6); this.globe.material.color.setRGB(lerp(0.16, 0.85, red), lerp(0.42, 0.12, red), lerp(0.72, 0.08, red)); this.glow.material.opacity = red * (0.35 + 0.15 * Math.sin(t * 14));
    hemi.color.setRGB(1, lerp(0.95, 0.4, red), lerp(0.84, 0.4, red)); hemi.intensity = lerp(0.8, 1.0, red); this.clock.rotation.z = Math.sin(t * 40) * 0.01 * (t > B ? 1 : 0);
    const k = ease(t / 4.96); camera.position.set(0, lerp(2.8, 3.4, k), lerp(16.5, 13.8, k)); camera.lookAt(0, 3.2, 0); camera.rotateZ(0.012); if (t > B) shakeCam(0.1 * Math.exp(-(t - B) * 3), t);
    return 12;
  }
});

// ============ 10: millions of lives saved ============
addScene({
  bg: 0xffd9a0, fog: [0xffd9a0, 20, 60], flashIn: 0.2,
  build(g) {
    skyPlane('#ff9a5a', '#fff0c0', g); const sd = mesh(cyl(3.4, 0.1, 48), 0xfff6d0, { parent: g, o: 0, mat: basic(0xfff6d0) }); sd.rotation.x = PI / 2; sd.position.set(0, 4.5, -22); floorP(g, 0x6aa85a);
    this.globe = mesh(sphere(1.6), 0x2a6ab8, { parent: g, o: 0.04 }); this.globe.position.set(0, 4.6, -1.0); for (const [x, y, z, r] of [[0.7, 0.5, 1.2, 0.5], [-0.8, -0.2, 1.2, 0.6], [0.2, -0.9, 1.1, 0.4]]) mesh(sphere(r), 0x4a9a52, { parent: this.globe, o: 0.02 }).position.set(x, y, z);
    const cols = [0x2a5a8a, 0x8a4a2a, 0x2a7a4a, 0x7a2a5a, 0xc0262e, 0x4a4a6a, 0x8a7a2a]; this.c = cols.map((c, i) => { const h = hero({ body: c, hat: i % 3 === 0 ? 'fedora' : null, hatColor: 0x3a3a42 }, g); h.position.set(-2.6 + i * 0.88, 0, 1.0 - (i % 2) * 0.5); h.scale.setScalar(0.8); return h; });
    this.sp = []; for (let i = 0; i < 30; i++) { const s = new THREE.Mesh(box(0.1, 0.1, 0.02), basic([0xffd23f, 0xffffff, 0xff8fa8][i % 3])); g.add(s); this.sp.push({ s, ph: rnd() * 6, r: 1.6 + rnd() * 1.4 }); }
  },
  update(t) {
    const C = cue(10, 'chime'); this.globe.rotation.y = t * 0.6; this.globe.position.y = 4.6 + 0.1 * Math.sin(t * 2);
    this.c.forEach((h, i) => { const u = h.userData; idle(h, t + i); setMouth(h, 'grin'); u.arms[0].rotation.set(-2.7 + Math.sin(t * 8 + i) * 0.25, 0, -0.5); u.arms[1].rotation.set(-2.7 + Math.sin(t * 8 + i + 2) * 0.25, 0, 0.5); h.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.12; });
    this.sp.forEach(o => { o.s.visible = t > C - 0.1; const a = t * 1.2 + o.ph; o.s.position.set(Math.cos(a) * o.r, 4.6 + Math.sin(a * 1.3) * o.r * 0.7, 0.4); o.s.rotation.z = a * 4; o.s.scale.setScalar(0.7 + 0.5 * Math.sin(a * 5)); });
    const k = ease(t / 3.4); camera.position.set(0, lerp(2.8, 3.4, k), lerp(14.5, 12.0, k)); camera.lookAt(0, 3.4, 0); camera.rotateZ(0.01);
    return 12;
  }
});

// ============ 11: unknown for years ============
addScene({
  bg: 0x2a2e38, fog: [0x2a2e38, 12, 40],
  build(g) {
    plane(40, 16, 0x4a4f5c, g).position.set(0, 5, -4); floorP(g, 0x3a3328); const win = mesh(box(2.0, 2.4, 0.15), 0x1a2030, { parent: g, o: 0.03 }); win.position.set(-2.2, 4.0, -3.8); this.rain = []; for (let i = 0; i < 22; i++) { const r = new THREE.Mesh(box(0.03, 0.4, 0.02), basic(0x9ab0d8)); g.add(r); this.rain.push({ r, x: -3.0 + rnd() * 1.6, s: 2 + rnd() * 2, ph: rnd() * 3 }); }
    mesh(box(2.6, 0.18, 1.4), 0x7a5a3a, { parent: g, o: 0.02 }).position.set(0.2, 1.2, -0.2); for (const x of [-0.9, 1.3]) mesh(box(0.14, 1.2, 0.14), 0x5a3a20, { parent: g, o: 0.015 }).position.set(x, 0.6, -0.2);
    this.h = officer({ hat: null, hatColor: 0, body: 0x6a6a72 }, g); this.h.position.set(0.2, 0, -1.2); this.tea = glassTea(); this.fo = new THREE.Group(); g.add(this.fo); mesh(box(0.9, 0.08, 1.2), 0xc9a860, { parent: this.fo, o: 0.02 }); const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.28), new THREE.MeshBasicMaterial({ map: canvasTex(256, 80, (x, w, h) => { x.strokeStyle = '#c0262e'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#c0262e'; x.font = `900 40px ${FONT}`; x.textAlign = 'center'; x.fillText('CLASSIFIED', w / 2, 56); }), transparent: true })); cl.rotation.x = -PI / 2; cl.rotation.z = -0.2; cl.position.y = 0.05; this.fo.add(cl); this.fo.position.set(0.9, 1.32, 0.0);
    this.pg = []; for (let i = 0; i < 7; i++) { const yr = 1983 + i * 1; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshBasicMaterial({ map: canvasTex(160, 200, (x, w, h) => { x.fillStyle = '#f4f0e0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a6a70'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#14101c'; x.font = `900 52px ${FONT}`; x.textAlign = 'center'; x.fillText(String(yr), w / 2, 118); }), transparent: true })); g.add(p); this.pg.push(p); }
  },
  update(t) {
    const h = this.h, u = h.userData; idle(h, t * 0.6, { bob: 0.4, sway: 0.2 }); setMouth(h, 'flat'); u.eyes.forEach(e => e.scale.y *= 0.65); u.head.rotation.x = 0.25; u.arms[1].rotation.set(-1.2, 0, 0.5); hold(h, this.tea, 1, { x: 0.05, y: -0.55, z: 0.12 }); u.arms[0].rotation.set(-0.5, 0, -0.4);
    this.rain.forEach(o => { o.r.position.set(o.x, 5.2 - ((t * o.s + o.ph) % 2.4), -3.6); });
    this.pg.forEach((p, i) => { const k = (t * 1.6 - i * 0.45) / 1.6; p.visible = k > 0 && k < 1; p.position.set(-0.5 + i * 0.45 + k * 0.6, 2.2 + k * 3.2, 0.4); p.rotation.set(0.2, k * 3, k * 2); });
    const k = ease(t / 3.7); camera.position.set(0.0, lerp(2.6, 3.0, k), lerp(14.0, 11.5, k)); camera.lookAt(0.0, 2.6, 0); camera.rotateZ(-0.012);
    return 12;
  }
});

// ============ 12: the person who saves the world... one man choosing not to ============
addScene({
  bg: 0x1c1228, fog: [0x1c1228, 14, 44],
  build(g) {
    plane(50, 18, 0x2a1a3a, g).position.set(0, 6, -5); floorP(g, 0x3a2a4a);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); cone.position.set(0.6, 5, -0.4); g.add(cone);
    mesh(cyl(0.7, 1.3, 24), 0x8a8f9a, { parent: g, o: 0.03 }).position.set(0.9, 0.65, -0.2); this.btn = mesh(cyl(0.45, 0.2, 28), 0xff2a1a, { parent: g, o: 0.02 }); this.btn.position.set(0.9, 1.4, -0.2);
    this.h = officer({}, g); this.h.position.set(-0.6, 0, 0.5);
    this.sol = hero({ body: 0x4a5058, hat: 'hard', hatColor: 0x7a7f88 }, g); this.sol.position.set(-1.95, 0, 0.9); this.sol.scale.setScalar(0.85); this.bz = new THREE.Group(); mesh(cyl(0.12, 1.4, 12), 0x4a5058, { parent: this.bz, o: 0.015 }); this.fl = mesh(sphere(0.3), 0xffb030, { parent: this.bz, o: 0, mat: basic(0xffb030) }); this.bz.userData.f = this.fl; this.fl.position.y = 0.8;
    this.sign = signBoard([['STANISLAV PETROV', '#ffd23f'], ['THE MAN WHO SAID NO', '#fff3d0']], { w: 3.7, h: 1.5, bg: '#1d1230', hl: '#ffd23f' }); this.sign.position.set(0.3, 6.2, 0.5); g.add(this.sign);
  },
  update(t) {
    const h = this.h, u = h.userData, B = cue(12, 'ding'), tF = wordT(12, 'firing'), s = this.sol, su = s.userData; idle(h, t); idle(s, t);
    const solo = t < B - 0.3; s.visible = solo; this.bz.visible = solo; if (solo) { su.arms[1].rotation.set(-1.5, 0, 0.1); su.arms[0].rotation.set(-1.5, 0, -0.1); hold(s, this.bz, 1, { x: -0.1, y: -0.2, z: 0.2 }); this.bz.rotation.x = -PI / 2 - 0.1; setMouth(s, 'open'); angryEyes(s); const f = t > tF ? 1 : 0; this.fl.visible = f > 0; this.fl.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 20))); }
    const p = ease((t - B + 0.4) / 0.6); setMouth(h, p > 0.5 ? 'smile' : 'flat'); u.arms[1].rotation.set(lerp(-0.4, -1.55, p), 0, lerp(0.3, 0.5, p)); u.arms[0].rotation.set(-1.0 * 0 - 0.3, 0, -0.4); u.head.rotation.y = 0.3 * (1 - p); h.position.x = lerp(-0.6, -0.5, p);
    const sg = back((t - B + 0.1) / 0.5); this.sign.scale.setScalar(Math.max(0.001, sg)); this.sign.rotation.z = (1 - clamp01(sg)) * 0.4 + Math.sin(t * 1.6) * 0.012; this.btn.position.y = 1.4 + 0.02 * Math.sin(t * 3);
    hemi.color.setHex(0xd0b8ff); hemi.intensity = 0.8;
    const k = ease(t / 7.8); camera.position.set(lerp(-0.2, 0.2, k), lerp(2.8, 3.4, k), lerp(16.0, 13.2, k)); camera.lookAt(0.0, lerp(2.6, 3.2, k), 0); camera.rotateZ(-0.01);
    return 12;
  }
});
function angryEyes(h) { h.userData.eyes.forEach((e, i) => { e.scale.y = 0.6; e.rotation.z = (i ? 1 : -1) * 0.3; }); }
const g_ = null;

// ================= overlays =================
const $ = id => document.getElementById(id);
const capEl = $('cap'), stampEl = $('stamp'), flashEl = $('flash'), badgeEl = $('badge'), fadeEl = $('fade');
const EMPH = /^(warning|nuclear|missiles|petrov|stanislav|five|retaliation|protocol|false|alarm|right|sunlight|clouds|war|millions|unknown|instincts|choosing)/i;
function caption(t, si) {
  const T = T_(si), words = T.words; let cur = null;
  for (const w of words) if (t >= w.s) cur = w;
  if (!cur || (si === SCENES.length - 1 ? false : t > T.dur - 0.12)) { capEl.style.opacity = 0; return; }
  capEl.textContent = cur.w; capEl.style.opacity = 1;
  const big = EMPH.test(norm(cur.w)); capEl.style.color = big ? '#ffd23f' : '#fff';
  capEl.style.transform = `scale(${(0.6 + 0.4 * back((t - cur.s) / 0.16)) * (big ? 1.12 : 1)})`;
  capEl.style.fontSize = (cur.w.length > 12 ? 84 : 112) + 'px';
}
const BADGES = {
  2: [['5 MISSILES', () => cue(2, 'ding'), '#ff5a4a']],
  3: [['REPORT IT!', () => wordT(3, 'report'), '#ffd23f'], ['RETALIATION', () => cue(3, 'thud'), '#ff3a3a']],
  5: [['ONLY FIVE?', () => cue(5, 'ding'), '#ffd23f']],
  6: [['FALSE ALARM', () => cue(6, 'ding'), '#6dff8a']],
  8: [['SUNLIGHT ON CLOUDS', () => cue(8, 'ding'), '#ffd23f']],
  9: [['NUCLEAR WAR', () => cue(9, 'boom'), '#ff3a3a']],
  10: [['MILLIONS SAVED', () => cue(10, 'chime'), '#6dff8a']],
  11: [['CLASSIFIED', () => wordT(11, 'years'), '#ff5a4a']],
};
window.renderFrame = (t) => {
  let si = TIMING.scenes.findIndex(s => t >= s.start && t < s.start + s.dur); if (si < 0) si = SCENES.length - 1;
  const S = SCENES[si], T = T_(si), lt = t - T.start;
  SCENES.forEach((s, i) => s.root.visible = i === si);
  scene.background = new THREE.Color(S.bg); scene.fog = new THREE.Fog(...S.fog);
  hemi.intensity = 1.1; hemi.color.setHex(0xfff1d6); hemi.groundColor.setHex(0x6a4a7a); sun.intensity = 2.2; sun.color.setHex(0xffffff);
  camera.fov = 32; scene.fog.color.copy(scene.background);
  const focus = S.update(lt);
  camera.fov = 32 * (1 + 0.1 * (1 - ease(lt / 0.35))); camera.updateProjectionMatrix();
  bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = 0.0011; bokeh.uniforms.maxblur.value = 0.009;
  const toEnd = T.dur - lt;
  let fl = Math.max(0, 1 - lt / (S.flashIn ?? 0.18)) * (si === 0 ? 0 : 0.85);
  if (si === 9) { const B = cue(9, 'boom'); fl = Math.max(fl, lt < B ? 0 : Math.max(0, 1 - (lt - B) / 0.5) * 0.7); }
  if (toEnd < 0.08 && si !== SCENES.length - 1) fl = Math.max(fl, (1 - toEnd / 0.08) * 0.85);
  flashEl.style.opacity = Math.min(1, fl);
  const st = T.stamp; stampEl.textContent = st; stampEl.style.fontSize = Math.min(140, 900 / (Math.max(st.length, 4) * 0.8)) + 'px';
  stampEl.style.opacity = st && toEnd > 0.2 ? 1 : 0;
  stampEl.style.transform = `translateX(${(1 - ease((lt - 0.1) / 0.4)) * -700}px) rotate(-4deg) scale(${0.9 + 0.1 * back((lt - 0.1) / 0.4)})`;
  const bl = (BADGES[si] || []).filter(b => lt >= b[1]()).pop();
  if (bl) { badgeEl.style.opacity = toEnd > 0.2 ? 1 : 0; badgeEl.textContent = bl[0]; badgeEl.style.color = bl[2]; badgeEl.style.fontSize = (bl[0].length > 16 ? 70 : bl[0].length > 12 ? 84 : 120) + 'px'; badgeEl.style.transform = `scale(${0.5 + 0.5 * back((lt - bl[1]()) / 0.25)}) rotate(3deg)`; } else badgeEl.style.opacity = 0;
  fadeEl.style.opacity = si === SCENES.length - 1 ? clamp01(1 - (toEnd - 0.1) / 0.9) : 0;
  caption(lt, si);
  composer.render();
};
window.TOTAL = TIMING.total;
window.ready = true;
