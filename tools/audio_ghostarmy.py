"""Ghost Army short: uses the supplied narration mp3 (audio/source/ghost_army_narration.mp3).
Word timing = narration speech segments (silence detection) + weighted word spread + snap to energy dips.
Adds a mysterious score and sfx cued to words -> audio/ghostarmy_mix.wav, src/ghostarmy.timing.json, out/ghostarmy_captions.srt"""
import json, os, re, subprocess, numpy as np, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ROOT, 'audio/source/ghost_army_narration.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
orig = np.frombuffer(raw, np.float32).copy(); narr = orig / (max(1e-6, np.abs(orig).max()) / 0.9)
dur_n = len(narr) / SR
# ---- speech segments (RMS in 20 ms frames, bridge pauses < 160 ms) ----
hop = int(0.02 * SR); nf = len(narr) // hop
db = np.array([20 * np.log10(np.sqrt(np.mean(orig[i * hop:(i + 1) * hop] ** 2)) + 1e-7) for i in range(nf)])
sp = db > -45  # on the original (un-normalized) levels
segs, i = [], 0
while i < nf:
  if sp[i]:
    j = i
    while j < nf and (sp[j] or sp[j:j + 8].any()): j += 1
    segs.append((i * 0.02, j * 0.02)); i = j
  else: i += 1
assert len(segs) == 18, (len(segs), segs)
# phrase = (caption text, [segment indices])
PH = [
 ("What if I told you an entire army once went to war", [0]), ("using inflatable tanks, fake radio signals and giant speakers?", [1]),
 ("During World War II, the Allies created a top-secret unit known as the Ghost Army.", [2]),
 ("Officially called the 23rd Headquarters Special Troops,", [3]), ("this unusual unit had one mission:", [4]), ("trick the Nazis into believing", [5]), ("thousands of soldiers and tanks were somewhere they weren't.", [6]),
 ("They deployed inflatable tanks,", [7]), ("fake artillery, misleading radio transmissions and enormous speakers that blasted recordings of military vehicles and marching troops.", [8]),
 ("From a distance,", [9]), ("these illusions looked and sounded like a massive military force preparing to attack.", [10]),
 ("Their deception helped confuse German intelligence", [11]), ("and divert enemy forces away from real Allied operations.", [12]),
 ("Amazingly,", [13]), ("the Ghost Army consisted of artists, designers, sound engineers and radio specialists rather than traditional frontline soldiers.", [14]),
 ("Their secret operations remained classified for decades.", [15]),
 ("They didn't win battles with bullets or bombs.", [16]),
 ("They won them by making the enemy believe an entire army was coming.", [17]),
]
SC = [
 dict(ph=[0, 1], stamp='', cues={'pump': 'inflatable', 'ding': 'speakers'}),
 dict(ph=[2], stamp='WORLD WAR II', cues={'ding': 'ghost'}),
 dict(ph=[3, 4, 5, 6], stamp='TOP SECRET', cues={'ding': 'trick'}),
 dict(ph=[7, 8], stamp='', cues={'pump': 'inflatable', 'ding': 'artillery', 'beep': 'transmissions', 'blast': 'speakers'}),
 dict(ph=[9, 10], stamp='', cues={'blast': 'sounded'}),
 dict(ph=[11, 12], stamp='', cues={'ding': 'confuse'}),
 dict(ph=[13, 14], stamp='', cues={'ding': 'artists', 'thud': 'frontline'}),
 dict(ph=[15], stamp='', cues={'thud': 'classified'}),
 dict(ph=[16], stamp='', cues={'ding': 'bullets'}),
 dict(ph=[17], stamp='', cues={'ding': 'army'}),
]
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
mids = [0] + [(segs[k][1] + segs[k + 1][0]) / 2 for k in (1, 2, 6, 8, 10, 12, 14, 15, 16)]
total = dur_n + 0.6
def spread(text, idxs):
  ws = text.split(); wt = [len(re.sub(r'\W', '', w)) + 1.5 + (2.5 if w.endswith(',') else 0) for w in ws]
  ivs = [segs[k] for k in idxs]; T = sum(e - s for s, e in ivs); cum = np.concatenate([[0], np.cumsum(wt)]) / sum(wt); out = []
  for c in cum[:-1]:
    x = c * T
    for s, e in ivs:
      if x <= e - s + 1e-9: out.append(s + x); break
      x -= e - s
    else: out.append(ivs[-1][1])
  # snap to nearest energy dip (±80 ms) except the first word of each segment
  for n in range(1, len(out)):
    if any(abs(out[n] - s) < 0.05 for s, _ in ivs): continue
    f0 = int((out[n] - 0.08) / 0.02); f1 = int((out[n] + 0.08) / 0.02) + 1
    out[n] = (f0 + int(np.argmin(db[f0:f1]))) * 0.02 + 0.01
  for n in range(1, len(out)): out[n] = max(out[n], out[n - 1] + 0.07)
  return list(zip(ws, out))
