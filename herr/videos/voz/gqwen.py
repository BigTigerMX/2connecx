import sys,json,time,os,torch,soundfile as sf; torch.set_num_threads(int(os.environ.get('HILOS',4)))
from qwen_tts import Qwen3TTSModel
m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign",device_map="cpu",dtype=torch.float32); print('LISTO',flush=True)
for k in json.load(open(sys.argv[1])):
    if os.path.exists(k['o']): continue
    t=time.time(); torch.manual_seed(k.get('s',1)); w,sr=m.generate_voice_design(text=k['t'],language="Spanish",instruct=k['d']); sf.write(k['o'],w[0],sr); print('HECHO',k['o'],f"{len(w[0])/sr:.2f}s en {time.time()-t:.0f}s",flush=True)
print('FIN',flush=True)
