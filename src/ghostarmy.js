import {
  THREE, PI, scene, camera, composer, bokeh, hemi, sun, mesh, sphere, box, cyl, basic, ease, inout, back, lerp, clamp01,
  canvasTex, texPlane, FONT, fitText, sky, hero, idle, hold, setMouth
} from './toon.js';

const TIMING = await (await fetch('ghostarmy.timing.json')).json();
const SCENES = [];
const T_ = si => TIMING.scenes[si];
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const wordT = (si, word) => { const w = T_(si).words.find(o => norm(o.w) === word); return w ? w.s : 0; };
const cue = (si, name) => T_(si).cues[name] ?? 0;
const rnd = (seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280)(41);
function addScene(def) { const g = new THREE.Group(); g.visible = false; scene.add(g); def.root = g; def.i = SCENES.length; def.build(g); SCENES.push(def); }
const plane = (w, h, color, parent) => mesh(new THREE.PlaneGeometry(w, h), color, { o: 0, parent });
const skyPlane = (top, bot, parent, z = -26) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ map: sky(top, bot) })); m.position.set(0, 12, z); parent.add(m); return m; };
const floorP = (parent, color, z = 4) => { const f = plane(80, 50, color, parent); f.rotation.x = -PI / 2; f.position.z = z; return f; };
const shakeCam = (amp, t) => { camera.position.x += Math.sin(t * 61) * amp; camera.position.y += Math.cos(t * 53) * amp; };
const fear = (h, k = 1.35) => h.userData.eyes.forEach(e => e.scale.set(k, k, 1));
const closeEyes = h => h.userData.eyes.forEach(e => e.scale.set(1, 0.06, 1));
const OLIVE = 0x5a6a42, GREYU = 0x6a6f78;
const US = (o = {}, p) => hero({ body: OLIVE, hat: 'hard', hatColor: 0x6a7a4a, ...o }, p);
const GER = (p) => hero({ body: GREYU, hat: 'officer', hatColor: 0x4a4f58, mustache: true, tie: 0x23232b }, p);

