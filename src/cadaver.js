import {
  THREE, PI, scene, camera, composer, bokeh, hemi, sun, mesh, sphere, box, cyl, basic, ease, inout, back, lerp, clamp01,
  canvasTex, texPlane, FONT, fitText, sky, hero, idle, hold, setMouth
} from './toon.js';

const TIMING = await (await fetch('cadaver.timing.json')).json();
const SCENES = [];
const T_ = si => TIMING.scenes[si];
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const wordT = (si, word) => { const w = T_(si).words.find(o => norm(o.w) === word); return w ? w.s : 0; };
const cue = (si, name) => T_(si).cues[name] ?? 0;
const rnd = (seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280)(23);
function addScene(def) { const g = new THREE.Group(); g.visible = false; scene.add(g); def.root = g; def.i = SCENES.length; def.build(g); SCENES.push(def); }
const plane = (w, h, color, parent) => mesh(new THREE.PlaneGeometry(w, h), color, { o: 0, parent });
const skyPlane = (top, bot, parent, z = -26) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ map: sky(top, bot) })); m.position.set(0, 12, z); parent.add(m); return m; };
const floorP = (parent, color, z = 4) => { const f = plane(60, 40, color, parent); f.rotation.x = -PI / 2; f.position.z = z; return f; };
const shakeCam = (amp, t) => { camera.position.x += Math.sin(t * 61) * amp; camera.position.y += Math.cos(t * 53) * amp; };
const fear = (h, k = 1.35) => h.userData.eyes.forEach(e => e.scale.set(k, k, 1));
const angry = h => h.userData.eyes.forEach((e, i) => { e.scale.y = 0.55; e.rotation.z = (i ? 1 : -1) * 0.35; });
const closeEyes = h => h.userData.eyes.forEach(e => e.scale.set(1, 0.06, 1));
const RED = 0xa8242e, WHITEROBE = 0xf4f0e0, GREEN = 0xc9dcb8;
const stephen = () => hero({ body: RED, hat: 'mitre', hatColor: 0xc0323c, tie: 0xffd23f, mustache: true });
const corpse = (g) => { const h = hero({ body: WHITEROBE, hat: 'mitre', hatColor: 0xf4f0e0, tie: 0xffd23f, skin: GREEN }, g); return h; };
function corpsePose(h, t, sit = false) { const u = h.userData; idle(h, t * 0.3, { bob: 0.1, sway: 0 }); closeEyes(h); setMouth(h, 'flat'); u.head.rotation.set(0.35, 0.1, 0.18 + Math.sin(t) * 0.02); u.arms[0].rotation.set(0.1, 0, -0.1); u.arms[1].rotation.set(0.1, 0, 0.1); if (sit) u.legs.forEach(l => l.rotation.x = -1.45); }

// ---------- props ----------
function throne() {
  const g = new THREE.Group(); mesh(box(1.7, 0.5, 1.4), 0x7a5a2a, { parent: g, o: 0.03 }).position.y = 0.25; mesh(box(1.4, 0.2, 1.1), 0xb0262e, { parent: g, o: 0.02 }).position.y = 0.6;
  mesh(box(1.7, 2.6, 0.3), 0x7a5a2a, { parent: g, o: 0.03 }).position.set(0, 1.8, -0.6); const top = mesh(new THREE.ConeGeometry(0.85, 0.9, 4), 0xc9a23a, { parent: g, o: 0.03 }); top.rotation.y = PI / 4; top.scale.set(1, 1, 0.25); top.position.set(0, 3.55, -0.6);
  for (const s of [-1, 1]) { mesh(box(0.2, 0.8, 1.2), 0x7a5a2a, { parent: g, o: 0.025 }).position.set(s * 0.9, 0.9, 0); mesh(sphere(0.14), 0xffd23f, { parent: g, o: 0.01 }).position.set(s * 0.9, 1.35, 0.5); }
  const tr = mesh(box(1.5, 0.05, 1.0), 0xffd23f, { parent: g, o: 0 }); tr.position.y = 0.52; return g;
}
const bannerTex = () => canvasTex(128, 320, (x, w, h) => { x.fillStyle = '#9a1e28'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23f'; x.fillRect(w / 2 - 6, 60, 12, 140); x.fillRect(w / 2 - 36, 100, 72, 12); x.beginPath(); x.moveTo(0, h); x.lineTo(w / 2, h - 50); x.lineTo(w, h); x.fill(); });
const tileTex = () => canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#c9b890' : '#6a5a48'; x.fillRect(i * 64, j * 64, 64, 64); } });
function hall(g, { wall = 0xcdbf9f } = {}) {
  plane(60, 18, wall, g).position.set(0, 6, -5);
  const ft = tileTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(10, 8); const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 32), new THREE.MeshBasicMaterial({ map: ft, color: 0xcccccc })); fl.rotation.x = -PI / 2; fl.position.set(0, 0, 6); g.add(fl);
  for (const x of [-4.2, -1.4, 1.4, 4.2]) { const c = mesh(cyl(0.34, 7.4, 16), 0xe8dcc0, { parent: g, o: 0.03 }); c.position.set(x, 3.7, -4.5); const a = mesh(new THREE.TorusGeometry(1.4, 0.2, 8, 24, PI), 0xe8dcc0, { parent: g, o: 0.02 }); a.position.set(x + 1.4, 7.1, -4.5); }
  for (const x of [-2.8, 0, 2.8]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.5), new THREE.MeshBasicMaterial({ map: bannerTex() })); b.position.set(x, 4.2, -4.3); g.add(b); }
}
function coffin() { const g = new THREE.Group(); mesh(box(1.0, 0.7, 2.4), 0x6a4a2a, { parent: g, o: 0.03 }); const cv = mesh(box(0.12, 0.04, 1.4), 0xffd23f, { parent: g, o: 0 }); cv.position.y = 0.37; const ch = mesh(box(0.6, 0.04, 0.12), 0xffd23f, { parent: g, o: 0 }); ch.position.set(0, 0.37, 0.5); return g; }
function shovel() { const g = new THREE.Group(); mesh(cyl(0.035, 1.3, 8), 0x6a4a2a, { parent: g, o: 0.008 }).position.y = -0.3; const bl = mesh(box(0.3, 0.38, 0.04), 0x8a8f98, { parent: g, o: 0.01 }); bl.position.y = -1.1; return g; }
function torch() { const g = new THREE.Group(); mesh(cyl(0.04, 0.9, 8), 0x5a3a20, { parent: g, o: 0.008 }).position.y = 0; const f = mesh(sphere(0.2), 0xffb030, { parent: g, o: 0.01, mat: basic(0xffb030) }); f.position.y = 0.55; f.scale.y = 1.4; g.userData.f = f; return g; }
function fistUp(h, t, k = 1) { const u = h.userData; u.arms[1].rotation.set(-2.8 + Math.sin(t * 9 + h.userData.hid) * 0.35, 0, 0.3); u.arms[0].rotation.set(-0.3, 0, -0.3); }
const dropsSys = (parent, n, color = 0xffffff) => { const a = []; for (let i = 0; i < n; i++) { const m = mesh(sphere(0.1 + rnd() * 0.1), color, { parent, o: 0 }); a.push({ m, vx: (rnd() - 0.5) * 6, vy: 3 + rnd() * 5, vz: 1 + rnd() * 3 }); } return a; };
const updDrops = (arr, at, o, show) => arr.forEach(d => { const k = Math.max(0, at); d.m.visible = show && k > 0 && k < 2.2; d.m.position.set(o.x + d.vx * k, o.y + d.vy * k - 7 * k * k, o.z + d.vz * k); });

