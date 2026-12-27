# Voces de los nueve videos

Dos voces sintéticas, escogidas por Luis. Están hechas con proyectos abiertos de licencia Apache-2.0 (uso comercial) y no copian a ninguna persona real: se inventaron a partir de una descripción.

- **A, hombre, natural** (`cast/A.flac`, creada con Qwen3-TTS): videos 3, 4, 6, 8 y 9.
- **C, mujer, cálida** (`cast/C.flac`, creada con VoxCPM2): videos 1, 2, 5 y 7.

La marca se dice **«Two Connecx»**, en inglés; en el guion va escrita «Two Connex».

## Cómo se graban

1. `guion.py`: qué se dice, en qué segundo y con qué voz. Va **escrito como suena en México** («solusiones», «Óracol», «Yúnix»), para que el modelo no meta la z española ni lea en inglés.
2. `gvox.py lista.json`: graba con VoxCPM2 usando la voz de `cast/` como referencia (`ref`) y su transcripción (`pt`). El guion de cada video se graba **de corrido**: las palabras sueltas salen mal. Los signos de admiración hacen que la voz se vaya muy aguda.
3. `corta.py 6 7`: transcribe la grabación y la corta en frases.
4. `mezcla_voz.py 6 7`: baja la música mientras se habla, empareja el volumen a -14 LUFS y pega el audio en los videos de `../entrega`.
5. `oye.py` y `final_oye.py`: revisión sin oídos. Transcriben, miden el tono y cuentan los sonidos «θ» (acento de España).

`gqwen.py` sirve para inventar voces nuevas a partir de una descripción.
Cada motor necesita su propio entorno de Python 3.11; VoxCPM2 pide `torch==2.8.0`. En 4 núcleos, un guion de 10 segundos tarda unos 2 minutos.
Los modelos piden avisar cuando el contenido está hecho con IA.