// ---------- props ----------
function tank(color = 0x7a8a4a) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const hull = mesh(sphere(1), color, { parent: body, o: 0.04 }); hull.scale.set(1.7, 0.55, 0.9); hull.position.y = 0.75;
  for (const z of [-1, 1]) { const tr = mesh(cyl(0.45, 2.6, 18), 0x3a3f3a, { parent: body, o: 0.035 }); tr.rotation.z = PI / 2; tr.position.set(0, 0.45, z * 0.95); tr.scale.set(1, 1, 0.55); }
  const tu = mesh(sphere(1), color, { parent: body, o: 0.035 }); tu.scale.set(0.8, 0.45, 0.65); tu.position.set(-0.1, 1.3, 0);
  const bar = mesh(cyl(0.11, 1.5, 12), 0x5a6a38, { parent: body, o: 0.02 }); bar.rotation.z = PI / 2; bar.position.set(1.0, 1.35, 0);
  const star = mesh(cyl(0.2, 0.04, 5), 0xf4f0e0, { parent: body, o: 0 }); star.rotation.x = PI / 2; star.position.set(-0.2, 0.85, 0.82);
  const valve = mesh(cyl(0.1, 0.12, 10), 0xc8ccd0, { parent: body, o: 0.01 }); valve.position.set(-1.45, 0.9, 0); valve.rotation.z = PI / 2;
  g.userData.body = body; g.userData.puff = (p, t = 0) => { const e = Math.max(0.04, p); body.scale.set(1 + 0.05 * (1 - p), e * (1 + 0.04 * Math.sin(t * 9) * (p < 1 ? 1 : 0)), 1 + 0.05 * (1 - p)); }; return g;
}
function speaker() {
  const g = new THREE.Group(); mesh(box(1.5, 2.1, 1.1), 0x2a2d33, { parent: g, o: 0.035 }).position.y = 1.05;
  const wf = mesh(cyl(0.5, 0.12, 24), 0x14161a, { parent: g, o: 0.02 }); wf.rotation.x = PI / 2; wf.position.set(0, 0.8, 0.58); const wr = mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 28), 0xc8ccd0, { parent: g, o: 0.01 }); wr.position.set(0, 0.8, 0.62);
  const tw = mesh(cyl(0.22, 0.1, 18), 0x14161a, { parent: g, o: 0.02 }); tw.rotation.x = PI / 2; tw.position.set(0, 1.6, 0.58); g.userData.cones = [wf, tw]; g.userData.ring = wr; return g;
}
function waves(parent, n, color = 0xffffff) { const a = []; for (let i = 0; i < n; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })); parent.add(r); a.push(r); } return a; }
function updWaves(a, t, on, o, dir = [0, 0, 1], rate = 1.4, maxS = 5) { a.forEach((r, i) => { const k = ((t * rate + i / a.length) % 1); r.visible = on; r.position.set(o.x + dir[0] * k * maxS, o.y + dir[1] * k * maxS, o.z + dir[2] * k * maxS); r.scale.setScalar(0.3 + k * 1.8); r.material.opacity = on ? (1 - k) * 0.75 : 0; r.rotation.set(dir[2] ? 0 : dir[1] ? PI / 2 : 0, dir[0] ? PI / 2 : 0, 0); }); }
function radioTruck() {
  const g = new THREE.Group(); mesh(box(2.4, 1.3, 1.2), 0x6a7a4a, { parent: g, o: 0.035 }).position.y = 1.0; mesh(box(0.9, 0.9, 1.15), 0x5a6a3a, { parent: g, o: 0.03 }).position.set(1.5, 0.8, 0);
  for (const x of [-0.8, 0.8, 1.5]) for (const z of [-0.62, 0.62]) { const w = mesh(cyl(0.3, 0.2, 16), 0x23232b, { parent: g, o: 0.02 }); w.rotation.x = PI / 2; w.position.set(x, 0.3, z); }
  mesh(cyl(0.03, 2.2, 6), 0x23232b, { parent: g, o: 0.006 }).position.set(-0.8, 2.7, 0); const dish = mesh(new THREE.SphereGeometry(0.5, 20, 12, 0, 2 * PI, 0, PI / 2), 0xc8ccd0, { parent: g, o: 0.02 }); dish.rotation.x = -PI / 2.4; dish.position.set(0.1, 2.0, 0); g.userData.tip = new THREE.Vector3(-0.8, 3.8, 0); return g;
}
function cannon() {
  const g = new THREE.Group(); const br = mesh(cyl(0.2, 2.0, 16), 0x6a4a2a, { parent: g, o: 0.03 }); br.rotation.z = PI / 2 - 0.25; br.position.set(0.4, 1.0, 0); for (const z of [-0.5, 0.5]) { const w = mesh(cyl(0.55, 0.12, 20), 0x7a5a30, { parent: g, o: 0.03 }); w.rotation.x = PI / 2; w.position.set(-0.1, 0.55, z); }
  const mz = mesh(cyl(0.22, 0.1, 16), 0x14101c, { parent: g, o: 0.01 }); mz.rotation.z = PI / 2 - 0.25; mz.position.set(1.33, 1.3, 0); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(200, 80, (x, w, h) => { x.fillStyle = '#f4f0e0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c0262e'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#c0262e'; x.font = `900 52px ${FONT}`; x.textAlign = 'center'; x.fillText('FAKE', w / 2, 58); }) })); tag.position.set(0, 1.7, 0.2); g.add(tag); return g;
}
function ghost(s = 1) {
  const g = new THREE.Group(); const m = new THREE.MeshToonMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 18), m); b.position.y = 0.3; g.add(b); const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.78, 0.9, 20, 1, true), new THREE.MeshToonMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide })); sk.position.y = -0.15; g.add(sk);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), basic(0x14101c)); e.scale.set(0.8, 1.3, 0.5); e.position.set(sx * 0.2, 0.42, 0.55); g.add(e); } const mo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), basic(0x14101c)); mo.scale.set(1, 1.2, 0.4); mo.position.set(0, 0.12, 0.58); g.add(mo); g.scale.setScalar(s); return g;
}
function patchSign(w = 3.2) { const g = new THREE.Group(); const tex = canvasTex(512, 512, (x, cw, ch) => { x.fillStyle = '#14233f'; x.beginPath(); x.arc(256, 256, 244, 0, 2 * PI); x.fill(); x.strokeStyle = '#ffd23f'; x.lineWidth = 16; x.beginPath(); x.arc(256, 256, 230, 0, 2 * PI); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(256, 210, 82, Math.PI, 0); x.lineTo(338, 330); for (let i = 0; i < 4; i++) x.quadraticCurveTo(318 - i * 40, 360, 298 - i * 41 + 0, 330); x.lineTo(174, 330); x.closePath(); x.fill(); x.fillStyle = '#14101c'; x.beginPath(); x.ellipse(228, 210, 12, 18, 0, 0, 2 * PI); x.ellipse(284, 210, 12, 18, 0, 0, 2 * PI); x.fill(); x.fillStyle = '#ffd23f'; x.font = `900 62px ${FONT}`; x.textAlign = 'center'; x.fillText('23RD', 256, 100); x.font = `900 40px ${FONT}`; x.fillText('SPECIAL TROOPS', 256, 430); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); g.add(m); return g; }
function signBoard(lines, { w = 3.4, h = 1.4, bg = '#1d3f7a', fg = '#fff3d0', hl = '#ffd23f' } = {}) { const g = new THREE.Group(); const tex = canvasTex(1024, Math.round(1024 * h / w), (x, cw, ch) => { x.fillStyle = bg; x.fillRect(0, 0, cw, ch); x.strokeStyle = hl; x.lineWidth = 14; x.strokeRect(14, 14, cw - 28, ch - 28); lines.forEach(([txt, col], i) => { x.save(); x.translate(0, (i - (lines.length - 1) / 2) * ch * 0.4); fitText(x, txt, cw, ch, 130, col || fg); x.restore(); }); }); mesh(box(w, h, 0.14), 0x2b2b35, { parent: g, o: 0.02 }); texPlane(w * 0.97, h * 0.94, tex, g).position.z = 0.08; return g; }
function binoc() { const g = new THREE.Group(); for (const s of [-1, 1]) { const c = mesh(cyl(0.1, 0.4, 12), 0x23232b, { parent: g, o: 0.01 }); c.rotation.x = PI / 2; c.position.set(s * 0.1, 0, 0); } mesh(box(0.18, 0.06, 0.1), 0x23232b, { parent: g, o: 0 }); const w = new THREE.Group(); w.add(g); return w; }
function xMark() { const g = new THREE.Group(); for (const r of [PI / 4, -PI / 4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.05), basic(0xff2a2a)); b.rotation.z = r; g.add(b); const o = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 0.04), basic(0x14101c)); o.rotation.z = r; o.position.z = -0.02; g.add(o); } return g; }
function dust(parent, n = 10) { const a = []; for (let i = 0; i < n; i++) { const m = mesh(sphere(0.4), 0xd8c898, { parent, o: 0, mat: new THREE.MeshBasicMaterial({ color: 0xd8c898, transparent: true, opacity: 0.6 }) }); a.push({ m, ph: rnd() * 6, x: (rnd() - 0.5) * 4 }); } return a; }
function qMark(color = '#ffd23f') { return new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(128, 160, (x, w, h) => { x.font = `900 140px ${FONT}`; x.textAlign = 'center'; x.lineWidth = 16; x.strokeStyle = '#14101c'; x.lineJoin = 'round'; x.strokeText('?', w / 2, 125); x.fillStyle = color; x.fillText('?', w / 2, 125); }), transparent: true })); }
function label(text, color = '#ffd23f') { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.55), new THREE.MeshBasicMaterial({ map: canvasTex(340, 110, (x, w, h) => { x.font = `900 62px ${FONT}`; x.textAlign = 'center'; x.lineWidth = 14; x.strokeStyle = '#14101c'; x.lineJoin = 'round'; x.strokeText(text, w / 2, 78); x.fillStyle = color; x.fillText(text, w / 2, 78); }), transparent: true })); return m; }
const hose = (m, a, b, vis = true) => { m.visible = vis; m.position.copy(a).add(b).multiplyScalar(0.5); const d = new THREE.Vector3().subVectors(b, a); m.scale.set(1, Math.max(0.01, d.length()), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
const hoseMesh = () => new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshToonMaterial({ color: 0x23232b }));

// ============ 0: hook — an army that's inflated ============
addScene({
  bg: 0x8ec8f5, fog: [0xcfe8ff, 20, 60],
  build(g) {
    skyPlane('#4fb0ff', '#eaf6ff', g); floorP(g, 0x6a9a50); for (const [x, s] of [[-9, 8], [6, 9], [18, 7]]) { const h = mesh(sphere(1), 0x5a8a5a, { parent: g, o: 0 }); h.scale.set(s, s * 0.3, 3); h.position.set(x, -0.5, -16); }
    this.tk = tank(); this.tk.position.set(0.9, 0, -0.4); g.add(this.tk); this.tk.scale.setScalar(0.7); this.h = US({}, g); this.h.position.set(-1.45, 0, 0.5);
    this.pump = new THREE.Group(); g.add(this.pump); mesh(box(0.5, 0.18, 0.3), 0xc0262e, { parent: this.pump, o: 0.015 }); this.plunger = mesh(cyl(0.05, 0.9, 8), 0xc8ccd0, { parent: this.pump, o: 0.01 }); this.plunger.position.y = 0.55; this.pump.position.set(-0.8, 0.1, 0.9); this.hs = hoseMesh(); g.add(this.hs);
    this.rd = radioTruck(); this.rd.position.set(-2.4, 0, -3.5); this.rd.scale.setScalar(0.6); g.add(this.rd); this.rw = waves(g, 4, 0x7affff); this.sp = speaker(); this.sp.position.set(2.8, 0, -2.5); this.sp.scale.setScalar(0.7); this.sp.rotation.y = -0.5; g.add(this.sp); this.sw = waves(g, 4, 0xffffff);
  },
  update(t) {
    const h = this.h, u = h.userData, tR = wordT(0, 'radio'), tS = cue(0, 'ding'), p = ease((t - 1.2) / 4.8); idle(h, t); setMouth(h, 'grin');
    const pu = Math.sin(t * 7) * 0.5; u.arms[1].rotation.set(-1.3 + pu * 0.4, 0, 0.2); u.arms[0].rotation.set(-1.3 - pu * 0.4, 0, -0.2); this.plunger.position.y = 0.45 + 0.25 * (0.5 + 0.5 * pu); h.position.y = Math.abs(pu) * 0.05; u.head.rotation.x = 0.2; u.head.rotation.y = 0.35;
    this.tk.userData.puff(p, t); this.tk.position.y = 0; hose(this.hs, new THREE.Vector3(-0.7, 0.5, 0.9), new THREE.Vector3(-0.1, 0.7 * Math.max(0.2, p), -0.4), true);
    this.rd.visible = t > tR - 0.3; this.rd.scale.setScalar(0.6 * Math.max(0.001, back((t - tR + 0.2) / 0.4))); updWaves(this.rw, t, t > tR, { x: -2.4 - 0.5, y: 2.5, z: -3.5 }, [0, 1, 0], 1.0, 2.5);
    this.sp.visible = t > tS - 0.6; this.sp.scale.setScalar(0.7 * Math.max(0.001, back((t - tS + 0.6) / 0.4))); const bm = t > tS ? 1 + 0.06 * Math.sin(t * 24) : 1; this.sp.userData.cones.forEach(c => c.scale.set(bm, bm, 1)); updWaves(this.sw, t, t > tS, { x: 2.4, y: 1.0, z: -2.0 }, [-0.6, 0, 0.8], 1.6, 3.6);
    const k = ease(t / 8.2); camera.position.set(lerp(-0.2, 0.1, k), lerp(2.6, 3.0, k), lerp(17.0, 13.5, k)); camera.lookAt(0.0, 1.7, 0); camera.rotateZ(0.012);
    return 13;
  }
});

// ============ 1: the Ghost Army is born ============
addScene({
  bg: 0x1a2640, fog: [0x1a2640, 14, 44],
  build(g) {
    plane(60, 18, 0x23304a, g).position.set(0, 6, -5); floorP(g, 0x2a2f3a); for (let i = 0; i < 6; i++) { const p = mesh(cyl(0.12, 0.15, 8), i % 2 ? 0xc0262e : 0xffd23f, { parent: g, o: 0.01 }); p.position.set(-4.4 + i * 1.7, 4.4 + (i % 3) * 0.4, -4.8); }
    this.fol = new THREE.Group(); g.add(this.fol); mesh(box(1.8, 0.14, 2.3), 0xc9a860, { parent: this.fol, o: 0.03 }); const st = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(300, 100, (x, w, h) => { x.strokeStyle = '#c0262e'; x.lineWidth = 9; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#c0262e'; x.font = `900 52px ${FONT}`; x.textAlign = 'center'; x.fillText('TOP SECRET', w / 2, 70); }), transparent: true })); st.rotation.x = -PI / 2; st.position.y = 0.09; this.fol.add(st); this.fol.position.set(0, 1.0, -0.4); this.fol.rotation.x = 0.0;
    mesh(box(2.6, 1.0, 1.5), 0x4a3a2a, { parent: g, o: 0.03 }).position.set(0, 0.5, -0.4);
    this.gh = ghost(1.4); g.add(this.gh); this.sign = signBoard([['THE GHOST ARMY', '#ffd23f']], { w: 3.7, h: 1.2, bg: '#10182c', hl: '#ffd23f' }); this.sign.position.set(0, 6.4, 0.4); g.add(this.sign);
    this.h = US({ hat: 'officer', hatColor: 0x4a5a38, tie: 0x23232b }, g); this.h.position.set(-1.9, 0, 0.6); this.sp = []; for (let i = 0; i < 18; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), basic(i % 2 ? 0xffe680 : 0xffffff)); g.add(s); this.sp.push({ s, ph: rnd() * 6, r: 0.8 + rnd() }); }
  },
  update(t) {
    const h = this.h, u = h.userData, D = cue(1, 'ding'); idle(h, t); setMouth(h, 'smile'); u.arms[1].rotation.set(-2.5, 0, 0.5); u.arms[0].rotation.set(-0.3, 0, -0.3); u.head.rotation.y = 0.4;
    const rise = ease((t - D + 0.6) / 0.9); this.gh.position.set(0.3, lerp(1.0, 3.7, rise) + 0.1 * Math.sin(t * 2.4), 0.2); this.gh.rotation.z = Math.sin(t * 2) * 0.08; this.gh.scale.setScalar(1.4 * Math.max(0.001, rise));
    const p = back((t - D + 0.2) / 0.5); this.sign.scale.setScalar(Math.max(0.001, p)); this.sign.rotation.z = (1 - clamp01(p)) * 0.4 + Math.sin(t * 1.6) * 0.012;
    this.sp.forEach(o => { o.s.visible = rise > 0.3; const a = t * 1.5 + o.ph; o.s.position.set(0.3 + Math.cos(a) * (0.9 + o.r), 3.7 + Math.sin(a * 1.3) * 0.9, 0.3 + Math.sin(a) * 0.4); o.s.rotation.z = a * 4; });
    hemi.intensity = 0.8; hemi.color.setHex(0xaab8ff);
    const k = ease(t / 5.7); camera.position.set(lerp(0.0, 0.2, k), lerp(2.8, 3.2, k), lerp(15.5, 12.5, k)); camera.lookAt(0.2, 3.0, 0); camera.rotateZ(-0.01);
    return 13;
  }
});

// ============ 2: unit name, the mission to trick the Nazis ============
addScene({
  bg: 0x8ec8f5, fog: [0xcfe8ff, 20, 60],
  build(g) {
    this.ga = new THREE.Group(); g.add(this.ga); plane(60, 18, 0x3a4a62, this.ga).position.set(0, 6, -5); floorP(this.ga, 0x3a3f4a); this.pt = patchSign(3.4); this.pt.position.set(0.1, 4.2, -0.5); this.ga.add(this.pt);
    this.h = US({ hat: 'officer', hatColor: 0x4a5a38, tie: 0x23232b }, this.ga); this.h.position.set(-1.8, 0, 0.7); this.h2 = US({}, this.ga); this.h2.position.set(1.8, 0, 0.7);
    this.gb = new THREE.Group(); g.add(this.gb); skyPlane('#4fb0ff', '#eaf6ff', this.gb); floorP(this.gb, 0x6a9a50); for (const [x, s] of [[-9, 8], [6, 9]]) { const hh = mesh(sphere(1), 0x5a8a5a, { parent: this.gb, o: 0, }); hh.scale.set(s, s * 0.3, 3); hh.position.set(x, -0.5, -17); }
    this.fld = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const tk = tank(); tk.scale.setScalar(0.55 - r * 0.02); tk.position.set(-6.2 + c * 1.8 + (r % 2) * 0.9, 0, -5 - r * 2.4); tk.rotation.y = -0.2; this.gb.add(tk); this.fld.push({ tk, i: r * 8 + c }); }
    this.ger = GER(this.gb); this.ger.position.set(-0.9, 0, 1.4); this.bn = binoc(); this.q = qMark(); this.gb.add(this.q);
  },
  update(t) {
    const tX = wordT(2, 'trick') - 0.2, B = tX > t; this.ga.visible = B; this.gb.visible = !B; const h = this.h, u = h.userData;
    if (B) { idle(h, t); setMouth(h, 'smile'); u.arms[1].rotation.set(-2.6, 0, 0.9); u.arms[0].rotation.set(-0.3, 0, -0.3); u.head.rotation.y = 0.3; idle(this.h2, t + 1); this.h2.userData.arms[1].rotation.set(-2.6, 0, 0.9); this.h2.userData.arms[0].rotation.set(-0.3, 0, -0.3); setMouth(this.h2, 'smile'); const pp = back((t - 0.2) / 0.5); this.pt.scale.setScalar(Math.max(0.001, pp)); this.pt.rotation.z = Math.sin(t * 1.4) * 0.03; }
    else {
      const g_ = this.ger, gu = g_.userData; idle(g_, t); const tT = wordT(2, 'thousands'); hold(g_, this.bn, 1, { x: 0.0, y: -0.3, z: 0.15 }); gu.arms[1].rotation.set(-2.4, 0, 0.3); gu.arms[0].rotation.set(-2.4, 0, -0.3); gu.head.rotation.y = -0.45; gu.head.rotation.x = -0.1; setMouth(g_, 'open');
      this.fld.forEach(({ tk, i }) => { const k = back((t - tT - i * 0.07 + 0.1) / 0.35); tk.visible = t > tT - 0.1 + i * 0.07 - 0.1; tk.userData.puff(clamp01(k), t); });
      const qq = back((t - tT - 1.0) / 0.4); this.q.scale.setScalar(Math.max(0.001, qq)); this.q.position.set(0.6, 3.5, 1.4);
    }
    const k = ease(t / 11.4); camera.position.set(B ? 0.2 : lerp(-0.6, 0.2, ease((t - tX) / 6)), B ? 3.0 : 2.8, B ? lerp(15.5, 12.5, k) : 14.6); camera.lookAt(B ? 0.1 : lerp(-0.2, 0.4, ease((t - tX) / 6)), B ? 3.0 : 1.8, 0); camera.rotateZ(0.01);
    return 13;
  }
});