// ============ 0: hook — the grave is dug up ============
addScene({
  bg: 0x0f1428, fog: [0x0f1428, 10, 34],
  build(g) {
    skyPlane('#0a0e24', '#2a2a4a', g, -22); const moon = mesh(cyl(1.6, 0.1, 40), 0xf4f0d8, { parent: g, o: 0, mat: basic(0xf4f0d8) }); moon.rotation.x = PI / 2; moon.position.set(2.8, 8.4, -18);
    floorP(g, 0x1d2a22); this.mound = mesh(sphere(1), 0x3a2a20, { parent: g, o: 0.03 }); this.mound.scale.set(2.2, 0.7, 1.0); this.mound.position.set(-2.2, 0.0, -0.4);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(1.4, 28), new THREE.MeshBasicMaterial({ color: 0x080808 })); pit.rotation.x = -PI / 2; pit.position.set(0.3, 0.03, 0.2); pit.scale.set(1, 1.5, 1); g.add(pit);
    for (let i = 0; i < 12; i++) { const gs = mesh(box(0.7, 1.0 + rnd() * 0.6, 0.18), 0x7a7f88, { parent: g, o: 0.02 }); gs.position.set(-7 + i * 1.3 + rnd() * 0.4, 0.55, -4 - rnd() * 3); gs.rotation.z = (rnd() - 0.5) * 0.25; const cp = mesh(cyl(0.35, 0.18, 14), 0x7a7f88, { parent: g, o: 0.02 }); cp.rotation.x = PI / 2; cp.position.set(gs.position.x, gs.position.y + 0.55, gs.position.z); }
    this.mob = [-1.55, 1.6].map((x, i) => { const h = hero({ body: 0x4a3a2a, mustache: i === 0 }, g); h.position.set(x, 0, 1.0 - i * 0.2); return h; }); this.sh = this.mob.map(() => shovel());
    this.tor = [torch(), torch()]; this.tor[0].position.set(-2.5, 1.5, 0.8); this.tor[1].position.set(2.6, 1.5, 0.6); this.tor.forEach(t => g.add(t));
    this.cof = coffin(); g.add(this.cof); this.cof.position.set(0.3, -0.4, 0.2); this.f = corpse(g); this.f.position.set(0.3, -3, 0.3); this.dirt = dropsSys(g, 26, 0x4a3a2a);
    this.pl = new THREE.PointLight(0xffa040, 14, 12, 1.6); this.pl.position.set(0, 2.5, 2.5); g.add(this.pl);
  },
  update(t) {
    const C = cue(0, 'thud'); this.mob.forEach((h, i) => { const u = h.userData; idle(h, t + i); setMouth(h, 'grin'); angry(h); const s = Math.sin(t * 6 + i * 2); u.arms[0].rotation.set(-1.3 + s * 0.5, 0, -0.2); u.arms[1].rotation.set(-1.3 + s * 0.5, 0, 0.2); u.head.rotation.y = i ? -0.3 : 0.3; hold(h, this.sh[i], 1, { x: 0.0, y: -0.2, z: 0.1 }); this.sh[i].rotation.x = -0.6 + s * 0.3; });
    this.tor.forEach((tr, i) => { tr.userData.f.scale.set(1 + 0.2 * Math.sin(t * 17 + i), 1.4 + 0.3 * Math.sin(t * 21 + i), 1); });
    this.pl.intensity = 13 + 2 * Math.sin(t * 15); hemi.intensity = 0.55; hemi.color.setHex(0x8a9ad8); sun.intensity = 0.7; sun.color.setHex(0xaab8ff);
    updDrops(this.dirt, (t * 1.0) % 1.2, { x: 0.3, y: 0.2, z: 0.4 }, t < C); this.mound.scale.y = 0.7 + 0.2 * clamp01(t / C);
    const up = ease((t - C) / 0.35); this.cof.position.y = lerp(-0.6, 0.45, up); this.cof.rotation.x = lerp(0, -0.9, up); this.cof.rotation.z = Math.sin(t * 3) * 0.02 * up; this.f.position.y = lerp(-3, 0.2, up); this.f.rotation.x = lerp(0, -0.05, up); this.f.position.z = 0.0;
    corpsePose(this.f, t); this.f.userData.head.rotation.x = 0.25;
    const k = ease(t / 6.7); camera.position.set(lerp(0.6, 0.2, k), lerp(2.6, 2.4, k), lerp(18.0, 13.5, k)); camera.lookAt(0.2, 1.7, 0); camera.rotateZ(0.012); if (t > C) shakeCam(0.08 * Math.exp(-(t - C) * 4), t);
    return 12;
  }
});