scenes = []
for si, sc in enumerate(SC):
  a = mids[si]; b = mids[si + 1] if si + 1 < len(mids) else total; words = []
  for p in sc['ph']: words += [{'w': w, 's': round(t - a, 3)} for w, t in spread(PH[p][0], PH[p][1])]
  cues = {}
  for name, trig in sc['cues'].items():
    hit = next((x for x in words if norm(x['w']) == trig), None); assert hit, (name, trig); cues[name] = hit['s']
  scenes.append({'start': round(a, 3), 'dur': round(b - a, 3), 'stamp': sc['stamp'], 'words': words, 'cues': cues})
N = int(total * SR) + SR
nar = np.zeros(N, np.float32); nar[:len(narr)] = narr
rng = np.random.default_rng(21); mus = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(n, d): return np.exp(-np.arange(n) / SR / d)
def put(buf, sig, at, g=1.0):
  k = int(at * SR)
  if k >= N or k < 0: return
  e = min(N, k + len(sig)); buf[k:e] += sig[:e - k] * g
def lp(x, n): return np.convolve(x, np.ones(n) / n, 'same')
# score: playful marching band (snare + oompah bass + little brass-ish melody), major key, brighter at the end
BPM = 108; beat = 60 / BPM; b = 0; prog = [(48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (48, [60, 64, 67])]; mel = [72, 74, 76, 79, 76, 74, 72, 67]
while b * beat < total:
  at = b * beat; bar = (b // 4) % 4; root, ch = prog[bar]
  n = int(beat * 0.5 * SR); x = np.arange(n) / SR; f = mid(root + (0 if b % 4 in (0, 2) else 7))
  if b % 2 == 0: put(mus, lp(np.sign(np.sin(2 * np.pi * f * x)), 7) * env(n, 0.17), at, 0.2)
  else:
    nn = int(beat * 0.4 * SR); xx = np.arange(nn) / SR; put(mus, sum(np.sin(2 * np.pi * mid(c) * xx) + 0.5 * np.sin(2 * np.pi * mid(c) * 2 * xx) for c in ch) * env(nn, 0.12) * 0.07, at, 1.0)
  ns = int(0.07 * SR); put(mus, np.diff(rng.standard_normal(ns), prepend=0) * env(ns, 0.02), at, 0.14); put(mus, np.diff(rng.standard_normal(ns), prepend=0) * env(ns, 0.02), at + beat * 0.75, 0.08)
  nm = int(beat * 0.8 * SR); xm = np.arange(nm) / SR; m = mel[b % 8] + (0 if at < total - 12 else 0); put(mus, (np.sin(2 * np.pi * mid(m) * xm) + 0.35 * np.sin(2 * np.pi * mid(m) * 2 * xm) + 0.2 * np.sin(2 * np.pi * mid(m) * 3 * xm)) * env(nm, 0.25) * np.minimum(1, xm / 0.01), at, 0.045)
  b += 1
def ding(at): n = int(1.1 * SR); x = np.arange(n) / SR; put(sfx, (np.sin(2 * np.pi * 1175 * x) + 0.45 * np.sin(2 * np.pi * 2349 * x) + 0.2 * np.sin(2 * np.pi * 3520 * x)) * env(n, 0.35), at, 0.2)
def chime(at):
  for k, m in enumerate([81, 86, 90, 93]): n = int(1.2 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * mid(m) * x) * env(n, 0.4), at + k * 0.09, 0.1)
def bubbles(at, dur=7.5):
  for _ in range(int(dur * 9)):
    n = int(0.09 * SR); x = np.arange(n) / SR; f0 = 500 + rng.random() * 700
    put(sfx, np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f0 * 1.7, n)) / SR) * env(n, 0.03), at + rng.random() * dur, 0.07)
  n = int(dur * SR); put(sfx, lp(rng.standard_normal(n), 60) * 2, at, 0.06)
