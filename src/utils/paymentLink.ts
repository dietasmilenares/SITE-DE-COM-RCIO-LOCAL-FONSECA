import type { PaymentLinkPayload } from '../types';

export function formatKz(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `${rounded.toLocaleString('pt-PT')} Kz`;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildPaymentUrl(payload: PaymentLinkPayload): string {
  const compact: Record<string, unknown> = {
    c: payload.code,
    t: payload.title,
    a: payload.amount,
    s: payload.seller,
    l: payload.location,
  };
  if (payload.whatsapp) compact.w = payload.whatsapp;
  if (payload.mcxPhone) compact.m = payload.mcxPhone;
  if (payload.iban) compact.i = payload.iban;
  if (payload.desc) compact.d = payload.desc.slice(0, 180);
  if (payload.productId) compact.p = payload.productId;
  if (payload.img && payload.img.startsWith('/src/assets/')) compact.g = payload.img;
  if (payload.svgPreset) compact.v = payload.svgPreset;
  if (payload.items && payload.items.length > 0) {
    compact.it = payload.items.map((x) => [x.name, x.price, x.qty]);
  }

  const encoded = toBase64Url(JSON.stringify(compact));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?pagar=${encodeURIComponent(payload.code)}&d=${encoded}`;
}

export function parsePaymentParams(): { code: string | null; fallback: PaymentLinkPayload | null } {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('pagar');
  const d = params.get('d');
  if (!code) return { code: null, fallback: null };

  if (d) {
    try {
      const raw = JSON.parse(fromBase64Url(d)) as Record<string, unknown>;
      const items = Array.isArray(raw.it)
        ? raw.it.map((entry: unknown) => {
            const arr = Array.isArray(entry) ? entry : [];
            return {
              name: String(arr[0] ?? 'Produto'),
              price: Number(arr[1] ?? 0),
              qty: Number(arr[2] ?? 1),
            };
          })
        : undefined;

      const fallback: PaymentLinkPayload = {
        code: String(raw.c ?? code),
        title: String(raw.t ?? 'Pagamento Direto'),
        amount: Number(raw.a ?? 0),
        seller: String(raw.s ?? 'Vendedor do Cunene'),
        location: String(raw.l ?? 'Ondjiva'),
        whatsapp: raw.w ? String(raw.w) : undefined,
        mcxPhone: raw.m ? String(raw.m) : undefined,
        iban: raw.i ? String(raw.i) : undefined,
        desc: raw.d ? String(raw.d) : undefined,
        productId: raw.p ? String(raw.p) : undefined,
        img: raw.g ? String(raw.g) : undefined,
        svgPreset: (raw.v as PaymentLinkPayload['svgPreset']) ?? 'default',
        items,
        createdAt: Date.now(),
      };
      return { code, fallback };
    } catch {
      return { code, fallback: null };
    }
  }

  return { code, fallback: null };
}

export function buildWhatsappLink(phone: string | undefined, message: string): string {
  const cleaned = (phone || '244900000000').replace(/[^\d]/g, '');
  const normalized = cleaned.length === 9 ? `244${cleaned}` : cleaned || '244900000000';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const maxSide = 720;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
