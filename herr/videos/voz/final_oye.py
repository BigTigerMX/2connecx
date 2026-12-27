import sys,soundfile as sf,scipy.signal as sg,glob,os; from faster_whisper import WhisperModel
wh=WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=3)
for p in sys.argv[1:]:
    x,sr=sf.read(p); s,_=wh.transcribe(sg.resample_poly(x.mean(1),16000,sr).astype('float32'),language='es',word_timestamps=True,condition_on_previous_text=False); print(os.path.basename(p),' | '.join(f"{q.start:.1f}-{q.end:.1f} {q.text.strip()}" for q in s),flush=True)