// ============ 3: the toolkit — tanks, artillery, radio, speakers ============
addScene({
  bg: 0x8ec8f5, fog: [0xcfe8ff, 24, 70],
  build(g) {
    skyPlane('#4fb0ff', '#eaf6ff', g); floorP(g, 0x6a9a50); this.tk = tank(); this.tk.position.set(-4.4, 0, -0.4); g.add(this.tk); this.h = US({}, g); this.h.position.set(-6.2, 0, 0.6); this.pump = new THREE.Group(); mesh(box(0.5, 0.18, 0.3), 0xc0262e, { parent: this.pump, o: 0.015 }).position.y = 0.09; this.plunger = mesh(cyl(0.05, 0.9, 8), 0xc8ccd0, { parent: this.pump, o: 0.01 }); this.plunger.position.y = 0.55; this.pump.position.set(-5.4, 0, 0.9); g.add(this.pump); this.hs = hoseMesh(); g.add(this.hs);
    this.ca = cannon(); this.ca.position.set(-1.5, 0, 0.0); this.ca.scale.setScalar(1.3); g.add(this.ca); this.rd = radioTruck(); this.rd.position.set(1.8, 0, -0.8); this.rd.scale.setScalar(1.1); g.add(this.rd); this.rw = waves(g, 4, 0x7affff);
    this.sp = speaker(); this.sp.position.set(5.3, 0, -0.3); this.sp.scale.setScalar(1.25); this.sp.rotation.y = -0.4; g.add(this.sp); this.sw = waves(g, 5, 0xffffff); this.op = US({ hat: null }, g); this.op.position.set(0.6, 0, 1.6);
    this.mk = []; for (let i = 0; i < 6; i++) { const m = US({}, g); m.scale.setScalar(0.5); m.position.set(7.6 + (i % 3) * 0.7, 0, -1.5 - Math.floor(i / 3) * 0.9); this.mk.push(m); }
  },
  update(t) {
    const P = cue(3, 'pump'), A = cue(3, 'ding'), R = cue(3, 'beep'), S = cue(3, 'blast'), h = this.h, u = h.userData; idle(h, t);
    const pu = Math.sin(t * 7) * 0.5, pump = t > P - 0.3 && t < P + 2.2; u.arms[1].rotation.set(-1.3 + pu * 0.4 * (pump ? 1 : 0), 0, 0.2); u.arms[0].rotation.set(-1.3 - pu * 0.4 * (pump ? 1 : 0), 0, -0.2); setMouth(h, 'grin'); u.head.rotation.y = 0.35;
    const p = ease((t - P + 0.1) / 2.2); this.tk.visible = t > P - 0.6; this.tk.userData.puff(p, t); this.plunger.position.y = 0.45 + 0.25 * (0.5 + 0.5 * pu * (pump ? 1 : 0)); hose(this.hs, new THREE.Vector3(-5.3, 0.5, 0.9), new THREE.Vector3(-5.8 + 1.3 * 0 - 0, 0.9 * Math.max(0.2, p), -0.4), t > P - 0.6 && t < P + 3);
    this.ca.visible = t > A - 0.5; this.ca.scale.setScalar(1.3 * Math.max(0.001, back((t - A + 0.3) / 0.4))); this.rd.visible = t > R - 1.0; this.rd.scale.setScalar(1.1 * Math.max(0.001, back((t - R + 0.9) / 0.4))); updWaves(this.rw, t, t > R - 0.5, { x: 1.8 - 0.9, y: 3.9, z: -0.8 }, [0, 1, 0], 1.0, 2.5);
    this.sp.visible = t > S - 1.0; this.sp.scale.setScalar(1.25 * Math.max(0.001, back((t - S + 0.9) / 0.4))); const bm = t > S ? 1 + 0.07 * Math.sin(t * 26) : 1; this.sp.userData.cones.forEach(c => c.scale.set(bm, bm, 1)); updWaves(this.sw, t, t > S, { x: 4.6, y: 1.4, z: -0.2 }, [-0.7, 0, 0.7], 1.6, 4.0);
    const o = this.op, ou = o.userData; idle(o, t + 1); o.visible = t > R - 0.4; ou.arms[0].rotation.set(-1.5, 0, -0.3); ou.arms[1].rotation.set(-0.3, 0, 0.3); setMouth(o, 'smile');
    this.mk.forEach((m, i) => { m.visible = t > S; walkInPlace(m, t, i); });
    const k = ease(t / 10.4); camera.position.set(lerp(-3.6, 4.0, k), lerp(3.0, 3.4, k), lerp(14.0, 15.5, k)); camera.lookAt(lerp(-3.0, 3.6, k), 1.6, 0); camera.rotateZ(0.01); if (t > S) shakeCam(0.025, t);
    return 14;
  }
});
function walkInPlace(h, t, i) { const u = h.userData, s = Math.sin(t * 9 + i); u.legs[0].rotation.x = s * 0.5; u.legs[1].rotation.x = -s * 0.5; u.arms[0].rotation.x = -s * 0.4; u.arms[1].rotation.x = s * 0.4; setMouth(h, 'grin'); idle(h, t + i, { bob: 0 }); u.legs[0].rotation.x = s * 0.5; u.legs[1].rotation.x = -s * 0.5; u.arms[0].rotation.x = -s * 0.4; u.arms[1].rotation.x = s * 0.4; }

