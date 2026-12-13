export interface ImageQualityResult {
  blob: Blob;
  previewUrl: string;
  brightness: number;
  sharpness: number;
  isQualityOk: boolean;
  issue: "dark" | "blurry" | null;
}

const MAX_EXPORT_DIMENSION = 1280;
const ANALYSIS_GRID_MAX = 256;
const DARK_BRIGHTNESS_THRESHOLD = 55;
const BLURRY_SHARPNESS_THRESHOLD = 35;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this image file."));
    };
    img.src = objectUrl;
  });
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to compress prescription photo."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

function measureImageQuality(img: HTMLImageElement): {
  brightness: number;
  sharpness: number;
} {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const scale = Math.min(1, ANALYSIS_GRID_MAX / Math.max(srcW, srcH));
  const w = Math.max(16, Math.round(srcW * scale));
  const h = Math.max(16, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return { brightness: 128, sharpness: 100 };
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const { data } = ctx.getImageData(0, 0, w, h);
  const totalPixels = w * h;
  const gray = new Float32Array(totalPixels);

  let luminanceSum = 0;
  for (let i = 0; i < totalPixels; i += 1) {
    const offset = i * 4;
    const lum =
      0.299 * data[offset] +
      0.587 * data[offset + 1] +
      0.114 * data[offset + 2];
    gray[i] = lum;
    luminanceSum += lum;
  }

  const brightness = luminanceSum / totalPixels;

  // Discrete 3x3 Laplacian variance over interior pixels
  let lapSum = 0;
  let lapSqSum = 0;
  let interiorCount = 0;

  for (let y = 1; y < h - 1; y += 1) {
    const rowOffset = y * w;
    for (let x = 1; x < w - 1; x += 1) {
      const idx = rowOffset + x;
      const lap =
        gray[idx - w] +
        gray[idx - 1] -
        4 * gray[idx] +
        gray[idx + 1] +
        gray[idx + w];
      lapSum += lap;
      lapSqSum += lap * lap;
      interiorCount += 1;
    }
  }

  const meanLap = interiorCount > 0 ? lapSum / interiorCount : 0;
  const sharpness =
    interiorCount > 0
      ? Math.max(0, lapSqSum / interiorCount - meanLap * meanLap)
      : 0;

  return {
    brightness: Math.round(brightness),
    sharpness: Math.round(sharpness),
  };
}

export async function checkAndCompressPrescriptionImage(
  file: File
): Promise<ImageQualityResult> {
  const img = await loadImageElement(file);
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;

  const { brightness, sharpness } = measureImageQuality(img);
  const tooDark = brightness < DARK_BRIGHTNESS_THRESHOLD;
  const tooBlurry = sharpness < BLURRY_SHARPNESS_THRESHOLD;
  const issue: "dark" | "blurry" | null = tooDark
    ? "dark"
    : tooBlurry
      ? "blurry"
      : null;

  const resizeScale = Math.min(
    1,
    MAX_EXPORT_DIMENSION / Math.max(origW, origH)
  );
  const targetW = Math.max(1, Math.round(origW * resizeScale));
  const targetH = Math.max(1, Math.round(origH * resizeScale));

  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = targetW;
  exportCanvas.height = targetH;
  const exportCtx = exportCanvas.getContext("2d");
  if (!exportCtx) {
    throw new Error("Could not initialize image compressor.");
  }

  exportCtx.fillStyle = "#FFFFFF";
  exportCtx.fillRect(0, 0, targetW, targetH);
  exportCtx.drawImage(img, 0, 0, targetW, targetH);

  const [blob, previewUrl] = await Promise.all([
    canvasToJpegBlob(exportCanvas, 0.85),
    Promise.resolve(exportCanvas.toDataURL("image/jpeg", 0.85)),
  ]);

  return {
    blob,
    previewUrl,
    brightness,
    sharpness,
    isQualityOk: !tooDark && !tooBlurry,
    issue,
  };
}