// ============ 1: Stephen VI orders the exhumation ============
addScene({
  bg: 0xcdbf9f, fog: [0xcdbf9f, 20, 60],
  build(g) {
    hall(g); this.s = stephen(); this.s.position.set(-0.4, 0, 0.6); g.add(this.s); this.th = throne(); this.th.position.set(1.8, 0, -2.2); g.add(this.th);
    this.cof = coffin(); this.cof.rotation.y = PI / 2; g.add(this.cof); this.gd = [0, 1].map(i => { const h = hero({ body: 0x4a5058, hat: 'hard', hatColor: 0x7a7f88 }, g); return h; });
  },
  update(t) {
    const s = this.s, u = s.userData, E = cue(1, 'thud'); idle(s, t); angry(s); setMouth(s, 'open'); u.arms[1].rotation.set(-1.7, 0, -0.9 + Math.sin(t * 5) * 0.15); u.arms[0].rotation.set(0, 0, -0.3); u.head.rotation.y = 0.35;
    const x = lerp(5.0, -4.5, clamp01((t - E + 0.6) / 4.2)); this.cof.position.set(x, 1.5, 1.6); this.cof.visible = t > E - 0.6 && x > -4.4;
    this.gd.forEach((h, i) => { const uu = h.userData; idle(h, t + i); h.position.set(x + (i ? 1.45 : -1.45), 0.5 + Math.abs(Math.sin(t * 6)) * 0.08, 1.6); h.visible = this.cof.visible; uu.arms[0].rotation.set(-1.0, 0, -0.5); uu.arms[1].rotation.set(-1.0, 0, 0.5); setMouth(h, 'flat'); h.rotation.y = i ? -0.2 : 0.2; });
    const k = ease(t / 9.6); camera.position.set(lerp(-0.4, 0.2, k), lerp(2.8, 3.0, k), lerp(16.5, 14.0, k)); camera.lookAt(0.0, 2.4, 0); camera.rotateZ(-0.01);
    return 12;
  }
});

// ============ 2: "But this wasn't an ordinary trial" — the courtroom ============
addScene({
  bg: 0xb8a888, fog: [0xb8a888, 22, 60], flashIn: 0.2,
  build(g) {
    hall(g, { wall: 0xc4b392 }); this.th = throne(); this.th.position.set(2.0, 0, -1.8); g.add(this.th); this.s = stephen(); this.s.position.set(-1.0, 0, 0.5); g.add(this.s);
    const bench = mesh(box(2.6, 1.2, 0.9), 0x6a3f20, { parent: g, o: 0.03 }); bench.position.set(-1.0, 0.6, -0.4); this.gv = new THREE.Group(); mesh(cyl(0.04, 0.5, 8), 0x5a3a20, { parent: this.gv, o: 0.006 }).position.y = -0.25; const hd = mesh(cyl(0.12, 0.3, 14), 0x5a3a20, { parent: this.gv, o: 0.008 }); hd.rotation.z = PI / 2; hd.position.y = -0.5;
    const cols = [0x2a5a8a, 0x6a4a2a, 0x2a7a4a, 0x7a2a5a, 0x5a5a2a]; this.aud = cols.map((c, i) => { const h = hero({ body: c, hat: i % 2 ? 'fedora' : null, hatColor: 0x3a3a42 }, g); h.position.set(-3.2 + i * 1.6, 0, -2.6); h.scale.setScalar(0.85); return h; });
    this.sw = []; for (let i = 0; i < 0; i++); this.q = null;
  },
  update(t) {
    const s = this.s, u = s.userData, G = cue(2, 'gavel'); idle(s, t); angry(s); const raise = ease((t - G + 0.6) / 0.5), slam = clamp01((t - G + 0.05) / 0.08);
    u.arms[1].rotation.set(lerp(-0.6, -2.7, raise) + (t > G - 0.05 ? slam * 2.5 : 0), 0, 0.3); u.arms[0].rotation.set(-0.6, 0, -0.3); hold(s, this.gv, 1, { x: 0.05, y: -0.65, z: 0.1 }); setMouth(s, t > G ? 'open' : 'flat');
    this.aud.forEach((h, i) => { const uu = h.userData; idle(h, t + i); uu.head.rotation.y = Math.sin(t * 1.5 + i) * 0.3; fear(h, 1.3); setMouth(h, 'open'); uu.arms[0].rotation.set(-2.5 + Math.sin(t * 5 + i) * 0.2, 0, -0.4); uu.arms[1].rotation.set(-0.2, 0, 0.3); });
    const k = ease(t / 2.6); camera.position.set(lerp(0.0, 0.2, k), lerp(3.4, 3.0, k), lerp(17.0, 13.6, k)); camera.lookAt(0.0, 2.2, 0); camera.rotateZ(0.012); if (t > G) shakeCam(0.1 * Math.exp(-(t - G) * 6), t);
    return 13;
  }
});

