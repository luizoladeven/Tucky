import React from 'react';
import { NoteInlineRun } from '../../types';

export function isSafeHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeSafeUrlInput(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+-]*:(?!\d)/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : null;
}

export function isSafeImageSrc(src?: string | null): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (trimmed.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  }
  return isSafeHttpUrl(trimmed);
}

export function sanitizePlainText(input: string, maxLen = 12000): string {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .slice(0, maxLen);
}

export async function compressImageToDataUrl(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; maxBytes?: number; quality?: number } = {}
): Promise<string> {
  const maxWidth = options.maxWidth ?? 1280;
  const maxHeight = options.maxHeight ?? 900;
  const maxBytes = options.maxBytes ?? 420 * 1024;
  let quality = options.quality ?? 0.84;

  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type.toLowerCase())) {
    throw new Error('Formato não suportado. Use PNG, JPG, WEBP ou GIF.');
  }

  // If GIF and already small enough, keep animated GIF intact
  if (file.type === 'image/gif') {
    if (file.size > maxBytes) {
      throw new Error('GIF muito grande. Escolha um GIF menor que 420KB.');
    }
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler arquivo GIF.'));
      reader.readAsDataURL(file);
    });
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
    el.src = dataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error('Dimensões de imagem inválidas.');

  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Navegador sem suporte a canvas para compressão.');
  ctx.drawImage(img, 0, 0, width, height);

  let output = canvas.toDataURL('image/webp', quality);
  if (!output.startsWith('data:image/webp')) {
    output = canvas.toDataURL('image/jpeg', quality);
  }

  while (output.length > maxBytes * 1.37 && quality > 0.42) {
    quality -= 0.12;
    output = canvas.toDataURL('image/jpeg', quality);
  }

  if (output.length > maxBytes * 1.45) {
    throw new Error('A imagem continuou muito pesada após compressão. Tente uma menor.');
  }

  return output;
}

export function renderFormattedTextNodes(
  text: string | undefined,
  runs?: NoteInlineRun[],
  fallbackColor?: string
): React.ReactNode {
  if (Array.isArray(runs) && runs.length > 0) {
    return runs.map((run, idx) => {
      const cls = [
        run.bold ? 'font-bold' : '',
        run.italic ? 'italic' : '',
        run.underline ? 'underline underline-offset-4' : '',
        run.strike ? 'line-through opacity-75' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return React.createElement(
        'span',
        {
          key: idx,
          className: cls || undefined,
          style: run.color ? { color: run.color } : fallbackColor ? { color: fallbackColor } : undefined,
        },
        run.text
      );
    });
  }
  return text || '';
}
