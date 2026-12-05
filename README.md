# Clipstudio

MVP en Node.js para convertir videos subidos en clips verticales 9:16 listos para Shorts, Reels y TikTok. Incluye una interfaz web en español, vista previa, selección del inicio y duración, texto superpuesto opcional y descarga del resultado.

## Requisitos

- Node.js 20 o posterior
- FFmpeg instalado y disponible en `PATH` (con soporte para `libx264` y `drawtext` si se usa texto en pantalla)

## Uso

```bash
npm install
npm start
```

Abre <http://localhost:3000>, selecciona o arrastra un video, ajusta el punto de inicio y la duración (3–90 segundos), y crea tu clip. Formatos admitidos: MP4, MOV, MKV, WebM, AVI y M4V. El video resultante se recorta al centro para adaptarse a 9:16 y se codifica como MP4.

En desarrollo, usa `npm run dev` para reiniciar el servidor automáticamente.

## Configuración

- `PORT`: puerto HTTP (por defecto `3000`)
- `MAX_UPLOAD_MB`: tamaño máximo de subida (por defecto `500`)

Los videos originales y archivos de trabajo se guardan temporalmente en `uploads/` y se eliminan al terminar el procesamiento. Los clips descargables se guardan en `outputs/`.

> Este MVP procesa videos que se suben directamente. No descarga contenido desde enlaces ni selecciona momentos automáticamente con IA; el usuario elige el fragmento mediante el inicio y la duración.
