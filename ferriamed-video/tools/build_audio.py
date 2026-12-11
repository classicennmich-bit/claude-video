"""Builds the three audio layers (voice-over, music, sfx) as separate WAV stems.
Voice-over lines are cut from the ElevenLabs take and placed on the scene timeline."""
import numpy as np, subprocess, wave, os
SR=48000; DUR=45.0; N=int(SR*DUR)
here=os.path.dirname(os.path.abspath(__file__)); pub=os.path.join(here,'..','public','audio')
def load(path):
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).astype(np.float64)
def save(name,x):
    x=np.clip(x,-1,1); s=(np.stack([x,x],1)*32767).astype('<i2')
    with wave.open(os.path.join(pub,name),'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(s.tobytes())
# (source start, source end, timeline position) — see src/timeline.ts
VO=[(0.0,3.45,0.8),(3.45,6.70,5.0),(6.70,12.52,12.8),(12.52,17.52,18.8),
    (17.52,20.68,24.4),(20.68,25.90,27.7),(25.90,30.10,33.3),(30.10,32.99,39.6)]
src=load(os.path.join(pub,'vo_full.mp3')); vo=np.zeros(N)
for a,b,t in VO:
    seg=src[int(a*SR):int(b*SR)].copy(); f=int(.03*SR)
    seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    i=int(t*SR); vo[i:i+len(seg)]+=seg
save('vo.wav',vo*0.95)
t=np.arange(N)/SR; rng=np.random.default_rng(7)
# music: slow warm pad, D major-ish chords, soft pluck motif
def note(m): return 440*2**((m-69)/12)
chords=[[50,57,62,66],[47,54,59,62],[43,50,55,59],[45,52,57,61]]
mus=np.zeros(N); cl=DUR/8
for k in range(8):
    c=chords[k%4]; s=int(k*cl*SR); e=min(N,int((k+1)*cl*SR+2*SR)); tt=t[s:e]-k*cl
    env=np.minimum(1,tt/1.8)*np.exp(-np.maximum(0,tt-cl)/0.9)
    for m in c:
        f=note(m); v=sum(np.sin(2*np.pi*f*d*tt+np.sin(2*np.pi*.2*tt))/(j+1) for j,d in enumerate([1,1.003,2]))
        mus[s:e]+=v*env*0.035
for k in range(int(DUR/0.75)):  # glassy pluck
    st=k*0.75
    if st<2 or rng.random()<.45: continue
    m=[74,76,78,81,83][rng.integers(5)]; s=int(st*SR); L=int(2*SR); tt=np.arange(min(L,N-s))/SR
    mus[s:s+len(tt)]+=np.sin(2*np.pi*note(m)*tt)*np.exp(-tt*2.5)*0.025
mus*=np.clip((DUR-t)/3,0,1)*np.clip(t/1.5,0,1)
# duck under voice
envv=np.convolve(np.abs(vo),np.ones(4800)/4800,'same'); duck=1-0.45*np.clip(envv*12,0,1)
save('music.wav',mus*duck)
# sfx: whooshes at transitions, soft ticks for UI, organic bubbles in microscope scenes
sfx=np.zeros(N)
def whoosh(at,l=1.4,g=.22):
    s=int(at*SR); n=int(l*SR); w=rng.standard_normal(n); x=np.zeros(n)
    tt=np.arange(n)/n; a=np.exp(-((tt-.6)/.22)**2)
    # sweeping one-pole lowpass
    y=0
    for i in range(n):
        c=.02+.25*tt[i]; y+=c*(w[i]-y); x[i]=y
    sfx[s:s+n]+=x*a*g*4
def tick(at,f=2400,g=.08):
    s=int(at*SR); n=int(.08*SR); tt=np.arange(n)/SR; sfx[s:s+n]+=np.sin(2*np.pi*f*tt)*np.exp(-tt*80)*g
for at in [4.9,12.3,23.6,30.6,37.8]: whoosh(at)
for at in [8.2,9.0,9.8,14.0,26.0,26.6,27.2,31.6,32.8,34.0,35.2,40.5]: tick(at)
for k in range(60):
    at=6+rng.random()*17; s=int(at*SR); n=int(.12*SR); tt=np.arange(n)/SR
    f=300+rng.random()*500; sfx[s:s+n]+=np.sin(2*np.pi*f*tt*(1+tt*3))*np.exp(-tt*40)*0.03
save('sfx.wav',sfx)
print('ok')
