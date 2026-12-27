# mezcla_voz.py 1 2 …  → junta voz + música (la música baja mientras se habla) y pega el audio a los dos tamaños
import sys,os,glob,json,re,subprocess,numpy as np,wave; from scipy import signal as sg
D=os.path.dirname(os.path.abspath(__file__)); V9=D+'/..'; SR=48000; sys.path.insert(0,D); from guion import G
NOM={1:'1-papel',2:'2-puerto',3:'3-plano',4:'4-8bits',5:'5-tipografia',6:'6-cine',7:'7-ia',8:'8-libreta',9:'9-neon'}
# bajada de música (dB), ambiente
E={1:(9,.05),2:(8,.07),3:(8,.05),4:(9,.03),5:(9,.02),6:(8,.20),7:(8,.08),8:(9,.03),9:(9,.12)}
def lee(f,ch): 
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True,check=True).stdout; return np.frombuffer(r,'<f4').reshape(-1,ch).astype(float)
def filt(x,t,f,o=2): return sg.sosfilt(sg.butter(o,f,t,fs=SR,output='sos'),x,axis=0)
def recorta(x):
    n=int(.01*SR); e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')); a=np.where(e>e.max()*.022)[0]; i,j=max(0,a[0]-int(.02*SR)),min(len(x),a[-1]+int(.07*SR)); x=x[i:j].copy(); k=int(.008*SR); x[:k]*=np.linspace(0,1,k); k=int(.05*SR); x[-k:]*=np.linspace(1,0,k); return x
def aprieta(x,sobra):   # recorta silencios internos (deja 0.09 s) antes de acelerar nada
    n=int(.02*SR); e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')); q=e<e.max()*.045; d=np.diff(np.r_[0,q.astype(int),0]); h=[(a,b) for a,b in zip(np.where(d==1)[0],np.where(d==-1)[0]) if a>0 and b<len(x) and b-a>.13*SR]; tot=sum(b-a-.09*SR for a,b in h)
    if not h or sobra<=0: return x
    f=min(1.,sobra*SR/tot); k=int(.004*SR); y=x[:h[0][0]]; 
    for i,(a,b) in enumerate(h):
        c=int((b-a)-((b-a)-.09*SR)*f); m=c//2; g=np.r_[x[a:a+m],x[b-(c-m):b]]; g[max(0,m-k):m]*=np.linspace(1,0,min(k,m)); g[m:m+k]*=np.linspace(0,1,len(g[m:m+k])); y=np.r_[y,g,x[b:h[i+1][0] if i+1<len(h) else len(x)]]
    return y
def activo(x): n=int(.03*SR); e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')); return np.sqrt((x[e>e.max()*.12]**2).mean())
def comp(x,um=.16,ra=3.):   # compresor suave
    e=np.sqrt(filt(x**2,'low',14,1).clip(1e-9)); g=np.where(e>um,(e/um)**(1/ra-1),1.); return x*g
def cola(x,seg,amt,sem=3):   # reverberación por ruido que decae
    r=np.random.default_rng(sem); n=int(seg*SR); h=r.standard_normal((n,2))*np.exp(-np.arange(n)/SR*6.9/seg)[:,None]; h=filt(filt(h,'low',5200),'high',260); h/=np.sqrt((h**2).sum(0)); d=int(.018*SR); y=np.stack([sg.fftconvolve(x,h[:,c]) for c in(0,1)],1); y=np.concatenate([np.zeros((d,2)),y])[:len(x)]; return y*amt
def ambiente(v,n,amt): 
    y=np.stack([v,v],1)
    if n==4: # altavoz de maquinita
        q=filt(filt(v,'high',380),'low',5200); q=np.round(q*48)/48; y=np.stack([v*.35+q*.85]*2,1)
    if n==9: # eco de radio, a tiempo con la música
        d=int(.45*SR); e=np.zeros((len(v),2)); 
        for k in(1,2,3): e[d*k:,k%2]+=v[:-d*k]*.26**k*1.6
        y+=filt(e,'low',3600)
    if n==6: v2=v+filt(v,'low',170)*.5; y=np.stack([v2,v2],1)
    return y+cola(v,{6:2.6,9:1.5,7:1.3,2:1.0}.get(n,.55),amt)
