import sys
from son import *
def papel():   # ukulele, xilófono, contrabajo y palmas · 112
    D=18.0; B=112; b=60/B; ch=['C','Am','F','G','C','Am','F','C']; gt=[];xy=[];cb=[];
    for i,c in enumerate(ch):
        v=ac(c,4,1 if c in('F','G') else 0)+[n(c[0]+'5')]; v=sorted(v)
        for k,(p,ab,f) in enumerate([(0,1,96),(1,1,78),(1.5,0,62),(2.5,0,70),(3,1,86),(3.5,0,64)]):
            if i==7 and k>0: break
            for j,m in enumerate(v if ab else v[::-1]): gt.append((i*4+p+j*.028,(.55 if i<7 else 4),m,f-j*3))
        r=n(c[0]+'2'); q=r+7
        cb+= [(i*4,.9,r+12 if r<36 else r,100)]+([(i*4+2,.9,q if q<48 else q-12,88),(i*4+3.5,.4,r+(12 if r<36 else 0),70)] if i<7 else [])
    mel=[(4,.5,'E5'),(4.5,.5,'G5'),(5,1,'C6'),(6.5,.5,'B5'),(7,1,'A5'), (8,.5,'A5'),(8.5,.5,'C6'),(9,1,'F6'),(10.5,.5,'E6'),(11,1,'C6'), (12,.5,'B5'),(12.5,.5,'D6'),(13,1,'G6'),(14.5,.5,'F6'),(15,1,'D6'), (16,.5,'E6'),(16.5,.5,'D6'),(17,.5,'C6'),(17.5,.5,'G5'),(18,1,'C6'),(19,.5,'E6'),(19.5,.5,'G6'), (20,.5,'E6'),(20.5,.5,'C6'),(21,1,'A5'),(22.5,.5,'B5'),(23,1,'C6'), (24,.5,'A5'),(24.5,.5,'C6'),(25,.5,'F6'),(25.5,.5,'A6'),(26,.5,'G6'),(26.5,.5,'F6'),(27,.5,'D6'),(27.5,.5,'B5'), (28,.5,'C6'),(28.5,.5,'E6'),(29,.5,'G6'),(29.5,2,'C7')]
    xy=[(p,d,m,92+(8 if p%4==0 else 0)) for p,d,m in mel]
    G=midi(gt,24,B,D,vol=105).rev(.12,.7).por(.85); X=midi(xy,13,B,D).rev(.22,1.1).por(.62); X2=midi([(p,d,m,60) for p,d,m,_ in xy],9,B,D).rev(.3,1.4).por(.3); K=midi(cb,32,B,D).fil('low',2200).por(1.25)
    P=Pista(D)
    for i in range(28*2):
        P.pon(maraca(.035 if i%2 else .05),i*b/2,.16 if i%2 else .24,.35)
    for i in range(2,7):
        for p in(1,3): P.pon(palma(),(i*4+p)*b,.5,-.1)
    for i in range(1,7): P.pon(bombo(120,60,.03,.18,.1),i*4*b,.5); P.pon(bombo(120,60,.03,.18,.1),(i*4+2)*b,.38)
    S=efectos(D,[('paper/paper-page-turn',.05,.5),('paper/paper-slide',2.1*b,.4),('paper/paper-move-quick',4*b,.45),('paper/paper-wind-blow',8*b,.5),('paper/paper-page-turn-big',15.8*b,.45),('paper/paper-scissors-cut',17*b,.32,'ini',.5),('paper/paper-move-quick',18.4*b,.4),('paper/paper-move-quick',20.4*b,.4),('paper/paper-page-turn',23.7*b,.5),('paper/paper-slide',26*b,.35),('light/sparkle-touch',28*b,.35)])
    mezcla('1-papel',D,[G,X,X2,K,P.rev(.08,.5),S.por(.75)],1.2)
