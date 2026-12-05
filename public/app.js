const form = document.querySelector('#clip-form');
const fileInput = document.querySelector('#video-file');
const dropZone = document.querySelector('#drop-zone');
const uploadTitle = document.querySelector('#upload-title');
const uploadSubtitle = document.querySelector('#upload-subtitle');
const sourcePreview = document.querySelector('#source-preview');
const previewPlaceholder = document.querySelector('#preview-placeholder');
const captionInput = document.querySelector('#caption');
const previewCaption = document.querySelector('#preview-caption');
const submitButton = document.querySelector('#submit-button');
const buttonLabel = document.querySelector('#button-label');
const errorMessage = document.querySelector('#error-message');
const resultCard = document.querySelector('#result-card');
const downloadLink = document.querySelector('#download-link');
let previewUrl;

fetch('/api/config')
  .then((response) => response.ok ? response.json() : null)
  .then((config) => { if (config?.maxUploadMb) document.querySelector('#max-size').textContent = config.maxUploadMb; })
  .catch(() => {});

fileInput.addEventListener('change', () => showSelectedFile(fileInput.files[0]));
captionInput.addEventListener('input', () => {
  const text = captionInput.value.trim();
  previewCaption.textContent = text;
  previewCaption.hidden = !text || sourcePreview.hidden;
});

for (const eventName of ['dragenter', 'dragover']) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add('is-dragging');
  });
}
for (const eventName of ['dragleave', 'drop']) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove('is-dragging');
  });
}
dropZone.addEventListener('drop', (event) => {
  const file = event.dataTransfer.files[0];
  if (!file) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  fileInput.files = transfer.files;
  showSelectedFile(file);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideError();
  resultCard.hidden = true;

  const file = fileInput.files[0];
  const start = Number(document.querySelector('#start').value);
  const duration = Number(document.querySelector('#duration').value);
  if (!file) return showError('Selecciona un video para empezar.');
  if (!Number.isFinite(start) || start < 0) return showError('El inicio debe ser cero o mayor.');
  if (!Number.isFinite(duration) || duration < 3 || duration > 90) return showError('La duración debe estar entre 3 y 90 segundos.');

  const formData = new FormData(form);
  submitButton.disabled = true;
  submitButton.classList.add('is-loading');
  buttonLabel.textContent = 'Creando tu clip…';

  try {
    const response = await fetch('/api/clips', { method: 'POST', body: formData });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No se pudo crear el clip.');
    downloadLink.href = result.url;
    downloadLink.download = result.filename;
    resultCard.hidden = false;
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    showError(error.message || 'No se pudo conectar con el servidor. Inténtalo de nuevo.');
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove('is-loading');
    buttonLabel.textContent = 'Crear mi clip';
  }
});

function showSelectedFile(file) {
  if (!file) return;
  uploadTitle.textContent = file.name;
  uploadSubtitle.textContent = `${formatBytes(file.size)} · listo para recortar`;
  uploadSubtitle.classList.add('file-ready');
  previewPlaceholder.hidden = true;
  sourcePreview.hidden = false;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  sourcePreview.src = previewUrl;
  previewCaption.hidden = !captionInput.value.trim();
  hideError();
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function hideError() {
  errorMessage.hidden = true;
  errorMessage.textContent = '';
}

function formatBytes(bytes) {
  return bytes >= 1024 * 1024 * 1024
    ? `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
