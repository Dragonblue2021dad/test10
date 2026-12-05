import express from 'express';
import multer from 'multer';
import ffmpegPath from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number.parseInt(process.env.PORT ?? '3000', 10);
const maxUploadMb = Number.parseInt(process.env.MAX_UPLOAD_MB ?? '500', 10);

if (!Number.isFinite(maxUploadMb) || maxUploadMb <= 0) {
  throw new Error('MAX_UPLOAD_MB debe ser un número mayor que cero.');
}

const uploadsDir = path.join(__dirname, 'uploads');
const outputsDir = path.join(__dirname, 'outputs');
const publicDir = path.join(__dirname, 'public');
const allowedExtensions = new Set(['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v']);

await Promise.all([
  mkdir(uploadsDir, { recursive: true }),
  mkdir(outputsDir, { recursive: true })
]);

const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLoweranoCase();
    if (!allowedExtensions.has(extension)) {
      callback(new Error('Elige un archivo de video compatible (MP4, MOV, MKV, WebM, AVI o M4V).'));
      return;
    }
    callback(null, true);
  }
});

app.use(express.static(publicDir));
app.use('/outputs', express.static(outputsDir, { fallthrough: false, maxAge: '1h' }));

app.get('/api/config', (_req, res) => {
  res.json({ maxUploadMb });
});

app.post('/api/clips', upload.single('video'), async (req, res, next) => {
  const source = req.file?.path;
  let captionFile;
  let outputFile;

  try {
    if (!req.file) {
      res.status(400).json({ error: 'Selecciona un video para empezar.' });
      return;
    }

    const start = Number(req.body.start ?? 0);
    const duration = Number(req.body.duration ?? 20);
    const caption = String(req.body.caption ?? '').trim().slice(0, 100);

    if (!Number.isFinite(start) || start < 0) {
      res.status(400).json({ error: 'El inicio debe ser un número igual o mayor que cero.' });
      return;
    }
    if (!Number.isFinite(duration) || duration < 3 || duration > 90) {
      res.status(400).json({ error: 'La duración debe estar entre 3 y 90 segundos.' });
      return;
    }

    const id = randomUUID();
    outputFile = path.join(outputsDir, `${id}.mp4`);
    const filters = [
      'scale=1080:1920:force_original_aspect_ratio=increase',
      'crop=1080:1920',
      'setsar=1'
    ];

    if (caption) {
      captionFile = path.join(uploadsDir, `${id}.txt`);
      await writeFile(captionFile, caption.replace(/[\r\n]/g, ' '), 'utf8');
      filters.push(`drawtext=textfile='${escapeFilterPath(captionFile)}':fontcolor=white:fontsize=56:borderw=4:bordercolor=black:x=(w-text_w)/2:y=h*0.78`);
    }

    await runFfmpeg([
      '-hide_banner', '-loglevel', 'error', '-y',
      '-ss', String(start), '-i', source,
      '-t', String(duration),
      '-vf', filters.join(','),
      '-map', '0:v:0', '-map', '0:a?',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
      '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
      '-movflags', '+faststart', outputFile
    ]);

    res.json({
      id,
      url: `/outputs/${id}.mp4`,
      filename: `clip-${id.slice(0, 8)}.mp4`
    });
  } catch (error) {
    if (outputFile) await rm(outputFile, { force: true }).catch(() => {});
    next(error);
  } finally {
    if (source) await rm(source, { force: true }).catch(() => {});
    if (captionFile) await rm(captionFile, { force: true }).catch(() => {});
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? `El archivo supera el límite de ${maxUploadMb} MB.`
      : 'No se pudo recibir el archivo. Inténtalo de nuevo.';
    res.status(400).json({ error: message });
    return;
  }

  if (error.status === 404) {
    res.status(404).json({ error: 'No se encontró ese archivo.' });
    return;
  }

  console.error(error);
  res.status(error.status && error.status >= 400 && error.status < 500 ? error.status : 500).json({
    error: error.message?.includes('ffmpeg')
      ? 'No se pudo procesar el video. Comprueba que FFmpeg esté instalado y que el archivo sea válido.'
      : (error.message || 'Ocurrió un error inesperado.')
  });
});

app.listen(port, () => {
  console.log(`Clipstudio disponible en http://localhost:${port}`);
});

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(new Error('No se encontró el binario de FFmpeg. Ejecuta npm install de nuevo.'));
      return;
    }

    const ffmpegProcess = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    ffmpegProcess.stderr.setEncoding('utf8');
    ffmpegProcess.stderr.on('data', (chunk) => { stderr += chunk; });
    ffmpegProcess.on('error', (error) => reject(new Error(`No se pudo iniciar ffmpeg: ${error.message}`)));
    ffmpegProcess.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg terminó con código ${code}: ${stderr.slice(-1500)}`));
    });
  });
}

function escapeFilterPath(value) {
  return value.replaceAll('\\', '\\\\').replaceAll(':', '\\:').replaceAll("'", "\\'");
}
