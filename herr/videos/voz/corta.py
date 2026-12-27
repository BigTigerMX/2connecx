# corta.py 6 7 …  → transcribe cada guion grabado de corrido (pas/Nx.wav) y lo corta en sus frases (seg2/N-i.wav)
import sys,re,os,unicodedata,difflib,numpy as np,soundfile as sf,scipy.signal as sg; sys.path.insert(0,'.'); from guion import G; from faster_whisper import WhisperModel
wh=WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=3)
def lim(s):
    s=''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn'); s=re.sub(r'[^a-z0-9 ]','',s); return s.replace('ce','se').replace('ci','si').replace('z','s').replace('oracol','oracle').replace('iunix','unix').replace('2conex','two conex').replace('nn','n').replace('ck','k')
for a in sys.argv[1:]:
    n=int(a[0]); x,sr=sf.read(f'pas/{a if len(a)>1 else a+"a"}.wav'); s,_=wh.transcribe(sg.resample_poly(x,16000,sr).astype('float32'),language='es',word_timestamps=True,beam_size=5); w=[k for q in s for k in q.words]
    print(f"\n{a} {len(x)/sr:.1f}s:",' '.join(k.word.strip() for k in w)); h=[lim(k.word) for k in w]; E=[(i,p) for i,q in enumerate(G[n]) for p in lim(q[2]).split()]
    # alineación palabra a palabra (programación dinámica)
    A,B=len(E),len(h); C=np.full((A+1,B+1),1e9); C[0,:]=np.arange(B+1)*.7; C[:,0]=np.arange(A+1)*.7; T={}
    for i in range(1,A+1):
        for j in range(1,B+1):
            d=1-difflib.SequenceMatcher(None,E[i-1][1],h[j-1]).ratio(); o=[(C[i-1,j-1]+d,0),(C[i-1,j]+.7,1),(C[i,j-1]+.7,2)]; C[i,j],T[i,j]=min(o)
    i,j=A,B; m={}
    while i and j:
        t=T[i,j]
        if t==0: m[i-1]=j-1; i-=1; j-=1
        elif t==1: i-=1
        else: j-=1
    ini=[]; 
    for f in range(len(G[n])): c=[m[k] for k,(q,_) in enumerate(E) if q==f and k in m]; ini.append(min(c) if c else None)
    u=int(.02*sr); e=np.sqrt(np.convolve(x**2,np.ones(u)/u,'same')); cor=[0]
    for f in range(1,len(ini)):
        j=ini[f]; a1=max(cor[-1]+int(.1*sr),int((w[j-1].end-.15)*sr)); b1=int((w[j].start+.12)*sr); b1=max(b1,a1+int(.06*sr)); cor.append(a1+int(np.argmin(e[a1:b1])))
    cor.append(len(x))
    for f in range(len(ini)): sf.write(f'seg2/{n}-{f}.wav',x[cor[f]:cor[f+1]],sr); fin=(ini[f+1] if f+1<len(ini) else len(w)); print(f"   {f} {(cor[f+1]-cor[f])/sr:.2f}s  «{' '.join(k.word.strip() for k in w[ini[f]:fin])}»")
