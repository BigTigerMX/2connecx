"""Motor de música y mezcla: instrumentos reales (FluidR3 GM, licencia MIT) + sintetizador propio + efectos de Mixkit (uso comercial libre)."""
import numpy as np, subprocess, struct, os, hashlib, wave
from scipy import signal as sg
SR=44100; D=os.path.dirname(os.path.abspath(__file__)); os.makedirs(D+'/audio/tmp',exist_ok=True)
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
SFXD=__import__('os').environ.get('SFXD','sfx/')
rng=np.random.default_rng(7)
NOM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def n(s):
    if isinstance(s,(int,float)): return s
    p=NOM[s[0]]; i=1
    while s[i] in '#b': p+=1 if s[i]=='#' else -1; i+=1
    return p+12*(int(s[i:])+1)
hz=lambda m:440*2**((np.asarray(n(m) if isinstance(m,str) else m)-69)/12)
def env(N,a,d,s,r,g):  # g = segundos con la tecla abajo
    t=np.arange(N)/SR; e=np.where(t<a,t/max(a,1e-4),np.where(t<a+d,1-(1-s)*(t-a)/max(d,1e-4),s)); x=np.interp(g,t,e) if N else 0
    return np.where(t<g,e,x*np.exp(-(t-g)/max(r,1e-4)*4))
class Pista:
    def __init__(s,dur): s.x=np.zeros((int(dur*SR)+SR*3,2)); s.dur=dur
    def pon(s,y,t,v=1,pan=0):
        i=int(round(t*SR)); y=np.asarray(y); 
        if y.ndim==1: y=np.stack([y*np.cos((pan+1)*np.pi/4)*1.414,y*np.sin((pan+1)*np.pi/4)*1.414],1)
        if i<0: y=y[-i:]; i=0
        m=min(len(y),len(s.x)-i)
        if m>0: s.x[i:i+m]+=y[:m]*v
        return s
    def fil(s,tipo,f,o=2): s.x=sg.sosfilt(sg.butter(o,f,tipo,fs=SR,output='sos'),s.x,axis=0); return s
    def por(s,k): s.x=s.x*k; return s
    def rev(s,mez=.2,cola=1.6,osc=5000,pre=.015): s.x=s.x*(1-mez*.35)+reverb(s.x,cola,osc,pre)*mez; return s
    def eco(s,seg,fb=.35,mez=.3,veces=5):
        o=s.x.copy(); k=int(seg*SR); 
        for i in range(1,veces+1):
            y=np.zeros_like(o); y[k*i:]=o[:-k*i]*fb**(i-1); s.x+= (y if i%2 else y[:,::-1])*mez
        return s
    def comp(s,um=.25,rat=4,g=1.0):
        e=np.abs(s.x).max(1); e=sg.sosfilt(sg.butter(1,18,'low',fs=SR,output='sos'),e); k=np.where(e>um,(um*(e/um)**(1/rat))/np.maximum(e,1e-6),1); s.x=s.x*k[:,None]*g; return s
    def bombeo(s,ts,prof=.75,rec=.28):
        k=np.ones(len(s.x)); t=np.arange(int(rec*SR))/SR; c=1-prof*(1-t/rec)**1.6
        for x in ts:
            i=int(x*SR); m=min(len(c),len(k)-i)
            if m>0: k[i:i+m]=np.minimum(k[i:i+m],c[:m])
        s.x*=k[:,None]; return s
    def corte(s,a,z,f=.01): 
        t=np.arange(len(s.x))/SR; s.x*=(np.clip((a-t)/f,0,1)+np.clip((t-z)/f,0,1)).clip(0,1)[:,None]; return s
_ir={}
def reverb(x,cola,osc,pre):
    k=(cola,osc,pre)
    if k not in _ir:
        N=int(cola*1.3*SR); t=np.arange(N)/SR; r=np.random.default_rng(3).standard_normal((N,2))*np.exp(-t*6.9/cola)[:,None]; r=sg.sosfilt(sg.butter(2,[180,osc],'band',fs=SR,output='sos'),r,axis=0); r=np.concatenate([np.zeros((int(pre*SR),2)),r]); _ir[k]=r/np.sqrt((r**2).sum(0))
    return sg.fftconvolve(x,_ir[k],axes=0)[:len(x)]
# ---------- instrumentos reales por MIDI
def _var(v):
    b=[v&127]; v>>=7
    while v: b.append((v&127)|128); v>>=7
    return bytes(reversed(b))