// ============ 3: the corpse on trial ============
addScene({
  bg: 0xb8a888, fog: [0xb8a888, 22, 60],
  build(g) {
    hall(g, { wall: 0xbfae8c }); this.th = throne(); this.th.position.set(0.2, 0, -1.2); g.add(this.th);
    this.f = corpse(g); this.f.position.set(0.2, 0.45, -0.9); this.cape = mesh(box(1.5, 2.2, 0.08), 0xb0262e, { parent: g, o: 0.025 }); this.cape.position.set(0.2, 1.6, -1.3);
    this.s = stephen(); this.s.position.set(-1.8, 0, 0.7); const fl = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(sphere(0.05), basic(0x14101c)); g.add(m); fl.push(m); } this.fl = fl;
  },
  update(t) {
    const f = this.f, s = this.s, u = s.userData, tD = wordT(3, 'dressed'), tA = wordT(3, 'accused'); corpsePose(f, t, true); const dr = t > tD;
    f.userData.hats.visible = dr; this.cape.visible = dr; this.cape.scale.setScalar(Math.max(0.001, back((t - tD + 0.05) / 0.5))); f.children[0].material.color.setHex(dr ? WHITEROBE : 0xb8b8c0); f.children[0].position.y = 1.0; f.position.y = 0.45;
    idle(s, t); angry(s); const pt = ease((t - tA + 0.3) / 0.4); u.arms[1].rotation.set(lerp(-0.2, -1.55, pt), 0, lerp(0.2, -0.9, pt)); u.arms[0].rotation.set(0, 0, -0.3); u.head.rotation.y = 0.45; setMouth(s, pt > 0.3 ? 'open' : 'flat');
    this.fl.forEach((m, i) => { const a = t * (2 + i * 0.3) + i; m.position.set(0.2 + Math.cos(a) * 0.9, 3.2 + Math.sin(a * 1.4) * 0.5, -0.5 + Math.sin(a) * 0.4); });
    const k = ease(t / 10.4); camera.position.set(lerp(-0.2, 0.2, k), lerp(2.8, 3.2, k), lerp(15.0, 12.0, k)); camera.lookAt(-0.2, 2.4, 0); camera.rotateZ(0.01);
    return 12;
  }
});

// ============ 4: the deacon speaks for the dead pope ============
addScene({
  bg: 0xb8a888, fog: [0xb8a888, 22, 60],
  build(g) {
    hall(g, { wall: 0xbfae8c }); this.th = throne(); this.th.position.set(0.6, 0, -1.2); g.add(this.th); this.f = corpse(g); this.f.position.set(0.6, 0.45, -0.9);
    this.d = hero({ body: 0x23232b, glasses: true, tie: 0xf4f0e0 }, g); this.d.position.set(-0.9, 0, 0.4); this.d.scale.setScalar(0.9); this.s = stephen(); this.s.position.set(-2.6, 0, 0.9);
    this.sw = []; for (let i = 0; i < 8; i++) { const m = mesh(sphere(0.07), 0x7ad0ff, { parent: g, o: 0, mat: basic(0x7ad0ff) }); this.sw.push({ m, ph: i / 8 }); }
  },
  update(t) {
    const f = this.f, d = this.d, du = d.userData, s = this.s, su = s.userData; corpsePose(f, t, true); const talk = Math.sin(t * 11) > 0;
    f.userData.head.rotation.x = 0.15 + 0.12 * (talk ? 1 : 0); setMouth(f, talk ? 'open' : 'flat');
    idle(d, t * 2); fear(d, 1.5); setMouth(d, 'frown'); du.arms[0].rotation.set(-2.3, 0, -0.6 + Math.sin(t * 11) * 0.15); du.arms[1].rotation.set(-0.8, 0, 0.9); du.head.rotation.y = 0.5; d.position.x = -0.9 + Math.sin(t * 40) * 0.015;
    idle(s, t); angry(s); su.arms[0].rotation.set(-1.0, 0, -0.5); su.arms[1].rotation.set(-1.0, 0, 0.5); su.head.rotation.y = 0.5; setMouth(s, 'flat');
    this.sw.forEach(o => { const k = (t * 1.2 + o.ph) % 1; o.m.position.set(-0.9 + (o.ph > 0.5 ? 0.5 : -0.5) + Math.sin(k * 5) * 0.1, 2.8 - k * 1.2 + 0.0, 0.7); o.m.scale.y = 1.5; o.m.visible = true; });
    const k = ease(t / 3.8); camera.position.set(lerp(-0.4, 0.0, k), lerp(2.7, 2.9, k), lerp(14.0, 11.5, k)); camera.lookAt(-0.2, 2.4, 0); camera.rotateZ(-0.01);
    this.bub = { text: '"N-not guilty...?"', at: 1.2 };
    return 12;
  }
});