def tick(at): n = int(0.04 * SR); put(sfx, np.diff(rng.standard_normal(n), prepend=0) * env(n, 0.006), at, 0.16)
def whoosh(at): n = int(0.45 * SR); put(sfx, lp(rng.standard_normal(n), 22) * np.hanning(n), at, 0.45)
def stamp_tick(at): n = int(.1 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.linspace(700, 280, n) * x) * env(n, .03), at, 0.16)
def pump(at):
  for k in range(5):
    n = int(0.28 * SR); x = np.arange(n) / SR; put(sfx, lp(rng.standard_normal(n), 10) * np.sin(np.pi * np.clip(x / 0.28, 0, 1)) * 3, at + k * 0.3, 0.32 + 0.03 * k)
  n = int(0.5 * SR); put(sfx, np.sin(2 * np.pi * np.cumsum(np.linspace(220, 660, n)) / SR) * np.hanning(n), at + 1.5, 0.08)
def beep(at):
  for k, d in enumerate([0.08, 0.08, 0.2, 0.08, 0.2, 0.08]):
    n = int(d * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * 900 * x) * np.minimum(1, (d - x) / 0.01) * 0.9, at + sum([0.08, 0.08, 0.2, 0.08, 0.2, 0.08][:k]) * 1.6 + k * 0.05, 0.14)
def blast(at):
  n = int(1.6 * SR); x = np.arange(n) / SR
  for k in range(6): m = int(0.2 * SR); put(sfx, np.sin(2 * np.pi * np.cumsum(110 * np.exp(-np.arange(m) / SR * 12) + 50) / SR) * env(m, 0.1), at + k * 0.27, 0.55); put(sfx, np.diff(rng.standard_normal(m), prepend=0) * env(m, 0.04), at + k * 0.27 + 0.13, 0.25)
  put(sfx, lp(rng.standard_normal(n), 9) * np.sin(np.pi * np.clip(x / 1.6, 0, 1)) * 3, at, 0.3)
def thud(at): n = int(0.7 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(90 * np.exp(-x * 8) + 38) / SR) * env(n, 0.25), at, 0.95); put(sfx, lp(rng.standard_normal(n), 30) * env(n, 0.12) * 3, at, 0.4)
FN = {'ding': ding, 'chime': chime, 'pump': pump, 'beep': beep, 'blast': blast, 'thud': thud}
for s in scenes:
  for name, ct in s['cues'].items(): FN[name](s['start'] + ct)
  if s['stamp']: stamp_tick(s['start'] + 0.1)
for si in ():  # ticking
  s = scenes[si]; k = 0
  while k * 0.25 < s['dur'] - 0.2: tick(s['start'] + 0.2 + k * 0.25 + (0.012 if k % 2 else 0)); k += 1
for s in scenes[1:]: whoosh(s['start'] - 0.25)
venv = lp(np.abs(nar), 6000); duck = 1 - 0.55 * np.clip(venv * 18, 0, 1)
mix = nar + mus * duck + sfx * 0.8
mix = mix[:int(total * SR)]; fade = int(1.6 * SR); mix[-fade:] *= np.linspace(1, 0, fade); mix /= max(1, np.abs(mix).max() / 0.93)
os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True); os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
with wave.open(os.path.join(ROOT, 'audio', 'ghostarmy_mix.wav'), 'w') as w:
  w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
json.dump({'total': round(total, 3), 'scenes': scenes}, open(os.path.join(ROOT, 'src', 'ghostarmy.timing.json'), 'w'), indent=1)
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'
srt, i = [], 1
for s in scenes:
  ws = s['words']; k = 0
  while k < len(ws):
    grp = ws[k:k + 5]; nxt = ws[k + 5]['s'] if k + 5 < len(ws) else None
    srt.append(f"{i}\n{ts(s['start'] + grp[0]['s'])} --> {ts(s['start'] + nxt - 0.02 if nxt else s['start'] + s['dur'] - 0.4)}\n{' '.join(x['w'] for x in grp)}\n"); i += 1; k += 5
open(os.path.join(ROOT, 'out', 'ghostarmy_captions.srt'), 'w').write('\n'.join(srt))
print('total', round(total, 2), [(s['start'], s['dur']) for s in scenes])
