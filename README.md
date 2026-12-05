# Clipstudio

MVP en Node.js para transformar videos subidos en clips verticales 9:16 listos para redes sociales.

## Requisitos
- Node.js 20 o posterior
- FFmpeg instalado y disponible en `PATH`

## Uso
1. `npm install`
2. `npm start`
3. Abre `http://localhost:3000`
4. Sube un video, elige el inicio y la duración, y genera el clip.

El procesamiento se ejecuta localmente con FFmpeg. Esta primera versión no descarga videos desde enlaces ni genera transcripciones o momentos destacados con IA.

## Configuración
- `PORT`: puerto HTTP (por defecto `3000`)
- `MAX_UPLOAD_MB`: tamaño máximo de subida (por defecto `500`)

Los archivos temporales se guardan en `uploads/` y los clips terminados en `outputs/`.