def midi(notas,prog,bpm,dur,canal=0,vol=110,ctrl=()):
    """notas: (pulso, duración en pulsos, nota(s), fuerza)"""
    ev=[(0,bytes([0xC0|canal,prog])),(0,bytes([0xB0|canal,7,vol])),(0,bytes([0xB0|canal,91,0])),(0,bytes([0xB0|canal,93,0]))]+[(int(b*480),bytes([0xB0|canal,c,v])) for b,c,v in ctrl]
    for b,d,q,v in notas:
        for m in (q if isinstance(q,(list,tuple)) else [q]): m=int(n(m)); ev+= [(int(max(0,b)*480),bytes([0x90|canal,m,int(min(127,v))])),(int((max(0,b)+d)*480),bytes([0x80|canal,m,0]))]
    ev.sort(key=lambda e:(e[0],e[1][0]&0xF0!=0x80)); tr=b'\0\xff\x51\x03'+struct.pack('>I',int(6e7/bpm))[1:]; u=0
    for t,b in ev: tr+=_var(t-u)+b; u=t
    tr+=b'\0\xff\x2f\0'; m=b'MThd'+struct.pack('>IHHH',6,0,1,480)+b'MTrk'+struct.pack('>I',len(tr))+tr
    f=D+'/audio/tmp/'+hashlib.md5(m).hexdigest()[:12]
    if not os.path.exists(f+'.wav'):
        open(f+'.mid','wb').write(m); subprocess.run(['fluidsynth','-ni','-q','-g','0.7','-R','0','-C','0','-r',str(SR),'-O','s16','-F',f+'.wav',SF,f+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    w=wave.open(f+'.wav'); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768; p=Pista(dur); p.pon(x.copy(),0); return p
# ---------- sintetizador
def osc(f,N,tipo,fase=0):
    t=np.arange(N)/SR; p=(f*t+fase)%1 if np.isscalar(f) else (np.cumsum(f)/SR+fase)%1
    if tipo=='sen': return np.sin(2*np.pi*p)
    if tipo=='tri': return 4*np.abs(p-.5)-1
    ff=np.asarray(f); dt=ff/SR
    def blep(p):
        y=np.zeros_like(p); a=p<dt; z=p>1-dt; q=np.broadcast_to(dt,p.shape); y[a]=2*p[a]/q[a]-(p[a]/q[a])**2-1; w=(p[z]-1)/q[z]; y[z]=w*w+2*w+1; return y
    if tipo=='saw': return 2*p-1-blep(p)
    d=float(tipo[2:] or .5) if tipo.startswith('sq') else .5; q=(p+1-d)%1
    return (np.where(p<d,1.,-1.)+blep(p)-blep(q))-(2*d-1)
def filtro(y,f,q=.8,tipo='low'):  # filtro que se mueve: por bloques con estado
    if np.isscalar(f): return sg.sosfilt(sg.butter(2,min(f,SR*.45),tipo,fs=SR,output='sos'),y)
    o=np.zeros_like(y); zi=np.zeros(2); B=128
    for i in range(0,len(y),B):
        w=2*np.pi*min(max(f[i],30),SR*.42)/SR; al=np.sin(w)/(2*q); c=np.cos(w); a0=1+al; b=np.array([(1-c)/2,1-c,(1-c)/2])/a0; a=np.array([1,-2*c/a0,(1-al)/a0]); o[i:i+B],zi=sg.lfilter(b,a,y[i:i+B],zi=zi)
    return o
def nota(m,g,tipo='saw',a=.005,d=.2,s=.6,r=.2,uni=1,des=.12,cut=None,cenv=0,cd=.2,q=.8,vib=0):
    N=int((g+r*1.2)*SR); f=float(hz(m)); t=np.arange(N)/SR; y=np.zeros((N,2))
    for i in range(uni):
        k=0 if uni==1 else (i/(uni-1)*2-1); ff=f*2**(k*des/12); 
        if vib: ff=ff*2**(vib*np.sin(2*np.pi*5.3*t)*np.clip((t-.18)*4,0,1)/12)
        w=osc(ff,N,tipo,h01(i*7.3+m if not isinstance(m,str) else i*7.3)); y[:,0]+=w*np.cos((k*.8+1)*np.pi/4); y[:,1]+=w*np.sin((k*.8+1)*np.pi/4)
    y*=1.2/np.sqrt(uni)
    if cut: c=cut+cenv*np.exp(-t/cd) if cenv else cut; y=np.stack([filtro(y[:,0],c,q),filtro(y[:,1],c,q)],1)
    return y*env(N,a,d,s,r,g)[:,None]
h01=lambda x:(np.sin(x*12.9898)*43758.5453)%1
def bombo(f0=150,f1=48,cae=.045,d=.32,click=.3):
    N=int(d*1.6*SR); t=np.arange(N)/SR; f=f1+(f0-f1)*np.exp(-t/cae); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/d*3.2); y+=click*rng.standard_normal(N)*np.exp(-t/.004); return np.tanh(y*1.4)
def tarola(d=.2,tono=190,br=5000,cu=.5):
    N=int(d*2*SR); t=np.arange(N)/SR; r=sg.sosfilt(sg.butter(2,[900,br+5000],'band',fs=SR,output='sos'),rng.standard_normal(N)); return (r*np.exp(-t/d*3)+cu*np.sin(2*np.pi*tono*t)*np.exp(-t/.05))*.8
def platillo(d=.05,f=7500):
    N=int(d*5*SR); t=np.arange(N)/SR; return sg.sosfilt(sg.butter(3,f,'high',fs=SR,output='sos'),rng.standard_normal(N))*np.exp(-t/d*1.6)*.7
def palma(d=.16):
    N=int(.4*SR); t=np.arange(N)/SR; e=sum(np.where(t>=k,np.exp(-(t-k)/(.008 if i<3 else d/3)),0) for i,k in enumerate((0,.011,.022,.031))); return sg.sosfilt(sg.butter(2,[900,5200],'band',fs=SR,output='sos'),rng.standard_normal(N))*e*.9
def maraca(d=.05): return platillo(d,6000)
def subida(d,a=300,b=9000): 
    N=int(d*SR); t=np.arange(N)/N; return filtro(rng.standard_normal(N),a*(b/a)**t,1.4)*t**2*.7
_sx={}
def fx(nombre):
    if nombre not in _sx:
        r=subprocess.run(['ffmpeg','-v','error','-i',SFXD+nombre+'.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout; x=np.frombuffer(r,'<f4').reshape(-1,2).astype(float); m=np.abs(x).max(); _sx[nombre]=x/m if m else x
    return _sx[nombre]
def efectos(dur,lista):
    """(nombre, t, volumen[, 'pico'|'ini'][, máximo de segundos])  · con 'pico' el golpe cae justo en t"""
    p=Pista(dur)
    for e in lista:
        x=fx(e[0]); v=e[2]; al=e[3] if len(e)>3 else 'ini'; mx=e[4] if len(e)>4 else None; w=np.abs(x).max(1); q=int(np.argmax(w)); u=int(np.argmax(w>.04))
        if mx: x=x[:u+int(mx*SR)].copy(); k=min(len(x),int(.12*SR)); x[-k:]*=np.linspace(1,0,k)[:,None]
        p.pon(x,e[1]-(q if al=='pico' else u)/SR,v)
    return p
def mezcla(nombre,dur,pistas,fin=.6,lufs=-14):
    x=sum(p.x for p in pistas)[:int(dur*SR)].copy(); k=int(fin*SR); x[-k:]*=np.linspace(1,0,k)[:,None]**1.5; x=sg.sosfilt(sg.butter(2,28,'high',fs=SR,output='sos'),x,axis=0); m=np.abs(x).max(); x=np.tanh(x/m*1.25)/np.tanh(1.25)*.9
    f=D+f'/audio/{nombre}'; w=wave.open(f+'-crudo.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    j=subprocess.run(['ffmpeg','-hide_banner','-i',f+'-crudo.wav','-af',f'loudnorm=I={lufs}:TP=-1.2:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; import json,re; o=json.loads(re.search(r'\{[^{}]*\}\s*$',j)[0])
    subprocess.run(['ffmpeg','-v','error','-y','-i',f+'-crudo.wav','-af',f"loudnorm=I={lufs}:TP=-1.2:LRA=11:measured_I={o['input_i']}:measured_TP={o['input_tp']}:measured_LRA={o['input_lra']}:measured_thresh={o['input_thresh']}:offset={o['target_offset']}:linear=true,aresample=48000",f+'.wav'],check=True); os.remove(f+'-crudo.wav'); print(nombre,dur,'s','LUFS de entrada',o['input_i'],'LRA',o['input_lra'])
# ---------- armonía
AC={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'m9':[0,3,7,10,14],'maj9':[0,4,7,11,14],'9':[0,4,7,10,14],'sus4':[0,5,7],'sus2':[0,2,7],'6':[0,4,7,9],'dim':[0,3,6],'5':[0,7,12],'m6':[0,3,7,9]}
def ac(s,oct=4,inv=0):
    r=s[0]+(s[1] if len(s)>1 and s[1] in '#b' else ''); t=s[len(r):]; b=n(r+str(oct)); v=[b+x for x in AC[t]]
    for _ in range(inv): v=v[1:]+[v[0]+12]
    return v
