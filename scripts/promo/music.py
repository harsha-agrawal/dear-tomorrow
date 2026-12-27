"""Synthesise a soft ambient pad (no samples, no copyrighted music). Usage: python music.py out.wav [seconds]"""
import sys, numpy as np, wave
out = sys.argv[1]; dur = float(sys.argv[2]) if len(sys.argv) > 2 else 62
sr = 44100; n = int(sr*dur); t = np.arange(n)/sr
rng = np.random.default_rng(7)
def hz(m): return 440*2**((m-69)/12)
chords = [[48,55,59,64],[45,52,57,60],[41,48,52,57],[43,50,55,59]]  # Cmaj7 Am7 Fmaj7 G
seg = 8.0
mix = np.zeros(n)
for i in range(int(dur//seg)+1):
    ch = chords[i % 4]; s0 = i*seg
    for m in ch:
        for det in (-0.12, 0.0, 0.12):
            f = hz(m)*2**(det/12)
            idx = (t >= s0-2) & (t < s0+seg+2)
            tt = t[idx]-s0
            env = np.clip((tt+2)/3.5, 0, 1)*np.clip((seg+2-tt)/3.5, 0, 1)
            tone = np.sin(2*np.pi*f*t[idx]) + 0.3*np.sin(2*np.pi*2*f*t[idx])
            mix[idx] += 0.05*env*tone
# sparkle: sparse high plucks
for k in range(int(dur/2.6)):
    s0 = 3+k*2.6+rng.uniform(-.4,.4)
    m = rng.choice([72,76,79,81,84])
    idx = (t >= s0) & (t < s0+3)
    tt = t[idx]-s0
    mix[idx] += 0.035*np.exp(-tt*1.8)*np.sin(2*np.pi*hz(m)*t[idx])
# gentle tremolo, fades, simple delay
mix *= 0.9+0.1*np.sin(2*np.pi*0.12*t)
d = int(0.42*sr); mix[d:] += 0.35*mix[:-d]
mix *= np.clip(t/3,0,1)*np.clip((dur-t)/4,0,1)
mix = mix/np.abs(mix).max()*0.6
st = np.stack([mix, np.roll(mix,int(0.012*sr))],1)
with wave.open(out,'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((st*32767).astype('<i2').tobytes())
