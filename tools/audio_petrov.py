"""Stanislav Petrov short: uses the supplied narration mp3 (audio/source/petrov_narration.mp3).
Word timing = narration speech segments (silence detection) + weighted word spread + snap to energy dips.
Adds a mysterious score and sfx cued to words -> audio/petrov_mix.wav, src/petrov.timing.json, out/petrov_captions.srt"""
import json, os, re, subprocess, numpy as np, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ROOT, 'audio/source/petrov_narration.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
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
assert len(segs) == 25, (len(segs), segs)
# phrase = (caption text, [segment indices])
PH = [
 ("One man received a warning that America had launched nuclear missiles.", [0]), ("He had minutes to decide whether it was real.", [1]),
 ("On September 26, 1983,", [2]), ("Soviet military officer Stanislav Petrov was on duty when his country's early-warning system suddenly detected incoming American nuclear missiles.", [3]),
 ("The computers reported", [4]), ("that five missiles were heading towards the Soviet Union.", [5]),
 ("According to protocol,", [6]), ("Petrov was supposed to report the attack immediately,", [7]), ("potentially triggering a devastating nuclear retaliation.", [8]),
 ("But something didn't feel right.", [9]),
 ("Why would America launch just five missiles in a first strike?", [10, 11]),
 ("Trusting his instincts over the computers,", [12]), ("Petrov reported the warning as a false alarm.", [13]),
 ("And he was right.", [14, 15]),
 ("The system had mistaken sunlight reflecting off clouds for incoming missiles.", [16]),
 ("If Petrov had followed protocol,", [17]), ("the world could have plunged into nuclear war.", [18]),
 ("His decision may have helped save millions of lives.", [19]),
 ("Yet for years,", [20]), ("his actions remained largely unknown.", [21]),
 ("Sometimes,", [22]), ("the person who saves the world isn't a soldier firing a weapon…", [23]), ("but one man choosing not to.", [24]),
]
SC = [
 dict(ph=[0, 1], stamp='', cues={'siren': 'warning'}),
 dict(ph=[2, 3], stamp='SEPT 26, 1983', cues={'siren': 'detected'}),
 dict(ph=[4, 5], stamp='', cues={'ding': 'five'}),
 dict(ph=[6, 7, 8], stamp='PROTOCOL', cues={'thud': 'retaliation'}),
 dict(ph=[9], stamp='', cues={'thud': 'something'}),
 dict(ph=[10], stamp='', cues={'ding': 'five'}),
 dict(ph=[11, 12], stamp='', cues={'ding': 'false'}),
 dict(ph=[13], stamp='', cues={'chime': 'right'}),
 dict(ph=[14], stamp='', cues={'ding': 'sunlight'}),
 dict(ph=[15, 16], stamp='WHAT IF?', cues={'boom': 'nuclear'}),
 dict(ph=[17], stamp='', cues={'chime': 'millions'}),
 dict(ph=[18, 19], stamp='', cues={'ding': 'unknown'}),
 dict(ph=[20, 21, 22], stamp='1939 – 2017', cues={'ding': 'but'}),
]
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
mids = [0] + [(segs[k][1] + segs[k + 1][0]) / 2 for k in (1, 3, 5, 8, 9, 11, 13, 15, 16, 18, 19, 21)]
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
# score: tense drone + minor-second pad + ticking through the crisis, hopeful major chords once the world is saved
hope_at = scenes[10]['start']
for c in range(int(total / 4.0) + 2):
  st = c * 4.0; n = int(5.4 * SR); x = np.arange(n) / SR; win = np.minimum(1, np.minimum(x / 1.4, (5.4 - x) / 1.4)) ** 2
  if st < hope_at - 1:
    ch = [38, 45, 50, 51][c % 4] if False else [50, 51, 57, 62]
    put(mus, sum(np.sin(2 * np.pi * mid(m) * x) + 0.4 * np.sin(2 * np.pi * mid(m) * 1.007 * x) for m in ch) * win / 4, st, 0.1); put(mus, np.sin(2 * np.pi * mid(26) * x) * win, st, 0.2)
    for k in range(4): nt = int(0.08 * SR); put(mus, np.diff(rng.standard_normal(nt), prepend=0) * env(nt, 0.015), st + k + 0.0, 0.05)
  else:
    ch = [[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]][c % 4]
    put(mus, sum(np.sin(2 * np.pi * mid(m) * x) + 0.5 * np.sin(2 * np.pi * mid(m) * 2 * x) for m in ch) * win / 4, st, 0.11)
    for j in range(4): n2 = int(1.6 * SR); x2 = np.arange(n2) / SR; m = ch[j % 4] + 24; put(mus, np.sin(2 * np.pi * mid(m) * x2) * env(n2, 0.5) * np.minimum(1, x2 / 0.004), st + j, 0.05)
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
def siren(at, dur=3.2):
  n = int(dur * SR); x = np.arange(n) / SR; f = 700 + 250 * np.sign(np.sin(2 * np.pi * 1.1 * x)) * 0 + 250 * np.sin(2 * np.pi * 1.1 * x)
  put(sfx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, x / 0.1) * np.minimum(1, (dur - x) / 0.5), at, 0.16)
