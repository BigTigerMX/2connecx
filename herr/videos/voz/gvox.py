# gvox.py lista.json → VoxCPM2. Cada renglón: {o:salida, t:texto, d:descripción, ref:wav opcional, s:semilla}
import sys,json,time,os,soundfile as sf,torch; torch.set_num_threads(int(os.environ.get('HILOS',4)))
from voxcpm import VoxCPM
m=VoxCPM.from_pretrained("openbmb/VoxCPM2",load_denoiser=False,optimize=False); sr=m.tts_model.sample_rate; print('LISTO',flush=True)
for k in json.load(open(sys.argv[1])):
    if os.path.exists(k['o']): continue
    t=time.time(); torch.manual_seed(k.get('s',1)); a={}
    if k.get('ref'): a['reference_wav_path']=k['ref']
    if k.get('pt'): a['prompt_wav_path']=k['ref']; a['prompt_text']=k['pt']
    w=m.generate(text=(f"({k['d']})" if k.get('d') else '')+k['t'],cfg_value=k.get('cfg',2.0),inference_timesteps=10,**a); sf.write(k['o'],w,sr); print('HECHO',k['o'],f"{len(w)/sr:.2f}s en {time.time()-t:.0f}s",flush=True)
print('FIN',flush=True)
