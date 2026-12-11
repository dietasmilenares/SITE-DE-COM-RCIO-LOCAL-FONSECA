import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { SEED_PRODUCTS } from './src/data/seedProducts.ts';
import type { OrderRecord, PaymentLinkPayload, Product, ProductCategory } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const ALLOWED_CATEGORIES: ProductCategory[] = [
  'Alimentos',
  'Roupas',
  'Beleza',
  'Casa',
  'Eletrónica',
];

interface StoreData {
  products: Product[];
  paymentLinks: Record<string, PaymentLinkPayload>;
  orders: OrderRecord[];
}

function buildInitialStore(): StoreData {
  const paymentLinks: Record<string, PaymentLinkPayload> = {};
  for (const product of SEED_PRODUCTS) {
    paymentLinks[product.payCode] = {
      code: product.payCode,
      title: product.name,
      amount: product.price,
      seller: product.seller,
      location: product.location,
      whatsapp: product.whatsapp,
      mcxPhone: product.mcxPhone,
      iban: product.iban,
      desc: product.desc,
      img: product.img,
      svgPreset: product.svgPreset,
      productId: product.id,
      createdAt: product.createdAt,
    };
  }
  return {
    products: [...SEED_PRODUCTS],
    paymentLinks,
    orders: [],
  };
}

let memoryStore: StoreData = buildInitialStore();

function loadStore(): StoreData {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        memoryStore = {
          products: parsed.products,
          paymentLinks: parsed.paymentLinks ?? {},
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        };
        return memoryStore;
      }
    }
  } catch (err) {
    console.warn('Falha ao ler store.json, usando memória inicial:', err);
  }
  saveStore(memoryStore);
  return memoryStore;
}

function saveStore(store: StoreData): void {
  memoryStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.warn('Armazenamento em disco indisponível, mantendo em memória:', err);
  }
}