def thud(at): n = int(0.7 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(90 * np.exp(-x * 8) + 38) / SR) * env(n, 0.25), at, 0.9); put(sfx, lp(rng.standard_normal(n), 30) * env(n, 0.12) * 3, at, 0.35)
def boom(at): n = int(1.8 * SR); x = np.arange(n) / SR; put(sfx, np.sin(2 * np.pi * np.cumsum(80 * np.exp(-x * 3) + 28) / SR) * env(n, 0.7), at, 0.9); put(sfx, lp(rng.standard_normal(n), 50) * env(n, 0.5) * 4, at, 0.5)
FN = {'ding': ding, 'chime': chime, 'siren': siren, 'thud': thud, 'boom': boom}
for s in scenes:
  for name, ct in s['cues'].items(): FN[name](s['start'] + ct)
  if s['stamp']: stamp_tick(s['start'] + 0.1)
for si in (2, 3, 4, 5):  # ticking clock + heartbeat
  s = scenes[si]; k = 0
  while k * 0.25 < s['dur'] - 0.2: tick(s['start'] + 0.2 + k * 0.5); (thud(s['start'] + 0.35 + k * 1.0) if k % 2 == 0 and si in (4, 5) else None); k += 1
for s in scenes[1:]: whoosh(s['start'] - 0.25)
venv = lp(np.abs(nar), 6000); duck = 1 - 0.55 * np.clip(venv * 18, 0, 1)
mix = nar + mus * duck + sfx * 0.8
mix = mix[:int(total * SR)]; fade = int(1.6 * SR); mix[-fade:] *= np.linspace(1, 0, fade); mix /= max(1, np.abs(mix).max() / 0.93)
os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True); os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
with wave.open(os.path.join(ROOT, 'audio', 'petrov_mix.wav'), 'w') as w:
  w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
json.dump({'total': round(total, 3), 'scenes': scenes}, open(os.path.join(ROOT, 'src', 'petrov.timing.json'), 'w'), indent=1)
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'
srt, i = [], 1
for s in scenes:
  ws = s['words']; k = 0
  while k < len(ws):
    grp = ws[k:k + 5]; nxt = ws[k + 5]['s'] if k + 5 < len(ws) else None
    srt.append(f"{i}\n{ts(s['start'] + grp[0]['s'])} --> {ts(s['start'] + nxt - 0.02 if nxt else s['start'] + s['dur'] - 0.4)}\n{' '.join(x['w'] for x in grp)}\n"); i += 1; k += 5
open(os.path.join(ROOT, 'out', 'petrov_captions.srt'), 'w').write('\n'.join(srt))
print('total', round(total, 2), [(s['start'], s['dur']) for s in scenes])
