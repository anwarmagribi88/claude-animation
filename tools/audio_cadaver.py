"""Cadaver Synod short: uses the supplied narration mp3 (audio/source/cadaver_synod_narration.mp3).
Word timing = narration speech segments (silence detection) + weighted word spread + snap to energy dips.
Adds a mysterious score and sfx cued to words -> audio/cadaver_mix.wav, src/cadaver.timing.json, out/cadaver_captions.srt"""
import json, os, re, subprocess, numpy as np, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ROOT, 'audio/source/cadaver_synod_narration.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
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
assert len(segs) == 20, (len(segs), segs)
# phrase = (caption text, [segment indices])
PH = [
 ("Imagine being so hated that even after you die,", [0]), ("your enemies dig up your corpse and put you on trial.", [1]),
 ("In 897 AD,", [2]), ("Pope Stephen VI ordered the body of his predecessor,", [3]), ("Pope Formosus,", [4]), ("exhumed from his tomb and brought into a courtroom.", [5]),
 ("But this wasn't an ordinary trial.", [6]),
 ("Formosus had been dead for nine months,", [7]), ("yet his decomposing corpse was dressed in papal robes,", [8]), ("seated on a throne,", [9]), ("and accused of illegally holding the papacy.", [10]),
 ("A deacon was even forced to speak on behalf of the dead pope.", [11]),
 ("The verdict?", [12]), ("Guilty.", [13]),
 ("Stephen stripped the corpse of its sacred garments,", [14]), ("cut off three fingers used for blessings,", [15]), ("and ordered the body thrown into the Tiber River.", [16]),
 ("But the public was outraged.", [17]),
 ("Stephen VI was eventually imprisoned and strangled to death.", [18]),
 ("History remembers this bizarre spectacle as the Cadaver Synod", [19]),
]
SC = [
 dict(ph=[0, 1], stamp='', cues={'thud': 'corpse'}),
 dict(ph=[2, 3, 4, 5], stamp='897 AD', cues={'thud': 'exhumed'}),
 dict(ph=[6], stamp='', cues={'gavel': 'trial'}),
 dict(ph=[7, 8, 9, 10], stamp='', cues={'ding': 'months', 'chime': 'dressed'}),
 dict(ph=[11], stamp='', cues={'ding': 'deacon'}),
 dict(ph=[12, 13], stamp='', cues={'gavel': 'guilty'}),
 dict(ph=[14, 15, 16], stamp='', cues={'whoosh': 'stripped', 'snip': 'three', 'splash': 'tiber'}),
 dict(ph=[17], stamp='', cues={'boom': 'outraged'}),
 dict(ph=[18], stamp='IMPRISONED', cues={'ding': 'imprisoned', 'thud': 'strangled'}),
 dict(ph=[19], stamp='897 AD', cues={'ding': 'cadaver'}),
]
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
mids = [0] + [(segs[k][1] + segs[k + 1][0]) / 2 for k in (1, 5, 6, 10, 11, 13, 16, 17, 18)]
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
# gothic score: organ chords (Dm - Bb - Gm - A), low drone, tolling bell, pizzicato ticks
prog = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]; CH = 4.0
for c in range(int(total / CH) + 2):
  st = c * CH; n = int((CH + 1.2) * SR); x = np.arange(n) / SR; win = np.minimum(1, np.minimum(x / 0.6, (CH + 1.2 - x) / 1.0)) ** 2
  org = sum(np.sin(2 * np.pi * mid(m) * x) + 0.6 * np.sin(2 * np.pi * mid(m) * 2 * x) + 0.35 * np.sin(2 * np.pi * mid(m) * 3 * x) + 0.2 * np.sin(2 * np.pi * mid(m) * 4 * x) for m in prog[c % 4])
  put(mus, org * win / 5, st, 0.1); put(mus, np.sin(2 * np.pi * mid(prog[c % 4][0] - 24) * x) * win, st, 0.18)
  nb = int(3.0 * SR); xb = np.arange(nb) / SR; put(mus, (np.sin(2 * np.pi * mid(50 - 12) * xb) + 0.5 * np.sin(2 * np.pi * mid(50 - 12) * 2.4 * xb)) * env(nb, 1.1) * np.minimum(1, xb / 0.003), st, 0.09)
  for j in range(4):
    nt = int(0.18 * SR); xt = np.arange(nt) / SR; m = prog[c % 4][(j * 2) % 4] + 12; put(mus, np.sin(2 * np.pi * mid(m) * xt) * env(nt, 0.06), st + j * 1.0 + 0.5, 0.05)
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
def thud(at): n = int(0.7 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(90 * np.exp(-x * 8) + 38) / SR) * env(n, 0.25), at, 0.95); put(sfx, lp(rng.standard_normal(n), 30) * env(n, 0.12) * 3, at, 0.4)
def gavel(at):
  for k in (0, 0.22):
    n = int(0.25 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(260 * np.exp(-x * 25) + 90) / SR) * env(n, 0.05), at + k, 0.95); put(sfx, rng.standard_normal(600) * env(600, 0.004), at + k, 0.5)
def snip(at):
  for k in range(3):
    n = int(0.12 * SR); put(sfx, np.diff(rng.standard_normal(n), prepend=0) * env(n, 0.02) * np.minimum(1, np.arange(n) / 30), at + k * 0.45, 0.55)
    x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * 2600 * x) * env(n, 0.02), at + k * 0.45 + 0.01, 0.2)
def splash(at): n = int(1.2 * SR); put(sfx, lp(rng.standard_normal(n), 14) * env(n, 0.3) * 5, at, 0.7); put(sfx, np.sin(2 * np.pi * np.cumsum(220 * np.exp(-np.arange(n) / SR * 8) + 60) / SR) * env(n, 0.2), at, 0.4)
def boom(at): n = int(1.6 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(80 * np.exp(-x * 3) + 28) / SR) * env(n, 0.6), at, 0.9); put(sfx, lp(rng.standard_normal(n), 50) * env(n, 0.5) * 4, at, 0.5)
FN = {'ding': ding, 'chime': chime, 'thud': thud, 'gavel': gavel, 'snip': snip, 'splash': splash, 'boom': boom, 'whoosh': whoosh}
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
with wave.open(os.path.join(ROOT, 'audio', 'cadaver_mix.wav'), 'w') as w:
  w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
json.dump({'total': round(total, 3), 'scenes': scenes}, open(os.path.join(ROOT, 'src', 'cadaver.timing.json'), 'w'), indent=1)
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'
srt, i = [], 1
for s in scenes:
  ws = s['words']; k = 0
  while k < len(ws):
    grp = ws[k:k + 5]; nxt = ws[k + 5]['s'] if k + 5 < len(ws) else None
    srt.append(f"{i}\n{ts(s['start'] + grp[0]['s'])} --> {ts(s['start'] + nxt - 0.02 if nxt else s['start'] + s['dur'] - 0.4)}\n{' '.join(x['w'] for x in grp)}\n"); i += 1; k += 5
open(os.path.join(ROOT, 'out', 'cadaver_captions.srt'), 'w').write('\n'.join(srt))
print('total', round(total, 2), [(s['start'], s['dur']) for s in scenes])
