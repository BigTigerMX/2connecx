# Voces de los nueve videos

Voces sintéticas hechas con proyectos abiertos, licencia Apache-2.0 (uso comercial): **VoxCPM2** (OpenBMB) y **Qwen3-TTS** (Alibaba). Ninguna copia a una persona real: se inventaron a partir de una descripción.

- `guion.py`: qué se dice y en qué segundo. Va **escrito como suena en México** («solusiones», «óracol», «Tu Conécs»), porque así el modelo no mete la z española ni lee en inglés.
- `voces.json` y `cast/`: la voz de cada video. Para grabar algo nuevo con la misma voz se usa ese archivo como referencia.
- `gvox.py` / `gqwen.py`: graban una lista de frases (`{o: salida, t: texto, d: estilo, ref: voz, s: semilla}`). Las palabras sueltas salen mal: se graban en una sola frase y se cortan con `parte.py`.
- `oye.py`: revisa sin oídos: transcribe, mide el tono y cuenta los sonidos «θ» (acento de España). `final_oye.py` transcribe la mezcla terminada.
- `mezcla_voz.py 1 2 …`: baja la música mientras se habla, empareja el volumen a -14 LUFS y pega el audio en los videos de `../entrega`.

Cada motor necesita su propio entorno de Python 3.11; VoxCPM2 pide `torch==2.8.0`. En 4 núcleos cada frase tarda alrededor de 30 segundos.
Los modelos piden avisar cuando el contenido está hecho con IA.