// ============ 5: the verdict ============
addScene({
  bg: 0xa89878, fog: [0xa89878, 22, 60], flashIn: 0.12,
  build(g) {
    hall(g, { wall: 0xb4a482 }); this.th = throne(); this.th.position.set(1.3, 0, -1.6); g.add(this.th); this.f = corpse(g); this.f.position.set(1.3, 0.45, -1.3);
    const bench = mesh(box(2.6, 1.2, 0.9), 0x6a3f20, { parent: g, o: 0.03 }); bench.position.set(-1.2, 0.6, -0.4); this.s = stephen(); this.s.position.set(-1.2, 0, 0.5);
    this.gv = new THREE.Group(); mesh(cyl(0.04, 0.5, 8), 0x5a3a20, { parent: this.gv, o: 0.006 }).position.y = -0.25; const hd = mesh(cyl(0.12, 0.3, 14), 0x5a3a20, { parent: this.gv, o: 0.008 }); hd.rotation.z = PI / 2; hd.position.y = -0.5;
  },
  update(t) {
    const G = cue(5, 'gavel'), s = this.s, u = s.userData; idle(s, t); angry(s); const raise = ease((t - 0.4) / (G - 0.4)), slam = clamp01((t - G + 0.05) / 0.08);
    u.arms[1].rotation.set(lerp(-0.6, -2.8, raise) + (t > G - 0.05 ? slam * 2.6 : 0), 0, 0.3); u.arms[0].rotation.set(-0.6, 0, -0.3); hold(s, this.gv, 1, { x: 0.05, y: -0.65, z: 0.1 }); setMouth(s, t > G ? 'grin' : 'flat');
    corpsePose(this.f, t, true); const k = ease(t / 2.1); camera.position.set(lerp(0.0, -0.2, k), 2.8, lerp(15.0, 12.2, k)); camera.lookAt(0.0, 2.4, 0); camera.rotateZ(0.012); if (t > G) shakeCam(0.14 * Math.exp(-(t - G) * 5), t);
    return 12;
  }
});

