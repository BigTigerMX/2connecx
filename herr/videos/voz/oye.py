# oye.py a.wav b.wav … → qué dijo, cuándo, tono, volumen y sonidos («θ» = acento de España)
import sys,numpy as np,soundfile as sf,torch,warnings,scipy.signal as sg; warnings.filterwarnings('ignore'); torch.set_num_threads(4)
from faster_whisper import WhisperModel
from transformers import Wav2Vec2FeatureExtractor,Wav2Vec2ForCTC; import json,os
from huggingface_hub import hf_hub_download as hd
M='facebook/wav2vec2-lv-60-espeak-cv-ft'; V={v:k for k,v in json.load(open(hd(M,'vocab.json'))).items()}
fx=Wav2Vec2FeatureExtractor.from_pretrained(M); ph=Wav2Vec2ForCTC.from_pretrained(M).eval(); wh=WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=4)
def tono(x,sr):
    n=int(.04*sr);r=[]
    for i in range(0,len(x)-n,int(.02*sr)):
        f=x[i:i+n]-x[i:i+n].mean()
        if np.sqrt((f**2).mean())<.02: continue
        a=sg.correlate(f,f,'full','fft')[n-1:]; lo,hi=int(sr/380),int(sr/60); k=lo+np.argmax(a[lo:hi])
        if a[k]>.5*a[0]: r.append(sr/k)
    return np.percentile(r,[15,50,85]).round() if r else [0]*3
for p in sys.argv[1:]:
    x,sr=sf.read(p); x=x.mean(1) if x.ndim>1 else x; y=sg.resample_poly(x,16000,sr).astype('float32')
    s,_=wh.transcribe(y,language='es',word_timestamps=True,beam_size=5); w=[k for q in s for k in q.words]
    with torch.no_grad(): i=ph(**fx(y,sampling_rate=16000,return_tensors='pt')).logits.argmax(-1)[0].tolist()
    f=[];a=None
    for k in i:
        if k!=a and not V[k].startswith('<'): f.append(V[k])
        a=k
    f=''.join(f); print(f"{os.path.basename(p)} {len(x)/sr:.2f}s tono={list(tono(x,sr))} pico={abs(x).max():.2f} θ={f.count('θ')}\n   {' '.join(f'{k.word.strip()}[{k.start:.2f}-{k.end:.2f}]' for k in w)}\n   {f}",flush=True)