// ============ 4: from a distance it all looks real ============
addScene({
  bg: 0xf3b575, fog: [0xf3b575, 24, 70],
  build(g) {
    skyPlane('#ff9a5a', '#ffe8a8', g); floorP(g, 0x8aa05a); for (const [x, s] of [[-9, 8], [8, 9]]) { const hh = mesh(sphere(1), 0x7a8a5a, { parent: g, o: 0 }); hh.scale.set(s, s * 0.3, 3); hh.position.set(x, -0.5, -18); }
    this.fld = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const tk = tank(); tk.scale.setScalar(0.5 - r * 0.02); tk.position.set(-7.6 + c * 1.9 + (r % 2) * 0.9, 0, -4 - r * 2.2); tk.rotation.y = -0.15; g.add(tk); this.fld.push(tk); }
    this.dst = dust(g, 14); this.ger = GER(g); this.ger.position.set(-1.7, 0, 1.6); this.bn = binoc(); this.sp = speaker(); this.sp.position.set(2.4, 0, -2.4); this.sp.rotation.y = -0.6; g.add(this.sp); this.sw = waves(g, 5, 0xffffff);
  },
  update(t) {
    const S = cue(4, 'blast'), g_ = this.ger, gu = g_.userData; idle(g_, t); hold(g_, this.bn, 1, { x: 0.0, y: -0.3, z: 0.15 }); gu.arms[1].rotation.set(-2.4, 0, 0.3); gu.arms[0].rotation.set(-2.4, 0, -0.3); gu.head.rotation.y = -0.4; gu.head.rotation.x = -0.1; fear(g_, 1.3); setMouth(g_, 'open');
    this.fld.forEach((tk, i) => { tk.userData.puff(1, t + i); tk.position.y = 0.02 * Math.sin(t * 6 + i); });
    this.dst.forEach((d, i) => { const k = (t * 0.5 + d.ph) % 1; d.m.position.set(-5 + d.x + k * 3, 0.4 + k * 1.2, -5 - (i % 5) * 2); d.m.scale.setScalar(0.6 + k); d.m.material.opacity = 0.55 * (1 - k); });
    const bm = t > S ? 1 + 0.06 * Math.sin(t * 24) : 1; this.sp.userData.cones.forEach(c => c.scale.set(bm, bm, 1)); updWaves(this.sw, t, t > S - 0.3, { x: 2.0, y: 1.2, z: -2.0 }, [-0.7, 0, 0.7], 1.6, 3.6);
    const k = ease(t / 6.2); camera.position.set(lerp(-0.2, 0.6, k), lerp(2.8, 3.0, k), lerp(14.0, 12.0, k)); camera.lookAt(0.6, 1.8, -1); camera.rotateZ(0.012); if (t > S) shakeCam(0.02, t);
    return 13;
  }
});