// ============ 6: stripped, shorn, and thrown in the Tiber ============
addScene({
  bg: 0xb8a888, fog: [0xb8a888, 22, 60],
  build(g) {
    this.ga = new THREE.Group(); g.add(this.ga); hall(this.ga, { wall: 0xbfae8c }); this.gb = new THREE.Group(); g.add(this.gb);
    skyPlane('#6ab0f0', '#e8f4ff', this.gb, -22); const rv = plane(60, 24, 0x2f78b8, this.gb); rv.rotation.x = -PI / 2; rv.position.set(0, 0.02, -8); const bank = plane(30, 12, 0xc9b890, this.gb); bank.rotation.x = -PI / 2; bank.position.set(-10, 0.04, 2);
    const br = mesh(box(40, 0.6, 1.6), 0x9a8a70, { parent: this.gb, o: 0.03 }); br.position.set(0, 3.2, -9); for (let i = 0; i < 6; i++) mesh(box(1.2, 3, 1.4), 0x9a8a70, { parent: this.gb, o: 0.03 }).position.set(-8 + i * 3.2, 1.5, -9);
    this.wh = []; for (let i = 0; i < 12; i++) { const m = mesh(sphere(1), 0x3c8ad0, { parent: this.gb, o: 0 }); m.scale.set(1.4, 0.15, 0.9); m.position.set(-6 + i * 1.2, 0.08, -3 + (i % 4) * 0.7); this.wh.push(m); }
    this.th = throne(); this.th.position.set(0.8, 0, -1.8); this.ga.add(this.th);
    this.f = corpse(g); this.s = stephen(); this.s.position.set(-2.0, 0, 0.7); this.gd = hero({ body: 0x4a5058, hat: 'hard', hatColor: 0x7a7f88 }, g); this.gd.position.set(2.6, 0, 0.8);
    this.rob = new THREE.Group(); g.add(this.rob); mesh(box(1.3, 1.9, 0.08), 0xb0262e, { parent: this.rob, o: 0.025 }); const mm = mesh(new THREE.ConeGeometry(0.5, 0.9, 4), 0xf4f0e0, { parent: this.rob, o: 0.025 }); mm.rotation.y = PI / 4; mm.scale.set(1, 1, 0.5); mm.position.set(0, 1.4, 0);
    this.sh = new THREE.Group(); g.add(this.sh); for (const s of [-1, 1]) { const b = mesh(box(0.1, 0.9, 0.04), 0xc8ccd6, { parent: this.sh, o: 0.012 }); b.position.set(0, 0.4, 0); b.userData.s = s; }
    this.sh.children.forEach(b => b.geometry.translate(0, 0.35, 0)); this.sp = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(box(0.12, 0.12, 0.02), basic(0xffe680)); g.add(m); this.sp.push(m); }
    this.sd = dropsSys(this.gb, 30, 0xdff6ff);
  },
  update(t) {
    const tS = wordT(6, 'stripped'), tF = cue(6, 'snip'), tO = wordT(6, 'ordered'), tT = wordT(6, 'thrown'), tB = cue(6, 'splash'); const f = this.f, s = this.s, su = s.userData, gd = this.gd;
    const river = t >= tO; this.ga.visible = !river; this.gb.visible = river; scene.background = river ? new THREE.Color(0x8ec8f5) : new THREE.Color(0xb8a888); scene.fog.color.copy(scene.background);
    // corpse
    const stripped = t > tS + 0.35; if (!river) { corpsePose(f, t, true); f.position.set(0.8, 0.45, -1.3); f.rotation.set(0, 0, 0); f.userData.hats.visible = !stripped; f.children[0].material.color.setHex(stripped ? 0xb8b8c0 : WHITEROBE); f.userData.arms[1].rotation.set(-1.2, 0, 0.2); }
    const ro = clamp01((t - tS) / 1.2); this.rob.visible = t > tS && t < tS + 1.4; this.rob.position.set(0.8 - ro * 5, 1.6 + ro * 3.5 - ro * ro * 2, 0.4); this.rob.rotation.set(0, 0, ro * 8);
    // shears snip x3 near the hand
    const cs = t > tF - 0.3 && t < tF + 1.6; this.sh.visible = cs; this.sh.position.set(1.7, 1.6, 0.4); this.sh.rotation.z = 0.5; this.sh.children.forEach((b, i) => { const k = (t - tF) / 0.45, op = (k > 0 && k < 3) ? Math.abs(Math.cos(k * PI)) : 1; b.rotation.z = (i ? -1 : 1) * 0.55 * op; });
    this.sp.forEach((m, i) => { const k = Math.max(0, t - tF - i * 0.45); m.visible = k > 0 && k < 1.2; m.position.set(1.7 + k * (2 + i), 1.6 + k * 2 - k * k * 3, 0.4); m.rotation.z = k * 8; });
    // Stephen & guard
    idle(s, t); angry(s); su.arms[1].rotation.set(-2.0, 0, 0.3); su.arms[0].rotation.set(-0.6, 0, -0.3); su.head.rotation.y = 0.3; setMouth(s, 'grin'); idle(gd, t); gd.userData.arms[0].rotation.set(-0.8, 0, -0.4); gd.userData.arms[1].rotation.set(-0.8, 0, 0.4); setMouth(gd, 'flat'); s.visible = gd.visible = true;
    if (river) { s.position.set(-2.6, 0, 1.0); gd.position.set(-1.2, 0, 1.0); const a = clamp01((t - tT + 0.1) / 1.1); f.position.set(lerp(-1.2, 1.8, a), 1.6 + Math.sin(a * PI) * 2.6 - (a > 0.99 ? 1 : 0), 0.9); f.rotation.set(a * 6, 0, a * 3 - 0.2); f.visible = t < tB + 0.05; }
    else f.visible = true;
    this.wh.forEach((m, i) => { m.position.y = 0.06 + 0.08 * Math.sin(t * 2 + i); }); updDrops(this.sd, t - tB, { x: 1.8, y: 0.2, z: 0.9 }, river);
    const k = ease(t / 8.1); camera.position.set(lerp(-0.3, -0.1, k), lerp(2.9, 3.1, k), lerp(16.5, 13.8, k)); camera.lookAt(-0.3, 2.2, 0); camera.rotateZ(0.01); if (t > tB) shakeCam(0.07 * Math.exp(-(t - tB) * 5), t);
    return 12;
  }
});