def puerto():   # lofi: piano eléctrico, bajo, batería con swing y aguja de vinilo · 84
    D=17.8; B=84; b=60/B; ch=[('Fmaj7',3),('Em7',3),('Dm9',3),('Cmaj9',3),('Fmaj7',3),('Cmaj9',3)]; rh=[];bj=[];gt=[]
    for i,(c,o) in enumerate(ch):
        v=ac(c,o+1)[1:]+([] if len(ac(c,4))>4 else [ac(c,o+1)[0]+14]); last=i==5
        for j,m in enumerate(v): rh+=[(i*4+j*.03,1.4 if not last else 5,m,72-j*3)]+([(i*4+1.66+j*.02,.8,m,54),(i*4+2.5+j*.02,1.3,m,62)] if not last else [])
        r=n(c[0]+'2')-(12 if c[0] in 'FE' and n(c[0]+'2')>41 else 0); r=r if r>=28 else r+12
        bj+=[(i*4,1.5,r,100)]+([(i*4+1.66,.3,r+12,70),(i*4+2.5,.9,r+7,88),(i*4+3.66,.3,r+(5 if i%2 else 2),70)] if not last else [])
    gt=[(4.66,.4,'G5'),(5,.9,'E5'),(6.66,.4,'D5'),(7,1,'B4'),(8.66,.4,'C5'),(9,.5,'D5'),(9.66,.4,'F5'),(10,1.4,'E5'),(12.66,.4,'E5'),(13,.5,'G5'),(13.66,.4,'A5'),(14,1.4,'G5'),(16.66,.4,'A5'),(17,.5,'C6'),(17.66,.4,'A5'),(18,1,'G5'),(19,.8,'E5'),(20,3,'D5')]
    R=midi(rh,4,B,D).fil('low',3200).rev(.22,1.5,3500).por(1.0); t=np.arange(len(R.x))/SR; R.x*=(1+.16*np.sin(2*np.pi*4.2*t))[:,None]
    K=midi(bj,33,B,D).fil('low',900).comp(.2,3,1.5).por(1.3); G=midi([(p,d,m,74) for p,d,m in gt],26,B,D).fil('low',3800).eco(b*.75,.4,.25,4).rev(.25,1.4).por(.6)
    P=Pista(D); ks=[]
    for i in range(5):
        for p in ([0,2.5] if i%2==0 else [0,1.66,2.5]): ks.append((i*4+p)*b); P.pon(bombo(110,46,.04,.26,.15),(i*4+p)*b,.95)
        for p in (1,3): P.pon(tarola(.17,175,3600,.45),(i*4+p)*b+.012,.5); 
        for p in range(8): P.pon(platillo(.03 if p%2 else .045,6500),(i*4+p/2+(.16 if p%2 else 0))*b,.13 if p%2 else .2,.25)
        P.pon(tarola(.05,220,4200,.1),(i*4+3.66)*b,.1)
    P.fil('low',7000).comp(.3,3,1.2).rev(.07,.5)
    N=int(D*SR); r=np.random.default_rng(5); cr=np.zeros(N); idx=r.integers(0,N,int(D*16)); cr[idx]=r.random(len(idx))**4*r.choice([-1,1],len(idx)); cr=sg.sosfilt(sg.butter(2,[1200,7000],'band',fs=SR,output='sos'),cr)*2.4+sg.sosfilt(sg.butter(1,[300,3000],'band',fs=SR,output='sos'),r.standard_normal(N))*.006
    V=Pista(D).pon(cr,0,.55)
    S=efectos(D,[('film/vinyl-needle-drop',0,.35,'ini',1.2),('mech/mech-tech-movement',4*b,.22),('mech/metal-drop-scifi-small',6.9*b,.26,'pico'),('mech/gear-lock-metallic',10*b,.22,'pico'),('transition/wind-swoosh-short',11.6*b,.22),('mech/metal-drop-scifi-small',14*b,.18,'pico'),('transition/air-woosh-deep',19.2*b,.2),('fluid/water-splash',.8,.07,'ini',2)])
    mezcla('2-puerto',D,[R.bombeo(ks,.35,.3),K,G,P,V,S],1.6)