// ============ 5: German intelligence is confused ============
addScene({
  bg: 0x2e3a2e, fog: [0x2e3a2e, 16, 44],
  build(g) {
    plane(60, 18, 0x3a4a3a, g).position.set(0, 6, -5); floorP(g, 0x2e2a28);
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 420; this.mtex = new THREE.CanvasTexture(this.cv); this.mtex.colorSpace = THREE.SRGBColorSpace; mesh(box(3.9, 3.3, 0.2), 0x5a3a20, { parent: g, o: 0.03 }).position.set(0.3, 4.1, -3.3); texPlane(3.6, 3.0, this.mtex, g).position.set(0.3, 4.1, -3.18);
    this.ger = GER(g); this.ger.position.set(-0.9, 0, 0.8); this.q = [0, 1, 2].map(() => { const q = qMark(); g.add(q); return q; }); this.al = US({}, g); this.al.position.set(2.3, 0, 0.9); this.al.scale.setScalar(0.75);
  },
  update(t) {
    const C = cue(5, 'ding'), tD = wordT(5, 'divert'); const x = this.cv.getContext('2d'); x.fillStyle = '#e8d8a8'; x.fillRect(0, 0, 512, 420); x.strokeStyle = '#c9b888'; x.lineWidth = 2; for (let i = 0; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 420); x.stroke(); } for (let j = 0; j < 420; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(512, j); x.stroke(); }
    x.fillStyle = '#b8d8a0'; x.beginPath(); x.moveTo(40, 120); x.lineTo(470, 60); x.lineTo(490, 330); x.lineTo(60, 380); x.closePath(); x.fill(); x.strokeStyle = '#6a8a50'; x.lineWidth = 5; x.stroke();
    const arrow = (x0, y0, x1, y1, col, dash) => { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 12; x.setLineDash(dash ? [20, 14] : []); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.setLineDash([]); const a = Math.atan2(y1 - y0, x1 - x0); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - 34 * Math.cos(a - 0.45), y1 - 34 * Math.sin(a - 0.45)); x.lineTo(x1 - 34 * Math.cos(a + 0.45), y1 - 34 * Math.sin(a + 0.45)); x.fill(); };
    x.fillStyle = '#fff'; x.strokeStyle = '#14101c'; x.lineWidth = 5; x.beginPath(); x.arc(120, 170, 38, Math.PI, 0); x.lineTo(158, 220); x.lineTo(82, 220); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#14101c'; x.beginPath(); x.arc(105, 168, 5, 0, 7); x.arc(135, 168, 5, 0, 7); x.fill(); x.font = `900 24px ${FONT}`; x.textAlign = 'center'; x.fillText('DECOY', 120, 250);
    x.fillStyle = '#ffd23f'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 30, a = i / 10 * 2 * Math.PI - Math.PI / 2; x.lineTo(400 + Math.cos(a) * r, 290 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#14101c'; x.fillText('REAL', 400, 340);
    arrow(250, 400, 385, 320, '#2f8fe0', false);
    const dv = clamp01((t - tD) / 1.6); for (let i = 0; i < 4; i++) { const sx = 300 + i * 40, sy = 40; const ex = lerp(400 - i * 12, 150 + i * 10, ease(dv)), ey = lerp(268, 180 + i * 8, ease(dv)); arrow(sx, sy, ex, ey, '#4a4f58', false); }
    this.mtex.needsUpdate = true;
    const g_ = this.ger, u = g_.userData; idle(g_, t); u.head.rotation.y = Math.sin(t * 5) * 0.4 * (t > tD ? 1.5 : 0.5); u.head.rotation.z = Math.sin(t * 3) * 0.2; u.arms[1].rotation.set(-2.5, 0, 0.9); u.arms[0].rotation.set(-2.5, 0, -0.9); fear(g_, 1.4); setMouth(g_, 'open');
    this.q.forEach((q, i) => { const k = back((t - C + 0.2 - i * 0.3) / 0.4); q.scale.setScalar(Math.max(0.001, k)); q.position.set(-0.9 + (i - 1) * 0.9, 3.9 + 0.1 * Math.sin(t * 4 + i) + (i % 2) * 0.4, 0.8); q.rotation.z = Math.sin(t * 2 + i) * 0.2; });
    idle(this.al, t); setMouth(this.al, 'grin'); this.al.userData.arms[1].rotation.set(-2.7, 0, 0.5); this.al.userData.arms[0].rotation.set(-0.3, 0, -0.3);
    const k = ease(t / 6.8); camera.position.set(lerp(0.0, 0.3, k), lerp(2.9, 3.2, k), lerp(15.5, 13.0, k)); camera.lookAt(0.3, 3.1, 0); camera.rotateZ(-0.01);
    return 13;
  }
});