// ============ 7: the public is outraged ============
addScene({
  bg: 0x3a2a3a, fog: [0x3a2a3a, 14, 44],
  build(g) {
    skyPlane('#2a1a3a', '#ff8a4a', g, -20); floorP(g, 0x5a4a3a); for (let i = 0; i < 6; i++) { const b = mesh(box(1.4, 2.4 + rnd() * 2, 1.2), [0x7a5a4a, 0x8a6a50, 0x6a4a3a][i % 3], { parent: g, o: 0.03 }); b.position.set(-6 + i * 2.4, 1.4, -6); }
    const cols = [0x2a5a8a, 0x6a4a2a, 0x2a7a4a, 0x7a2a5a, 0x5a5a2a, 0x4a4a6a, 0x8a5a2a]; this.c = cols.map((c, i) => { const h = hero({ body: c, hat: i % 3 === 0 ? 'fedora' : null, hatColor: 0x3a3a42, mustache: i % 2 === 0 }, g); const row = i < 4 ? 0 : 1; h.position.set(row ? -1.8 + (i - 4) * 1.8 : -2.7 + i * 1.8, 0, row ? 0.0 : 1.4); h.scale.setScalar(row ? 0.9 : 1.0); return h; });
    this.tor = [0, 2, 5].map(i => { const tr = torch(); g.add(tr); return [tr, i]; }); this.pl = new THREE.PointLight(0xffa040, 14, 14, 1.6); this.pl.position.set(0, 3, 3); g.add(this.pl);
  },
  update(t) {
    this.c.forEach((h, i) => { const u = h.userData; idle(h, t + i); angry(h); setMouth(h, 'open'); fistUp(h, t); u.head.rotation.y = Math.sin(t * 3 + i) * 0.2; h.position.y = Math.abs(Math.sin(t * 7 + i * 1.3)) * 0.1; });
    this.tor.forEach(([tr, i], k) => { const h = this.c[i]; hold(h, tr, 0, { x: 0.0, y: -0.45, z: 0.1 }); h.userData.arms[0].rotation.set(-2.7 + Math.sin(t * 9 + i) * 0.2, 0, -0.3); tr.userData.f.scale.set(1 + 0.25 * Math.sin(t * 19 + k), 1.4 + 0.3 * Math.sin(t * 23 + k), 1); });
    this.pl.intensity = 13 + 2 * Math.sin(t * 14); hemi.intensity = 0.55; hemi.color.setHex(0xffc890); sun.intensity = 0.7;
    const k = ease(t / 2.2); camera.position.set(0, lerp(2.4, 2.2, k), lerp(14.5, 11.0, k)); camera.lookAt(0, 1.8, 0); camera.rotateZ(0.012); shakeCam(0.025 + (t > cue(7, 'boom') ? 0.08 * Math.exp(-(t - cue(7, 'boom')) * 4) : 0), t);
    return 12;
  }
});

// ============ 8: Stephen VI imprisoned ============
addScene({
  bg: 0x14121c, fog: [0x14121c, 8, 24],
  build(g) {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const b = mesh(box(1.5, 0.7, 0.3), [0x4a4a52, 0x555560, 0x3f3f48][(i + j) % 3], { parent: g, o: 0.015 }); b.position.set(-5.2 + i * 1.5 + (j % 2) * 0.75, 0.4 + j * 0.75, -3.4); }
    floorP(g, 0x2a2a30); const win = mesh(box(1.0, 1.4, 0.2), 0x0a0a14, { parent: g, o: 0.03 }); win.position.set(2.4, 3.8, -3.2); const mn = mesh(cyl(0.3, 0.05, 20), 0xf4f0d8, { parent: g, o: 0, mat: basic(0xf4f0d8) }); mn.rotation.x = PI / 2; mn.position.set(2.4, 3.9, -3.05);
    this.lamp = mesh(cyl(0.2, 0.3, 10), 0xffd37a, { parent: g, o: 0.02, mat: basic(0xffd37a) }); this.lamp.position.set(-2.2, 2.0, -2.6); this.pl = new THREE.PointLight(0xffb45a, 38, 12, 1.6); this.pl.position.set(-2.0, 2.2, -1.5); g.add(this.pl);
    this.s = hero({ body: 0x7a1e24, tie: 0xffd23f, mustache: true }, g); this.s.position.set(-0.3, -0.45, 0.6); const hay = mesh(box(2.4, 0.18, 1.6), 0xb89a4a, { parent: g, o: 0.02 }); hay.position.set(-0.3, 0.09, 0.4);
    this.bars = []; for (let i = 0; i < 9; i++) { const b = mesh(cyl(0.07, 8, 10), 0x2a2a30, { parent: g, o: 0.015 }); b.position.set(-4 + i * 1.0, 3.5, 2.6); this.bars.push(b); } mesh(box(10, 0.18, 0.2), 0x2a2a30, { parent: g, o: 0.015 }).position.set(0, 2.2, 2.6);
  },
  update(t) {
    const s = this.s, u = s.userData, K = cue(8, 'thud'); idle(s, t * 0.5, { bob: 0.3, sway: 0.2 }); u.hats.visible = false; u.legs.forEach(l => l.rotation.x = -1.4); u.arms[0].rotation.set(-0.6, 0, -0.4); u.arms[1].rotation.set(-0.6, 0, 0.4); u.head.rotation.x = 0.35; setMouth(s, 'frown'); s.userData.eyes.forEach(e => e.scale.y *= 0.5);
    const dim = clamp01((t - wordT(8, 'strangled') + 0.1) / 0.5); this.pl.intensity = (36 + 4 * Math.sin(t * 10)) * (1 - dim); this.lamp.visible = dim < 0.5; hemi.intensity = 0.4 * (1 - dim * 0.9); sun.intensity = 0.3; hemi.color.setHex(0x8a8ad0);
    const k = ease(t / 3.9); camera.position.set(lerp(0.6, 0.0, k), lerp(2.2, 1.7, k), lerp(11.5, 9.6, k)); camera.lookAt(-0.3, 1.4, 0); camera.rotateZ(0.012);
    this.black = clamp01((t - K) / 0.5);
    return 10;
  },
  fadeBlack() { return this.black || 0; }
});