def elige(n,i):
    j=json.load(open(D+'/elegidos.json')) if os.path.exists(D+'/elegidos.json') else {}
    return D+'/seg/'+j.get(f'{n}-{i}',f'{n}-{i}a.wav')
def hace(n):
    m=lee(f'{V9}/audio/{NOM[n]}.wav',2); L=len(m); v=np.zeros(L+SR*3); act=np.zeros(L); inf=[]
    for i,(a,z,t,_) in enumerate(G[n]):
        if t is None: continue
        f=elige(n,i); x=recorta(lee(f,1)[:,0]); tope=z-a; x=aprieta(x,len(x)/SR-tope); dur=len(x)/SR; k=1.
        if dur>tope:
            k=dur/tope; tmp=f'{D}/seg/t-{n}-{i}.wav'; w=wave.open(tmp,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.clip(-1,1)*32767).astype('<i2').tobytes()); w.close(); r=subprocess.run(['ffmpeg','-v','error','-i',tmp,'-af',f'rubberband=tempo={k:.4f}:formant=preserved:pitchq=quality','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True)
            if r.returncode: r=subprocess.run(['ffmpeg','-v','error','-i',tmp,'-af',f'atempo={k:.4f}','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True)
            x=recorta(np.frombuffer(r.stdout,'<f4').astype(float)); os.remove(tmp)
        x=filt(x,'high',85); x=x/activo(x)*.17; x=comp(x); x+=filt(x,'high',3200,1)*.22; x=x/activo(x)*.17
        p=int(a*SR); v[p:p+len(x)]+=x; act[max(0,p-int(.10*SR)):min(L,p+len(x)+int(.10*SR))]=1; inf.append(f'{i}:{a:.2f}-{a+len(x)/SR:.2f}'+(f' ×{k:.2f}' if k>1.005 else ''))
    v=v[:L]; dB,amt=E[n]; g=np.zeros(L); 
    # rampas: baja en 0.09 s, sube en 0.4 s
    b=sg.resample_poly(act,1,48); y=np.zeros(len(b)); c=0.
    for q in range(len(b)): c+=(b[q]-c)*(1/45. if b[q]>c else 1/190.); y[q]=c
    g=np.interp(np.arange(L),np.arange(len(y))*48,y); gm=10**(-dB*g/20); gx=10**(-4.*g/20)
    med=filt(filt(m,'high',900,1),'low',4200,1); mus=(m-med)*gm[:,None]+med*(gm*gx)[:,None]
    y=ambiente(v,n,amt); s=mus*.92+y; k=int(.05*SR); s[-k:]*=np.linspace(1,0,k)[:,None]
    z=act>0; rel=20*np.log10(np.sqrt((y[z]**2).mean())/np.sqrt((mus[z]**2).mean()))
    pk=np.abs(s).max(); s=np.tanh(s/pk*1.1)/np.tanh(1.1)*.89; o=f'{D}/final/{NOM[n]}'; w=wave.open(o+'-c.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((s*32767).astype('<i2').tobytes()); w.close()
    e=subprocess.run(['ffmpeg','-hide_banner','-i',o+'-c.wav','-af','loudnorm=I=-14:TP=-1.6:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; q=json.loads(re.search(r'\{[^{}]*\}\s*$',e)[0])
    subprocess.run(['ffmpeg','-v','error','-y','-i',o+'-c.wav','-af',f"loudnorm=I=-14:TP=-1.6:LRA=11:measured_I={q['input_i']}:measured_TP={q['input_tp']}:measured_LRA={q['input_lra']}:measured_thresh={q['input_thresh']}:offset={q['target_offset']}:linear=true,aresample=48000",o+'.wav'],check=True); os.remove(o+'-c.wav')
    print(f'{NOM[n]}  voz sobre música {rel:+.1f} dB  '+' | '.join(inf),flush=True)
    for f in glob.glob(f'{V9}/entrega/{n} *.mp4'):
        b=os.path.basename(f).replace(' (',' con voz ('); subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-i',o+'.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',f'{D}/final/{b}'],check=True)
for n in map(int,sys.argv[1:]): hace(n)
