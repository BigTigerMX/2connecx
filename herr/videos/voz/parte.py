# parte.py: corta las listas (Servidores… redes… nube) en sus palabras, por las pausas
import sys,os,json,numpy as np,soundfile as sf,scipy.signal as sg; from faster_whisper import WhisperModel
SK={'6':(2,3,4),'1':(2,3,4),'3':(2,3,4,5),'8':(2,3,4,5,6)}; CL={'6':['serv','red','nub'],'1':['resp','prue','plan'],'3':['eval','migr','vali','vent'],'8':['diag','dise','impl','adop','medi']}
wh=WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=2)
for n in sys.argv[1:]:
    x,sr=sf.read(f'seg/{n}-La.wav'); s,_=wh.transcribe(sg.resample_poly(x,16000,sr).astype('float32'),language='es',word_timestamps=True); w=[k for q in s for k in q.words]; print(n,[f'{k.word.strip()} {k.start:.2f}-{k.end:.2f}' for k in w])
    m=int(.02*sr); e=np.sqrt(np.convolve(x**2,np.ones(m)/m,'same')); ini=[next(i for i,k in enumerate(w) if k.word.strip(' ¡¿').lower().startswith(c)) for c in CL[n]]; ini=[i-1 if i and w[i-1].word.strip().lower()=='y' and CL[n][j]!='nub' else i for j,i in enumerate(ini)]
    cor=[0]
    for i in ini[1:]:
        a,b=int((w[i-1].end-.12)*sr),int((w[i].start+.10)*sr); a=min(a,b-int(.08*sr)); cor.append(a+int(np.argmin(e[a:b])))
    cor.append(len(x))
    for j,i in enumerate(SK[n]): sf.write(f'seg/{n}-{i}a.wav',x[cor[j]:cor[j+1]],sr); print('  ',n,i,f'{(cor[j+1]-cor[j])/sr:.2f}s')