// ============ 9: the Cadaver Synod ============
addScene({
  bg: 0x1c1228, fog: [0x1c1228, 14, 44],
  build(g) {
    plane(50, 18, 0x2a1a3a, g).position.set(0, 6, -5); floorP(g, 0x3a2a4a);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); cone.position.set(0, 5, -1.2); g.add(cone);
    this.th = throne(); this.th.position.set(0, 0, -1.4); g.add(this.th); this.f = corpse(g); this.f.position.set(0, 0.45, -1.1);
    const tex = canvasTex(1024, 420, (x, w, h) => { x.fillStyle = '#1d1230'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd23f'; x.lineWidth = 14; x.strokeRect(16, 16, w - 32, h - 32); x.fillStyle = '#fff3d0'; x.font = `900 120px ${FONT}`; x.textAlign = 'center'; x.fillText('THE', w / 2, 140); x.fillStyle = '#ffd23f'; x.font = `900 135px ${FONT}`; x.fillText('CADAVER SYNOD', w / 2, 300); });
    this.sign = new THREE.Group(); mesh(box(3.7, 1.5, 0.15), 0x2b2b35, { parent: this.sign, o: 0.02 }); texPlane(3.6, 1.42, tex, this.sign).position.z = 0.09; this.sign.position.set(0, 6.2, 0.6); g.add(this.sign);
  },
  update(t) {
    const D = cue(9, 'ding'), f = this.f; corpsePose(f, t, true); f.userData.head.rotation.z = 0.3 + Math.sin(t * 1.5) * 0.04; f.userData.hats.rotation.z = 0.0; f.userData.arms[1].rotation.set(-0.3, 0, 0.9 + Math.sin(t * 2) * 0.05);
    const p = back((t - D + 0.05) / 0.5); this.sign.scale.setScalar(Math.max(0.001, p)); this.sign.rotation.z = (1 - clamp01(p)) * 0.4 + Math.sin(t * 1.6) * 0.012; hemi.intensity = 0.7; hemi.color.setHex(0xd0b8ff);
    const k = ease(t / 4.6); camera.position.set(0, lerp(2.8, 3.2, k), lerp(14.5, 12.0, k)); camera.lookAt(0, lerp(3.0, 3.4, k), 0); camera.rotateZ(-0.01);
    return 12;
  }
});

// ================= overlays =================
const $ = id => document.getElementById(id);
const capEl = $('cap'), stampEl = $('stamp'), flashEl = $('flash'), badgeEl = $('badge'), bubEl = $('bubble'), fadeEl = $('fade');
const EMPH = /^(hated|corpse|897|exhumed|trial|dead|months|decomposing|throne|accused|deacon|verdict|guilty|stripped|fingers|tiber|outraged|imprisoned|strangled|cadaver|synod)/i;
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
  3: [['9 MONTHS DEAD', () => cue(3, 'ding') - 0.2, '#9aff7a'], ['ACCUSED!', () => wordT(3, 'accused'), '#ff5a4a']],
  5: [['GUILTY!', () => cue(5, 'gavel'), '#ff3a3a']],
  6: [['STRIPPED', () => wordT(6, 'stripped'), '#ffd23f'], ['SNIP! SNIP! SNIP!', () => cue(6, 'snip'), '#ff5a4a'], ['INTO THE TIBER', () => wordT(6, 'thrown'), '#7affff']],
  7: [['OUTRAGE!', () => wordT(7, 'outraged') - 0.1, '#ff5a4a']],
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
  if (si === 5) { const G = cue(5, 'gavel'); fl = Math.max(fl, lt < G ? 0 : Math.max(0, 1 - (lt - G) / 0.4) * 0.8); }
  if (si === 7) { const G = cue(7, 'boom'); fl = Math.max(fl, lt < G ? 0 : Math.max(0, 1 - (lt - G) / 0.5) * 0.5); }
  if (toEnd < 0.08 && si !== SCENES.length - 1 && si !== 8) fl = Math.max(fl, (1 - toEnd / 0.08) * 0.85);
  flashEl.style.opacity = Math.min(1, fl);
  const st = T.stamp; stampEl.textContent = st; stampEl.style.fontSize = Math.min(140, 900 / (Math.max(st.length, 4) * 0.8)) + 'px';
  stampEl.style.opacity = st && toEnd > 0.2 ? 1 : 0;
  stampEl.style.transform = `translateX(${(1 - ease((lt - 0.1) / 0.4)) * -700}px) rotate(-4deg) scale(${0.9 + 0.1 * back((lt - 0.1) / 0.4)})`;
  const bl = (BADGES[si] || []).filter(b => lt >= b[1]()).pop();
  if (bl) { badgeEl.style.opacity = toEnd > 0.2 ? 1 : 0; badgeEl.textContent = bl[0]; badgeEl.style.color = bl[2]; badgeEl.style.fontSize = (bl[0].length > 12 ? 84 : 120) + 'px'; badgeEl.style.transform = `scale(${0.5 + 0.5 * back((lt - bl[1]()) / 0.25)}) rotate(3deg)`; } else badgeEl.style.opacity = 0;
  if (si === 4 && S.bub && lt >= S.bub.at) { bubEl.textContent = S.bub.text; bubEl.style.opacity = toEnd > 0.15 ? 1 : 0; bubEl.style.transform = `scale(${0.4 + 0.6 * back((lt - S.bub.at) / 0.25)})`; } else bubEl.style.opacity = 0;
  let fd = si === SCENES.length - 1 ? clamp01(1 - (toEnd - 0.1) / 0.9) : 0; if (S.fadeBlack) fd = Math.max(fd, S.fadeBlack()); fadeEl.style.opacity = fd;
  caption(lt, si);
  composer.render();
};
window.TOTAL = TIMING.total;
window.ready = true;