// ============ 6: the real Ghost Army — artists, designers, engineers ============
addScene({
  bg: 0xf3d9a0, fog: [0xf3d9a0, 22, 60],
  build(g) {
    skyPlane('#ffb86a', '#fff0c8', g); floorP(g, 0xc9b080); this.cr = [
      hero({ body: 0x6a4a8a, hat: 'beret', hatColor: 0xc0262e, mustache: true }, g), hero({ body: 0x2a5a8a, glasses: true }, g), hero({ body: 0x4a4a52, hat: 'headset' }, g), hero({ body: OLIVE, hat: 'headset' }, g)];
    this.cr.forEach((h, i) => { h.position.set(-1.9 + i * 1.27, 0, 0.6); h.scale.setScalar(0.78); });
    this.pb = new THREE.Group(); mesh(cyl(0.03, 0.8, 6), 0x6a4a2a, { parent: this.pb, o: 0.005 }).position.y = -0.3; mesh(box(0.1, 0.18, 0.05), 0xc0262e, { parent: this.pb, o: 0.005 }).position.y = -0.75;
    this.bp = new THREE.Group(); mesh(cyl(0.12, 1.0, 14), 0xf4f0e0, { parent: this.bp, o: 0.015 }).rotation.z = PI / 2; this.bp.position.set(0, 0, 0);
    this.bm = new THREE.Group(); mesh(cyl(0.03, 1.6, 6), 0x23232b, { parent: this.bm, o: 0.005 }).position.y = -0.6; mesh(sphere(0.15), 0x6a6a72, { parent: this.bm, o: 0.01 }).position.y = -1.4;
    this.rr = new THREE.Group(); mesh(box(0.5, 0.35, 0.25), 0x4a5a3a, { parent: this.rr, o: 0.015 }); mesh(cyl(0.02, 0.5, 6), 0x23232b, { parent: this.rr, o: 0.005 }).position.set(0.15, 0.4, 0);
    this.lb = ['ARTISTS', 'DESIGNERS', 'SOUND', 'RADIO'].map((s, i) => { const l = label(s, ['#ff8fa8', '#7ad0ff', '#c8ff7a', '#ffd23f'][i]); g.add(l); l.position.set(-1.9 + i * 1.27, 3.5, 0.8); return l; });
    this.sd = US({}, g); this.sd.position.set(0, 0, 3.0); this.sd.scale.setScalar(0.85); this.rf = new THREE.Group(); mesh(cyl(0.04, 1.4, 8), 0x23232b, { parent: this.rf, o: 0.008 }).rotation.z = PI / 2; this.xm = xMark(); this.xm.position.set(0, 2.2, 3.4); g.add(this.xm);
    this.sd.visible = false; this.xm.visible = false;
  },
  update(t) {
    const T = ['artists', 'designers', 'sound', 'radio'].map(w => wordT(6, w)), X = cue(6, 'thud'); this.cr.forEach((h, i) => { const u = h.userData; idle(h, t + i); setMouth(h, 'grin'); u.arms[0].rotation.set(-0.5, 0, -0.5); u.head.rotation.y = Math.sin(t * 1.2 + i) * 0.3; });
    const ar = this.cr[0].userData, de = this.cr[1].userData, so = this.cr[2].userData, ra = this.cr[3].userData; ar.arms[1].rotation.set(-1.5 + Math.sin(t * 5) * 0.4, 0, 0.5); hold(this.cr[0], this.pb, 1, { x: 0.02, y: -0.5, z: 0.1 }); de.arms[1].rotation.set(-1.1, 0, 0.3); hold(this.cr[1], this.bp, 1, { x: 0.0, y: -0.5, z: 0.12 }); so.arms[1].rotation.set(-2.3, 0, 0.5); hold(this.cr[2], this.bm, 1, { x: 0.0, y: -0.2, z: 0.1 }); ra.arms[1].rotation.set(-1.2, 0, 0.3); hold(this.cr[3], this.rr, 1, { x: 0.0, y: -0.5, z: 0.12 });
    this.lb.forEach((l, i) => { const k = back((t - T[i] + 0.1) / 0.35); l.scale.setScalar(Math.max(0.001, k)); l.position.y = 3.6 + 0.06 * Math.sin(t * 3 + i); l.scale.multiplyScalar(0.85); });
    const tx = wordT(6, 'traditional'); this.sd.visible = t > tx - 0.2; const ss = this.sd.userData; if (this.sd.visible) { idle(this.sd, t); ss.arms[1].rotation.set(-1.4, 0, 0.1); ss.arms[0].rotation.set(-1.4, 0, -0.1); setMouth(this.sd, 'flat'); } this.xm.visible = t > X; this.xm.scale.setScalar(Math.max(0.001, back((t - X) / 0.35)) * 1.2);
    const k = ease(t / 9.0); camera.position.set(0, lerp(2.8, 3.2, k), lerp(17.5, 14.8, k)); camera.lookAt(0, 2.6, 0); camera.rotateZ(0.01);
    return 14;
  }
});