function slugifyCode(text: string): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base || 'item'}-${suffix}`;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizePhone(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[^\d+\s-]/g, '').trim().slice(0, 24);
}

async function startServer() {
  loadStore();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Listar todos os produtos publicados (sem necessidade de conta)
  app.get('/api/products', (_req, res) => {
    const store = loadStore();
    const sorted = [...store.products].sort((a, b) => b.createdAt - a.createdAt);
    res.json({ products: sorted });
  });

  // Publicar produto na hora sem conta e gerar link direto de pagamento automaticamente
  app.post('/api/products', (req, res) => {
    const body = req.body ?? {};
    const name = sanitizeText(body.name, 90);
    const price = Number(body.price);
    const rawCat = sanitizeText(body.cat, 30) as ProductCategory;
    const cat: ProductCategory = ALLOWED_CATEGORIES.includes(rawCat) ? rawCat : 'Alimentos';
    const seller = sanitizeText(body.seller, 60) || 'Vendedor do Cunene';
    const location = sanitizeText(body.location, 40) || 'Ondjiva';
    const desc = sanitizeText(body.desc, 400) || 'Produto disponível na Praça do Cunene.';
    const whatsapp = sanitizePhone(body.whatsapp);
    const mcxPhone = sanitizePhone(body.mcxPhone) || whatsapp;
    const iban = sanitizeText(body.iban, 42);

    let img: string | undefined;
    if (typeof body.img === 'string') {
      const trimmedImg = body.img.trim();
      if (
        (trimmedImg.startsWith('data:image/') && trimmedImg.length <= 650_000) ||
        trimmedImg.startsWith('/src/assets/images/')
      ) {
        img = trimmedImg;
      }
    }

    if (!name || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Indica um nome válido e um preço superior a 0 Kz.' });
      return;
    }

    const store = loadStore();
    const now = Date.now();
    const id = `prod-${now}-${crypto.randomBytes(2).toString('hex')}`;
    const payCode = slugifyCode(name);

    const product: Product = {
      id,
      name,
      cat,
      price: Math.round(price),
      seller,
      location,
      whatsapp: whatsapp || undefined,
      mcxPhone: mcxPhone || undefined,
      iban: iban || undefined,
      desc,
      img,
      svgPreset: 'default',
      payCode,
      createdAt: now,
    };

    const paymentLink: PaymentLinkPayload = {
      code: payCode,
      title: product.name,
      amount: product.price,
      seller: product.seller,
      location: product.location,
      whatsapp: product.whatsapp,
      mcxPhone: product.mcxPhone,
      iban: product.iban,
      desc: product.desc,
      img: product.img,
      svgPreset: product.svgPreset,
      productId: product.id,
      createdAt: now,
    };

    store.products.unshift(product);
    store.paymentLinks[payCode] = paymentLink;
    saveStore(store);

    res.status(201).json({ product, paymentLink });
  });

  // Consultar link direto de pagamento
  app.get('/api/payment-links/:code', (req, res) => {
    const code = sanitizeText(req.params.code, 64);
    const store = loadStore();
    const found = store.paymentLinks[code];
    if (found) {
      res.json({ paymentLink: found });
      return;
    }
    const matchingProduct = store.products.find((p) => p.payCode === code || p.id === code);
    if (matchingProduct) {
      const link: PaymentLinkPayload = {
        code: matchingProduct.payCode,
        title: matchingProduct.name,
        amount: matchingProduct.price,
        seller: matchingProduct.seller,
        location: matchingProduct.location,
        whatsapp: matchingProduct.whatsapp,
        mcxPhone: matchingProduct.mcxPhone,
        iban: matchingProduct.iban,
        desc: matchingProduct.desc,
        img: matchingProduct.img,
        svgPreset: matchingProduct.svgPreset,
        productId: matchingProduct.id,
        createdAt: matchingProduct.createdAt,
      };
      res.json({ paymentLink: link });
      return;
    }
    res.status(404).json({ error: 'Link de pagamento não encontrado.' });
  });

  // Gerar link direto de pagamento avulso ou de carrinho (sem conta)
  app.post('/api/payment-links', (req, res) => {
    const body = req.body ?? {};
    const title = sanitizeText(body.title, 100);
    const amount = Number(body.amount);
    const seller = sanitizeText(body.seller, 60) || 'Vendedor do Cunene';
    const location = sanitizeText(body.location, 40) || 'Ondjiva';
    const whatsapp = sanitizePhone(body.whatsapp);
    const mcxPhone = sanitizePhone(body.mcxPhone) || whatsapp;
    const iban = sanitizeText(body.iban, 42);
    const desc = sanitizeText(body.desc, 350);
    const productId = sanitizeText(body.productId, 64) || undefined;

    if (!title || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Preenche a descrição e o valor em Kz para gerar o link.' });
      return;
    }

    const items = Array.isArray(body.items)
      ? body.items.slice(0, 30).map((it: Record<string, unknown>) => ({
          name: sanitizeText(it.name, 80),
          price: Math.max(0, Math.round(Number(it.price) || 0)),
          qty: Math.max(1, Math.round(Number(it.qty) || 1)),
        }))
      : undefined;

    let img: string | undefined;
    if (typeof body.img === 'string' && body.img.startsWith('/src/assets/images/')) {
      img = body.img;
    }

    const store = loadStore();
    const code = slugifyCode(title);
    const paymentLink: PaymentLinkPayload = {
      code,
      title,
      amount: Math.round(amount),
      seller,
      location,
      whatsapp: whatsapp || undefined,
      mcxPhone: mcxPhone || undefined,
      iban: iban || undefined,
      desc: desc || undefined,
      img,
      productId,
      items,
      createdAt: Date.now(),
    };

    store.paymentLinks[code] = paymentLink;
    saveStore(store);

    res.status(201).json({ paymentLink });
  });

  // Confirmar pagamento / registar pedido com comprovativo
  app.post('/api/orders', (req, res) => {
    const body = req.body ?? {};
    const buyerName = sanitizeText(body.buyerName, 70);
    const buyerPhone = sanitizePhone(body.buyerPhone);
    const deliveryAddress = sanitizeText(body.deliveryAddress, 150) || 'Retirada combinada com o vendedor';
    const paymentMethod =
      body.paymentMethod === 'multicaixa' || body.paymentMethod === 'iban' || body.paymentMethod === 'entrega'
        ? body.paymentMethod
        : 'multicaixa';
    const total = Number(body.total);
    const seller = sanitizeText(body.seller, 60) || 'Praça do Cunene';
    const sellerWhatsapp = sanitizePhone(body.sellerWhatsapp);
    const payCode = sanitizeText(body.payCode, 64) || undefined;

    if (!buyerName || !buyerPhone || !Number.isFinite(total) || total <= 0) {
      res.status(400).json({ error: 'Indica o teu nome e número de telefone para confirmar o pedido.' });
      return;
    }

    const items = Array.isArray(body.items)
      ? body.items.slice(0, 30).map((it: Record<string, unknown>) => ({
          name: sanitizeText(it.name, 80),
          price: Math.max(0, Math.round(Number(it.price) || 0)),
          qty: Math.max(1, Math.round(Number(it.qty) || 1)),
          seller: sanitizeText(it.seller, 60) || seller,
        }))
      : [{ name: 'Pagamento Direto', price: Math.round(total), qty: 1, seller }];

    const order: OrderRecord = {
      id: `PC-${Math.floor(1000 + Math.random() * 9000)}`,
      payCode,
      buyerName,
      buyerPhone,
      deliveryAddress,
      paymentMethod,
      items,
      total: Math.round(total),
      seller,
      sellerWhatsapp: sellerWhatsapp || undefined,
      status: 'confirmado',
      createdAt: Date.now(),
    };

    const store = loadStore();
    store.orders.unshift(order);
    if (store.orders.length > 200) {
      store.orders = store.orders.slice(0, 200);
    }
    saveStore(store);

    res.status(201).json({ order });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Praça do Cunene a correr na porta ${PORT}`);
  });
}

startServer();
