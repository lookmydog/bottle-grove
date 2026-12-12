import { Rectangle, type Application, type Container } from 'pixi.js';

const prefix = 'data:image/jpeg;base64,';
const maxChars = 68_000;

// Re-render the current camera without depending on an unpreserved GPU display buffer.
export function captureSceneJpeg(app: Application, target: Container, options?: { hide?: readonly Container[]; frame?: Rectangle }): string {
  const frame = options?.frame ?? new Rectangle(0, 0, app.renderer.screen.width, app.renderer.screen.height);
  const { width, height } = frame;
  if (width < 1 || height < 1) throw new Error('目前無法拍照');
  const hidden = [...new Set(options?.hide ?? [])].map(node => ({ node, renderable: node.renderable }));
  try {
    for (const { node } of hidden) node.renderable = false;
    const canvas = app.renderer.extract.canvas({
      target, frame,
      resolution: Math.min(1, 480 / Math.max(width, height)), clearColor: app.renderer.background.color
    });
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error('目前瀏覽器無法拍照');
    for (const quality of [0.86, 0.72, 0.55, 0.36]) {
      const image = canvas.toDataURL('image/jpeg', quality);
      if (image.startsWith(prefix) && image.length <= maxChars) return image;
    }
    const small = document.createElement('canvas');
    const ctx = small.getContext('2d');
    if (ctx) for (const scale of [0.75, 0.5]) {
      small.width = Math.max(1, Math.round(canvas.width * scale));
      small.height = Math.max(1, Math.round(canvas.height * scale));
      ctx.drawImage(canvas, 0, 0, small.width, small.height);
      const image = small.toDataURL('image/jpeg', 0.62);
      if (image.startsWith(prefix) && image.length <= maxChars) return image;
    }
    throw new Error('這張照片無法儲存，請重新拍一張');
  } finally {
    for (const { node, renderable } of hidden) node.renderable = renderable;
  }
}

export function saveScenePhoto(image: string, filename: string): void {
  if (image.length > maxChars || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    throw new Error('照片格式不正確');
  }
  const link = document.createElement('a');
  link.href = image;
  link.download = filename;
  document.body.appendChild(link);
  try { link.click(); } finally { link.remove(); }
}