// ============ 7: classified for decades ============
addScene({
  bg: 0x2a2e38, fog: [0x2a2e38, 14, 40],
  build(g) {
    plane(50, 18, 0x3a4252, g).position.set(0, 6, -5); floorP(g, 0x2a2a30); this.v = new THREE.Group(); g.add(this.v); mesh(box(3.2, 3.6, 1.2), 0x6a707c, { parent: this.v, o: 0.04 }).position.y = 1.8; this.door = new THREE.Group(); this.v.add(this.door); const dd = mesh(cyl(1.25, 0.25, 36), 0x8a909c, { parent: this.door, o: 0.04 }); dd.rotation.x = PI / 2; this.door.position.set(0, 1.8, 0.7); const wh = mesh(new THREE.TorusGeometry(0.5, 0.08, 10, 28), 0xc8ccd6, { parent: this.door, o: 0.02 }); wh.position.z = 0.22; this.wh = wh; for (let i = 0; i < 3; i++) { const sp = mesh(box(1.0, 0.1, 0.08), 0xc8ccd6, { parent: wh, o: 0.01 }); sp.rotation.z = i * PI / 3; }
    const st = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(360, 120, (x, w, h) => { x.strokeStyle = '#c0262e'; x.lineWidth = 10; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#c0262e'; x.font = `900 62px ${FONT}`; x.textAlign = 'center'; x.fillText('CLASSIFIED', w / 2, 84); }), transparent: true })); st.position.set(0, 0.9, 0.4); st.rotation.z = -0.15; this.door.add(st); this.st = st;
    this.dc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0), new THREE.MeshBasicMaterial({ transparent: true })); this.cvs = document.createElement('canvas'); this.cvs.width = 384; this.cvs.height = 160; this.ctx = new THREE.CanvasTexture(this.cvs); this.ctx.colorSpace = THREE.SRGBColorSpace; this.dc.material.map = this.ctx; this.dc.position.set(0, 4.9, 0.4); g.add(this.dc); this.dp = dust(g, 8);
  },
  update(t) {
    const T = cue(7, 'thud'), sl = ease((t - T + 0.6) / 0.6); this.door.rotation.y = lerp(-1.9, 0, sl); this.door.position.x = lerp(-1.4, 0, sl); this.wh.rotation.z = t * (t > T ? 0 : 6); this.st.visible = t > T;
    const yr = Math.round(lerp(1945, 1995, clamp01(t / 3.4))); const x = this.cvs.getContext('2d'); x.clearRect(0, 0, 384, 160); x.fillStyle = '#14101c'; x.fillRect(0, 0, 384, 160); x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.strokeRect(4, 4, 376, 152); x.fillStyle = '#ffd23f'; x.font = `900 108px ${FONT}`; x.textAlign = 'center'; x.fillText(String(yr), 192, 122); this.ctx.needsUpdate = true;
    this.dp.forEach((d, i) => { const k = Math.max(0, t - T); d.m.visible = k > 0 && k < 1.4; d.m.position.set(-1.5 + i * 0.45 + k * (i % 2 ? 1 : -1) * 0.6, 0.3 + k * 0.8, 1.5); d.m.scale.setScalar(0.3 + k); d.m.material.opacity = 0.7 * (1 - k / 1.4); });
    const k = ease(t / 3.6); camera.position.set(0, lerp(2.8, 3.2, k), lerp(14.5, 11.8, k)); camera.lookAt(0, 3.0, 0); camera.rotateZ(0.01); if (t > T) shakeCam(0.1 * Math.exp(-(t - T) * 5), t);
    return 12;
  }
});

// ============ 8: no bullets, no bombs ============
addScene({
  bg: 0xc9b890, fog: [0xc9b890, 18, 50], flashIn: 0.15,
  build(g) {
    skyPlane('#9ab8e8', '#f4ecd8', g); floorP(g, 0x9aa070); this.h = US({}, g); this.h.position.set(0, 0, 1.4);
    this.bl = [0, 1, 2].map(i => { const b = new THREE.Group(); mesh(cyl(0.18, 0.6, 14), 0xe8b030, { parent: b, o: 0.02 }); mesh(new THREE.ConeGeometry(0.18, 0.4, 14), 0xc9722a, { parent: b, o: 0.02 }).position.y = 0.5; g.add(b); return b; });
    this.bb = [0, 1].map(i => { const b = new THREE.Group(); mesh(sphere(0.55), 0x23232b, { parent: b, o: 0.03 }); mesh(cyl(0.06, 0.3, 8), 0xc8ccd0, { parent: b, o: 0.01 }).position.y = 0.6; const f = mesh(sphere(0.12), 0xffb030, { parent: b, o: 0, mat: basic(0xffb030) }); f.position.y = 0.85; g.add(b); return b; });
    this.xs = [0, 1].map(() => { const x = xMark(); g.add(x); return x; });
  },
  update(t) {
    const B = cue(8, 'ding'), tb = wordT(8, 'bombs'), h = this.h, u = h.userData; idle(h, t); setMouth(h, 'grin'); u.arms[0].rotation.set(0, 0, -1.1); u.arms[1].rotation.set(0, 0, 1.1); u.head.rotation.z = 0.15; h.position.y = Math.abs(Math.sin(t * 3)) * 0.04;
    this.bl.forEach((b, i) => { b.scale.setScalar(Math.max(0.001, back((t - B + 0.1 - i * 0.06) / 0.35))); b.position.set(-2.3 + i * 0.55, 3.8 + 0.05 * Math.sin(t * 3 + i), 0.6); b.rotation.z = Math.sin(t * 2 + i) * 0.1; });
    this.bb.forEach((b, i) => { b.scale.setScalar(Math.max(0.001, back((t - tb + 0.1 - i * 0.1) / 0.35))); b.position.set(1.4 + i * 0.95, 3.8 + 0.05 * Math.sin(t * 3 + i), 0.6); });
    this.xs[0].position.set(-1.7, 3.8, 1.0); this.xs[0].scale.setScalar(Math.max(0.001, back((t - B - 0.55) / 0.3)) * 1.1); this.xs[1].position.set(1.85, 3.8, 1.0); this.xs[1].scale.setScalar(Math.max(0.001, back((t - tb - 0.5) / 0.3)) * 1.3);
    const k = ease(t / 2.6); camera.position.set(0, lerp(2.9, 3.2, k), lerp(13.5, 11.5, k)); camera.lookAt(0, 3.0, 0); camera.rotateZ(0.012);
    return 12;
  }
});