def plano():   # piano minimalista, cuerdas y reloj · 96
    D=17.8; B=96; b=60/B; ch=['Am','F','C','G','Am','F','C']; pi=[];pz=[];ce=[];iz=[]
    pat=[0,1,2,3,2,1,2,1]
    for i,c in enumerate(ch):
        v=ac(c,4,{'Am':0,'F':1,'C':1,'G':0}[c]); v=v+[v[0]+12]; r=n(c[0]+'2')
        if i==6: pi+=[(24+j*.12,4,m,84-j*4) for j,m in enumerate(v+[v[1]+12,v[2]+12])]; iz+=[(24,4,r,92),(24,4,r-12,86)]; ce+=[(24,4,r+12,80)]; continue
        for k in range(16): pi.append((i*4+k*.25,.3,v[pat[k%8]]+(12 if i>=3 and k%8 in(3,) else 0),(74 if k%4 else 92)+i*2))
        iz+=[(i*4,3.9,r,88),(i*4+2,1.9,r+7,64)]
        if i>=1: pz+=[(i*4+p,.3,v[(p*2)%3|0]+12 if isinstance(p,int) else v[1]+12,86) for p in (0,1,2,3)]+[(i*4+p+.5,.3,v[2]+12,60) for p in(1,3)]
        if i>=2: ce+=[(i*4,3.95,r+12,70+i*5),(i*4,3.95,r+19,58+i*5)]
    me=[(8,2,'E5'),(10,1,'G5'),(11,1,'C6'),(12,3,'B5'),(15,1,'D6'),(16,2,'C6'),(18,1,'E6'),(19,1,'A6'),(20,3,'A6'),(23,1,'G6'),(24,4,'G6')]
    P=midi(pi,0,B,D).rev(.28,2.0,5000).por(1.0); I=midi(iz,0,B,D).rev(.2,2).por(1.1); Z=midi(pz,45,B,D).rev(.3,1.6).por(.95); Ce=midi(ce,48,B,D,ctrl=[(0,11,100)]).rev(.35,2.4).por(.62); M=midi([(p,d,m,70) for p,d,m in me],48,B,D).rev(.4,2.6).por(.5)
    T=Pista(D); 
    for i in range(24*2): T.pon(platillo(.012,5200)*(1 if i%2==0 else .6),i*b/2,.2,.5 if i%2 else -.5)
    for i in range(3,6): T.pon(bombo(90,42,.05,.5,.05),i*4*b,.55); T.pon(bombo(90,42,.05,.5,.05),(i*4+2.5)*b,.3)
    S=efectos(D,[('text/pencil-write-short',.1,.42),('text/chalk-line',4*b,.2),('text/pencil-write-short',6*b,.36),('text/marker-pen-line',8*b,.22),('text/pencil-write-short',12*b,.33),('text/pencil-write-short',14*b,.3),('data/data-scan',16*b,.2),('text/marker-pen-line',18*b,.2),('transition/sweep-digital' if 0 else 'data/sweep-digital',20*b,.2),('mech/lock-quick',24*b,.35,'pico')])
    mezcla('3-plano',D,[P,I,Z,Ce,M,T.rev(.2,1),S.rev(.1,.8)],1.8)