// ============ 9: they won by making the enemy believe ============
addScene({
  bg: 0xf3b575, fog: [0xf3b575, 24, 80],
  build(g) {
    skyPlane('#ff8a5a', '#ffe8a8', g); const sd = mesh(cyl(3.4, 0.1, 48), 0xfff3c8, { parent: g, o: 0, mat: basic(0xfff3c8) }); sd.rotation.x = PI / 2; sd.position.set(0, 3.8, -24); floorP(g, 0x9aa05a);
    this.fld = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const tk = tank(); tk.scale.setScalar(0.5 - r * 0.03); tk.position.set(-8.5 + c * 1.9 + (r % 2) * 0.9, 0, -3 - r * 2.0); g.add(tk); this.fld.push({ tk, i: r * 10 + c }); }
    this.ger = GER(g); this.ger.position.set(-0.9, 0, 2.0); this.bn = binoc(); this.gh = ghost(1.6); g.add(this.gh); this.sign = signBoard([['THE GHOST ARMY', '#ffd23f'], ['23RD HEADQUARTERS SPECIAL TROOPS', '#fff3d0']], { w: 4.2, h: 1.7, bg: '#10182c', hl: '#ffd23f' }); this.sign.position.set(0, 6.6, 0.4); g.add(this.sign); this.dst = dust(g, 12);
  },
  update(t) {
    const D = cue(9, 'ding'), g_ = this.ger, gu = g_.userData; idle(g_, t); hold(g_, this.bn, 1, { x: 0.0, y: -0.3, z: 0.15 }); gu.arms[1].rotation.set(-2.4, 0, 0.3); gu.arms[0].rotation.set(-2.4, 0, -0.3); gu.head.rotation.y = -0.2; fear(g_, 1.3); setMouth(g_, 'open');
    this.fld.forEach(({ tk, i }) => { tk.userData.puff(1, t + i); });
    this.gh.position.set(3.4, 3.4 + 0.15 * Math.sin(t * 2), 0.5); this.gh.rotation.z = Math.sin(t * 2) * 0.1;
    const p = back((t - D + 0.1) / 0.5); this.sign.scale.setScalar(Math.max(0.001, p)); this.sign.rotation.z = (1 - clamp01(p)) * 0.4 + Math.sin(t * 1.6) * 0.012;
    this.dst.forEach((d, i) => { const k = (t * 0.5 + d.ph) % 1; d.m.position.set(-5 + d.x + k * 3, 0.4 + k * 1.2, -4 - (i % 5) * 2); d.m.scale.setScalar(0.6 + k); d.m.material.opacity = 0.5 * (1 - k); });
    const k = ease(t / 4.8); camera.position.set(0.2, lerp(3.0, 3.6, k), lerp(14.5, 16.5, k)); camera.lookAt(0.2, lerp(2.6, 3.4, k), 0); camera.rotateZ(-0.01);
    return 14;
  }
});

// ================= overlays =================
const $ = id => document.getElementById(id);
const capEl = $('cap'), stampEl = $('stamp'), flashEl = $('flash'), badgeEl = $('badge'), fadeEl = $('fade');
const EMPH = /^(inflatable|radio|speakers|ghost|army|secret|trick|nazis|thousands|artillery|illusions|confuse|artists|designers|classified|bullets|bombs|believe|entire)/i;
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
  0: [['INFLATABLE TANKS', () => cue(0, 'pump') - 0.2, '#ffd23f'], ['FAKE RADIO', () => wordT(0, 'radio'), '#7affff'], ['GIANT SPEAKERS', () => cue(0, 'ding') - 0.2, '#ff8a6a']],
  2: [['MISSION: DECEIVE', () => wordT(2, 'mission'), '#ff5a4a']],
  3: [['INFLATABLE TANKS', () => cue(3, 'pump') - 0.2, '#ffd23f'], ['FAKE ARTILLERY', () => cue(3, 'ding') - 0.2, '#ff8a6a'], ['FAKE RADIO', () => wordT(3, 'misleading'), '#7affff'], ['GIANT SPEAKERS', () => wordT(3, 'enormous'), '#ffd23f']],
  5: [['CONFUSED!', () => cue(5, 'ding'), '#ff5a4a']],
  7: [['CLASSIFIED', () => cue(7, 'thud') + 0.1, '#ff5a4a']],
  8: [['NO BULLETS', () => cue(8, 'ding') - 0.1, '#ffd23f'], ['NO BOMBS', () => wordT(8, 'bombs'), '#ff8a6a']],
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
  if (toEnd < 0.08 && si !== SCENES.length - 1) fl = Math.max(fl, (1 - toEnd / 0.08) * 0.85);
  flashEl.style.opacity = Math.min(1, fl);
  const st = T.stamp; stampEl.textContent = st; stampEl.style.fontSize = Math.min(140, 900 / (Math.max(st.length, 4) * 0.8)) + 'px';
  stampEl.style.opacity = st && toEnd > 0.2 ? 1 : 0;
  stampEl.style.transform = `translateX(${(1 - ease((lt - 0.1) / 0.4)) * -700}px) rotate(-4deg) scale(${0.9 + 0.1 * back((lt - 0.1) / 0.4)})`;
  const bl = (BADGES[si] || []).filter(b => lt >= b[1]()).pop();
  if (bl) { badgeEl.style.opacity = toEnd > 0.2 ? 1 : 0; badgeEl.textContent = bl[0]; badgeEl.style.color = bl[2]; badgeEl.style.fontSize = (bl[0].length > 15 ? 70 : bl[0].length > 11 ? 90 : 120) + 'px'; badgeEl.style.transform = `scale(${0.5 + 0.5 * back((lt - bl[1]()) / 0.25)}) rotate(3deg)`; } else badgeEl.style.opacity = 0;
  fadeEl.style.opacity = si === SCENES.length - 1 ? clamp01(1 - (toEnd - 0.1) / 0.9) : 0;
  caption(lt, si);
  composer.render();
};
window.TOTAL = TIMING.total;
window.ready = true;