def bits():   # chiptune · 150
    D=17.8; B=150; b=.4; L=Pista(D);A=Pista(D);Bj=Pista(D);P=Pista(D)
    sq=lambda m,g,d='sq.5',v=1,r=.02,vib=0:nota(n(m),g,d,.002,.06,.7,r,vib=vib)*v
    def tri(m,g): return np.round(nota(n(m),g,'tri',.001,.01,1,.01)*7)/7
    def rd(d,f=1,v=1):
        N=int(d*SR); k=max(1,int(4*f)); r=np.repeat(rng.choice([-1.,1.],N//k+1),k)[:N]; return r*np.exp(-np.arange(N)/SR/d*4)*v
    def base(t0,ch,mel,flo=True):
        for i,c in enumerate(ch):
            v=ac(c,4); r=n(c[0]+(c[1] if len(c)>1 and c[1] in '#b' else '')+'2')
            for k in range(16): A.pon(sq(v[k%3]+12,.085,'sq.25'),t0+(i*4+k*.25)*b,.1,.45 if k%2 else -.45)
            for k in range(8): Bj.pon(tri(r+(12 if k%2 else 0),.17),t0+(i*4+k*.5)*b,.36)
            for k in range(4):
                P.pon(bombo(200,60,.02,.12,.1) if k%2==0 else rd(.13,1.2),t0+(i*4+k)*b,.5 if k%2==0 else .22)
                P.pon(rd(.03,.5),t0+(i*4+k+.5)*b,.12)
        for p,d,m in mel: L.pon(sq(m,d*b*.88,'sq.5',vib=.18 if d>=1 else 0),t0+p*b,.2)
    # pantalla de inicio
    for i,m in enumerate(['C5','E5','G5','C6']): L.pon(sq(m,.09),.05+i*.1,.2)
    L.pon(sq('C6',.05),1.2,.22);L.pon(sq('G6',.25),1.26,.22)
    base(1.6,['C','G','Am'],[(0,.5,'G5'),(.5,.5,'E5'),(1,.5,'C5'),(1.5,.5,'E5'),(2,.5,'G5'),(2.5,.5,'C6'),(3,1,'B5'),(4,.5,'A5'),(4.5,.5,'B5'),(5,.5,'D6'),(5.5,.5,'B5'),(6,1,'G5'),(7,.5,'D5'),(7.5,.5,'G5'),(8,.5,'A5'),(8.5,.5,'C6'),(9,.5,'E6'),(9.5,.5,'C6'),(10,.5,'A5'),(10.5,.5,'B5'),(11,1,'C6')])
    for t in (2.6,3.8,5.0): N=int(.22*SR); f=np.linspace(260,760,N); L.pon(osc(f,N,'sq.5')*np.linspace(1,.2,N),t,.12)   # saltos
    t0=6.4; P.pon(rd(.7,6),t0,.55); N=int(.6*SR); L.pon(osc(np.linspace(700,60,N),N,'sq.5')*np.linspace(1,.3,N),t0,.25)
    for i,(m,d) in enumerate([('B4',.18),('F5',.18),('F5',.3),('F5',.2),('E5',.2),('D5',.2),('C5',.45)]): L.pon(sq(m,d*.9),7.02+[0,.16,.34,.5,.62,.74,.88][i]*.95,.2); Bj.pon(tri(n(m)-24,d*.8),7.02+[0,.16,.34,.5,.62,.74,.88][i]*.95,.3)
    for i in range(3): L.pon(sq('A4',.07),8.3+i*.36,.2)
    for i,m in enumerate(['C5','E5','G5','C6','E6','G6','C7']): L.pon(sq(m,.05),9.32+i*.04,.2)
    base(9.6,['F','G','C'],[(0,.5,'A5'),(.5,.5,'C6'),(1,1,'F6'),(2,.5,'E6'),(2.5,.5,'D6'),(3,1,'C6'),(4,.5,'B5'),(4.5,.5,'D6'),(5,1,'G6'),(6,.5,'F6'),(6.5,.5,'E6'),(7,1,'D6'),(8,.5,'E6'),(8.5,.5,'G6'),(9,.5,'C7'),(9.5,.5,'G6'),(10,.5,'E6'),(10.5,.5,'F6'),(11,.5,'F#6'),(11.5,.5,'G6')])
    for i in range(12): 
        t=10.0+i*.4; L.pon(sq('B6',.06,'sq.25'),t,.1,.3); L.pon(sq('E7',.16,'sq.25'),t+.06,.1,.3)   # monedas
    f0=14.4
    for p,d,v in [(0,.33,['C5','E5','G5']),(.34,.33,['C5','E5','G5']),(.67,.33,['C5','E5','G5']),(1,1,['C5','E5','G5']),(2,.9,['Ab4','C5','Eb5']),(3,.9,['Bb4','D5','F5']),(4,3,['C5','E5','G5','C6'])]:
        for j,m in enumerate(v): L.pon(sq(m,d*b*.9,'sq.5' if j else 'sq.25',vib=.2 if d>2 else 0,r=.05 if d<2 else .5),f0+p*b,.12,(j-1)*.3)
        Bj.pon(tri(n(v[0])-24,d*b*.9),f0+p*b,.36); P.pon(rd(.12,1.2),f0+p*b,.2)
    P.pon(rd(.8,2),f0+4*b,.25)
    mezcla('4-8bits',D,[L,A,Bj,P],.7)
def tipo():   # house · 124
    D=14.2; B=124; b=60/B; P=Pista(D);Hh=Pista(D);Bj=Pista(D);Ac=Pista(D);ks=[]
    pg=['Cm9','Cm9','Abmaj7','Bb6','Cm9','Abmaj7','Bb6']
    for i in range(28):
        if 12<=i<16 and i!=12: 
            continue   # corte: deja sola la palabra
        t=i*b; ks.append(t); P.pon(bombo(165,47,.04,.3,.45),t,1.05)
        if i%2: P.pon(palma(.18),t,.62); P.pon(tarola(.1,200,5200,.15),t,.18)
        Hh.pon(platillo(.09,8000),t+b/2,.34,.15)
        for k in(.25,.75): Hh.pon(platillo(.02,9000),t+k*b,.12,-.3)
    for k in range(8): P.pon(tarola(.07,210,5200,.3),(14+k*.25)*b,.14+.05*k)
    for i,c in enumerate(pg):
        r=n(c[0]+(c[1] if c[1] in '#b' else '')+'1'); r=r if r>=30 else r+12
        for p,o in [(.5,0),(1.25,0),(1.5,12),(2.5,0),(3.25,7),(3.5,12)]:
            if i==3: continue
            Bj.pon(nota(r+o,.16*1.1,'saw',.003,.12,.4,.05,cut=240,cenv=1500,cd=.07,q=1.6),(i*4+p)*b,.62); Bj.pon(nota(r+o,.16,'sen',.003,.1,.8,.04),(i*4+p)*b,.5)
        v=ac(c,4)
        for p,d in [(0,.3),(.75,.2),(1.5,.35),(2.75,.2),(3.25,.4)]:
            if i==3 and p>0: continue
            Ac.pon(sum(np.pad(q,((0,max(0,int(.9*SR)-len(q))),(0,0)))[:int(.9*SR)] for q in [nota(m,d*b*1.1,'saw',.003,.18,.35,.14,uni=3,des=.14,cut=900,cenv=4200,cd=.12) for m in v]),(i*4+p)*b,.2)
    pn=midi([((i*4+p),.3,ac(c,5),96) for i,c in enumerate(pg) if i in(1,2,4,5,6) for p in(0,.75,1.5,2.75,3.25)],1,B,D).rev(.15,.9).por(.55)
    Ac.eco(b*.75,.35,.22,3).rev(.18,1.2).bombeo(ks,.7,.26); Bj.comp(.35,3,1.1).bombeo(ks,.55,.2); pn.bombeo(ks,.5,.24)
    P.pon(subida(2*b,400,11000),14*b,.35); P.pon(platillo(.7,5000),16*b,.4); P.pon(platillo(.7,5000),0,.28); P.pon(bombo(165,40,.05,.8,.4),28*b,1.1); P.pon(platillo(.9,4500),28*b,.4)
    fi=Pista(D); fi.pon(sum(nota(m,.5,'saw',.003,.3,.4,.5,uni=5,cut=1200,cenv=5000,cd=.3)[:int(1.0*SR)] for m in ac('Cm9',4)),28*b,.16); fi.rev(.35,1.6)
    S=efectos(D,[('transition/swoosh-quick',7.7*b,.22,'pico'),('transition/transition-snap',11.9*b,.25,'pico'),('transition/whoosh-fast',19.8*b,.22,'pico')])
    mezcla('5-tipografia',D,[P,Hh.fil('high',5000),Bj,Ac,pn,fi,S],.5,-13)
def cine():   # orquesta de tráiler · 72
    D=17.4; B=72; b=60/B; lo=[];cn=[];tr_=[];pi=[]; ch=['Dm','Bb','F','C','D5']
    for i,c in enumerate(ch):
        r=n(c[0]+(c[1] if c[1:2] in('b','#') else '')+'2'); r=r if r<46 else r-12; f=62+i*13
        lo+=[(i*4,4.05 if i<4 else 5,[r,r+12],f)]; 
        v=ac(c if c!='D5' else 'D',4); cn+=[(i*4,4.05 if i<4 else 5,[x for x in v],52+i*14)] if i else []
        if i>=2: tr_+=[(i*4+p,d,[r+12,r+19,r+24] if i<4 else [r+12,r+19,r+24,r+28],78+i*10) for p,d in ([(0,2.8),(3,.9)] if i<4 else [(0,5)])]
        if i<4:
            for k in range(8): lo.append((i*4+k*.5,.3,r+12+(0 if k%4 else 0),58+i*13+(12 if k%4==0 else 0))) if i>=1 else None
    pi=[(0,2,'A5',70),(2,1,'D6',74),(3,1,'C6',68),(4,3,'Bb5',72),(7,1,'A5',66),(8,2,'C6',76),(10,1,'F6',80),(11,1,'E6',76),(12,3,'E6',84),(15,1,'G6',88),(16,4,'F#6',92),(16,4,'D6',92),(16,4,'A6',80)]
    Lo=midi([x for x in lo if x],48,B,D).fil('low',4200).rev(.35,2.8,4000).por(1.15); Cn=midi(cn,49,B,D).rev(.4,3.2).por(.8); Tb=midi(tr_,60,B,D).rev(.4,3).por(.85); Tt=midi([(p,d,q[-2:],v-6) for p,d,q,v in tr_ if p>=12],61,B,D).rev(.35,2.6).por(.55); Pi=midi(pi,0,B,D).eco(b*.75,.35,.25,3).rev(.5,3.4).por(.95); Co=midi([(12,4.05,ac('C',4,1),88),(16,5,ac('D',4,1)+[n('D5')],100)],52,B,D).rev(.45,3.4).por(.6)
    T=Pista(D)
    def taiko(v=1): return (np.pad(bombo(95,44,.06,.75,.12),(0,0))+0)*v
    for p,v in [(4,.7),(8,.85),(10.5,.4),(11,.5),(11.5,.6),(12,1),(13.5,.5),(14,.6),(14.5,.5),(15,.7),(15.33,.75),(15.66,.85),(16,1.25)]: T.pon(taiko(),p*b,v); T.pon(tarola(.12,90,1800,.6),p*b,v*.25)
    T.rev(.4,2.6,2500)
    U=Pista(D).pon(subida(3.4,180,7000),16*b-3.4,.35).rev(.3,2)
    s=Pista(D).pon(osc(np.linspace(62,34,int(2.6*SR)),int(2.6*SR),'sen')*np.exp(-np.arange(int(2.6*SR))/SR/1.0),16*b,.9)
    S=efectos(D,[('impact/impact-deep-whoosh',4*b,.35,'pico'),('scifi/tech-hum-futuristic',.2,.16,'ini',5),('impact/impact-cine-big',16*b,.6,'pico'),('light/shimmer-sparkle-sweep',16.6*b,.18),('transition/air-woosh-deep',7.8*b,.22,'pico'),('transition/air-woosh-deep',11.9*b,.25,'pico')])
    mezcla('6-cine',D,[Lo,Cn,Tb,Tt,Pi,Co,T,U,s,S],1.6,-15)
def ia():   # electrónica melódica · 108
    D=18.4; B=108; b=60/B; Ar=Pista(D);Pd=Pista(D);Bj=Pista(D);P=Pista(D);ks=[]; ch=['Am9' if 0 else 'Am7','Fmaj7','C','G','Am7','Fmaj7','C','G']
    for i,c in enumerate(ch):
        v=ac(c,4); r=n(c[0]+'2'); r=r if r<43 else r-12; w=v+[v[0]+12,v[1]+12]
        cut=500+i*420
        for k in range(16):
            m=w[[0,2,4,1,3,2,4,3][k%8]%len(w)]+(12 if k%16 in(6,13) else 0); Ar.pon(nota(m,.09,'saw',.002,.1,.25,.09,uni=2,des=.1,cut=cut,cenv=cut*2.6,cd=.08,q=1.3),(i*4+k*.25)*b,.3,.5*np.sin(k*1.7))
        for m in [x-12 for x in v]+[v[1],v[2]]: Pd.pon(nota(m,4*b,'saw',.5,.5,.85,.8,uni=5,des=.16,cut=700+i*160),i*4*b,.085)
        if i>=2:
            for k in range(8):
                if k%2==1 or i>=4: Bj.pon(nota(r,.2,'saw',.004,.12,.5,.06,cut=170,cenv=700,cd=.09,q=1.4)+0,(i*4+k*.5)*b,.42); Bj.pon(nota(r,.22,'sen',.004,.1,.9,.05),(i*4+k*.5)*b,.42)
        if i>=2 :
            for k in range(4):
                if i==7 and k>1: continue
                t=(i*4+k)*b; ks.append(t); P.pon(bombo(140,45,.045,.3,.2),t,.85 if i>=4 else .6)
                if k%2 and i>=3: P.pon(palma(.2),t,.35)
                P.pon(platillo(.06,8500),t+b/2,.2,.2)
                if i>=4: [P.pon(platillo(.018,9500),t+q*b,.09,-.3) for q in(.25,.75)]
    le=[(16,1.5,'E5'),(17.5,.5,'D5'),(18,1,'C5'),(19,1,'B4'),(20,1.5,'A4'),(21.5,.5,'C5'),(22,2,'E5'),(24,1.5,'G5'),(25.5,.5,'E5'),(26,1,'D5'),(27,1,'C5'),(28,2,'D5'),(30,2,'G5')]
    Le=Pista(D); [Le.pon(nota(n(m),d*b*.95,'saw',.03,.3,.7,.3,uni=3,des=.09,cut=2600,vib=.14),p*b,.2) for p,d,m in le]
    Le.eco(b*.75,.42,.35,4).rev(.4,2.4); Ar.eco(b*.75,.4,.3,4).rev(.28,1.8).bombeo(ks,.45,.3); Pd.rev(.35,2.6).bombeo(ks,.7,.4); Bj.bombeo(ks,.5,.22)
    P.pon(subida(4*b,250,9000),12*b,.3); P.pon(platillo(1.2,4200),16*b,.35); F=Pista(D); [F.pon(nota(m,1.2,'saw',.01,.6,.5,1.2,uni=5,cut=1500,cenv=2500,cd=.6),32*b,.1) for m in ac('Am7',4)+[n('A2'),n('A5')]]; F.rev(.5,3); P.pon(bombo(120,40,.06,.8,.2),32*b,.9)
    S=efectos(D,[('scifi/space-intro-futuristic',0,.2,'ini',3),('light/stardust-swish',8*b,.22),('data/data-compute',10*b,.1,'ini',1.6),('transition/whoosh-swirl',15.9*b,.25,'pico'),('light/stardust-swish',24*b,.2),('light/light-transition-magic',31.6*b,.22)])
    mezcla('7-ia',D,[Ar,Pd,Bj,P,Le,F,S],1.4)
def libreta():   # jazz con swing · 138
    D=17.9; B=138; b=60/B; ch=['F6','D7','Gm7','C7','F6','D7','Gm7','C7','F6','F6']; w=[];pi=[];me=[];t3=2/3
    ca={'F6':['F2','A2','C3','D3'],'D7':['D2','F#2','A2','C3'],'Gm7':['G2','Bb2','D3','F3'],'C7':['C3','Bb2','G2','E2']}
    for i,c in enumerate(ch[:9]):
        for k in range(4):
            if i==8 and k: break
            w.append((i*4+k,.85,ca[c][k],96-(k%2)*8))
        v=ac(c,4)[1:]+[ac(c,4)[0]+14]; v=[x-12 if x>71 else x for x in v]
        if i<8: pi+=[(i*4+p,.35,v,q) for p,q in ([(0,70),(1+t3,76)] if i%2==0 else [(1+t3,76),(3,66)])]
    fr=[(0,t3,'C5'),(t3,1/3,'D5'),(1,t3,'F5'),(1+t3,1.2,'A5'),(3+t3,1/3,'G5'),(4,t3,'F#5'),(4+t3,1/3,'A5'),(5,1,'C6'),(6+t3,1/3,'Bb5'),(7,t3,'A5'),(7+t3,1/3,'F5'),(8,t3,'G5'),(8+t3,1/3,'Bb5'),(9,1.5,'D6'),(11,t3,'C6'),(11+t3,1/3,'Bb5'),(12,t3,'A5'),(12+t3,1/3,'G5'),(13,t3,'E5'),(13+t3,1.8,'G5'),
        (16,t3,'A5'),(16+t3,1/3,'C6'),(17,t3,'D6'),(17+t3,1.2,'F6'),(19+t3,1/3,'E6'),(20,t3,'D6'),(20+t3,1/3,'C6'),(21,t3,'A5'),(21+t3,1.6,'F#5'),(24,t3,'G5'),(24+t3,1/3,'A5'),(25,t3,'Bb5'),(25+t3,1/3,'D6'),(26,1,'F6'),(27,1,'D6'),(28,t3,'E6'),(28+t3,1/3,'D6'),(29,t3,'C6'),(29+t3,1/3,'Bb5'),(30,t3,'G5'),(30+t3,1/3,'E5'),(31,1,'G5'),(32,.4,'F5')]
    me=[(p,d*.92,m,88) for p,d,m in fr]; fin=[(33+t3,.3,['A5','F5','C6'],70),(35,.3,['A5','F5','C6'],74),(36+t3,2.5,['E6','C6','A5','D5'],80)]   # remate clásico
    W_=midi(w+[(36+t3,2.5,'F2',92)],32,B,D).comp(.25,2.5,1.2).por(1.5); Pi=midi(pi+fin,0,B,D).rev(.16,1.0).por(.85); Cl=midi(me,71,B,D).rev(.22,1.3).por(.8); Tp=midi([x for x in me if x[0]>=16],59,B,D).rev(.22,1.3).por(.45)
    P=Pista(D)
    def esc(d,v): N=int(d*SR); t=np.arange(N)/N; return sg.sosfilt(sg.butter(2,[1800,8500],'band',fs=SR,output='sos'),rng.standard_normal(N))*np.sin(np.pi*t)**1.2*v
    for i in range(33):
        P.pon(platillo(.16,6200),i*b,.15,.4)
        if i%2: P.pon(platillo(.12,6200),(i+t3)*b,.1,.4); P.pon(platillo(.03,7000),i*b,.18,-.3)
        P.pon(esc(b*.95,.2),i*b,.55,-.1)
        if i%4==0: P.pon(bombo(80,50,.03,.16,.05),i*b,.3)
    for p in(33+t3,35,36+t3): P.pon(platillo(.4,5200),p*b,.2,.3); P.pon(bombo(80,48,.03,.25,.05),p*b,.45)
    P.rev(.1,.8)
    S=efectos(D,[('text/marker-pen-line',.1,.3),('text/write-fast',2.2*b,.3,'ini',1.2),('paper/paper-page-turn',7.8*b,.45,'pico'),('text/marker-pen-line',8.2*b,.28),('text/marker-pen-line',12*b,.25),('text/write-fast',16*b,.25,'ini',1),('text/marker-pen-line',20*b,.25),('text/marker-pen-line',24*b,.25),('paper/paper-page-turn',28.8*b,.45,'pico'),('text/marker-pen-line',30*b,.28)])
    mezcla('8-libreta',D,[W_,Pi,Cl,Tp,P,S.por(.8)],.9)
def neon():   # synthwave ochentero · 100
    D=17.6; B=100; b=.6; Bj=Pista(D);Pd=Pista(D);Ar=Pista(D);P=Pista(D);Sn=Pista(D);Le=Pista(D);ks=[]; ch=['Am','F','C','G','Am','F','G']
    for i,c in enumerate(ch):
        r=n(c[0]+'2'); r=r if r<43 else r-12; v=ac(c,4)
        for k in range(8): Bj.pon(nota(r+(12 if k in(3,6) else 0),.24,'saw',.003,.2,.45,.05,uni=2,des=.08,cut=260,cenv=1500,cd=.13,q=1.5),(i*4+k*.5)*b,.55); Bj.pon(nota(r,.24,'sq.5',.003,.2,.5,.05,cut=300),(i*4+k*.5)*b,.22)
        for m in v+[v[0]+12,v[0]-12]: Pd.pon(nota(m,4*b,'saw',.06,.4,.8,.5,uni=5,des=.2,cut=1500),i*4*b,.075)
        if i>=1:
            w=v+[v[0]+12]
            for k in range(16): Ar.pon(nota(w[[0,1,2,3,2,1,2,3][k%8]]+12,.08,'sq.25',.002,.08,.3,.06,cut=3600),(i*4+k*.25)*b,.12,.55*(-1)**k)
        for k in range(4):
            t=(i*4+k)*b
            if i==0 and k<0: continue
            if k%2==0 or i>=4: ks.append(t); P.pon(bombo(150,48,.045,.3,.35),t,.95)
            if k%2 : Sn.pon(tarola(.22,185,4800,.55),t,.75)
            P.pon(platillo(.03,8000),t,.18,.2);P.pon(platillo(.07,8000),t+b/2,.2,.2)
    # caja con reverberación cortada, la firma de los 80
    g_=Pista(D); g_.x=reverb(Sn.x,1.8,6000,.01)*1.1; e=np.zeros(len(g_.x))
    for i in range(28):
        if i%2: a=int(i*b*SR); e[a:a+int(.26*SR)]=1
    g_.x*=sg.sosfilt(sg.butter(1,90,'low',fs=SR,output='sos'),e)[:,None]
    for j,(p,f) in enumerate([(15,230),(15.25,230),(15.5,180),(15.75,140),(27,230),(27.25,200),(27.5,160),(27.75,120)]): P.pon(bombo(f,f*.5,.09,.35,.05),p*b,.6,(-1)**j*.4)
    le=[(8,1.5,'E5'),(9.5,.5,'G5'),(10,1.5,'C6'),(11.5,.5,'B5'),(12,1.5,'B5'),(13.5,.5,'A5'),(14,2,'G5'),(16,1.5,'A5'),(17.5,.5,'C6'),(18,1.5,'E6'),(19.5,.5,'D6'),(20,1,'C6'),(21,1,'A5'),(22,2,'F5'),(24,1.5,'B5'),(25.5,.5,'D6'),(26,2,'G6')]
    [Le.pon(nota(n(m),d*b*.95,'saw',.02,.3,.75,.25,uni=3,des=.12,cut=3000,vib=.2),p*b,.2) for p,d,m in le]
    F=Pista(D); [F.pon(nota(m,1.0,'saw',.005,.5,.5,1.0,uni=5,des=.2,cut=2200),28*b,.1) for m in ac('A',4)+[n('A2'),n('A5')]]; F.rev(.45,2.6); P.pon(bombo(150,42,.06,.7,.3),28*b,1); P.pon(platillo(1.0,4200),28*b,.35); P.pon(platillo(.9,4200),8*b,.28); P.pon(platillo(.9,4200),16*b,.3)
    Le.eco(b*.75,.4,.35,4).rev(.35,2.2); Ar.eco(b*.75,.35,.3,3).rev(.25,1.6); Pd.rev(.3,2.2).bombeo(ks,.45,.3); Bj.comp(.35,3,1.1).bombeo(ks,.4,.18)
    S=efectos(D,[('film/tape-rewind-cine',0,.18,'ini',1.1),('transition/warp-slide',7.9*b,.22,'pico'),('data/power-up-electronic',15.7*b,.2),('transition/whoosh-fast' ,23.9*b,.22,'pico')])
    mezcla('9-neon',D,[Bj,Pd,Ar,P,Sn.rev(.1,.6),g_,Le,F,S],1.0)
if __name__=='__main__':
    for k in sys.argv[1:]: globals()[k]()
