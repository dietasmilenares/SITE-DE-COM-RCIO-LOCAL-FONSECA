export type ProductCategory = 'Alimentos' | 'Roupas' | 'Beleza' | 'Casa' | 'Eletrónica';

export type FilterCategory = 'Todos' | ProductCategory;

export type SvgPreset = 'panela' | 'batata' | 'default';

export interface Product {
  id: string;
  name: string;
  cat: ProductCategory;
  price: number;
  seller: string;
  location: string;
  whatsapp?: string;
  mcxPhone?: string;
  iban?: string;
  desc: string;
  img?: string;
  svgPreset?: SvgPreset;
  payCode: string;
  createdAt: number;
}

export interface CartItem {
  product: Product;
  qty: number;
}

export interface PaymentLinkItem {
  name: string;
  price: number;
  qty: number;
}

export interface PaymentLinkPayload {
  code: string;
  title: string;
  amount: number;
  seller: string;
  location: string;
  whatsapp?: string;
  mcxPhone?: string;
  iban?: string;
  desc?: string;
  img?: string;
  svgPreset?: SvgPreset;
  productId?: string;
  items?: PaymentLinkItem[];
  createdAt: number;
}

export type PaymentMethod = 'multicaixa' | 'iban' | 'entrega';

export interface OrderRecord {
  id: string;
  payCode?: string;
  buyerName: string;
  buyerPhone: string;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  items: Array<{ name: string; price: number; qty: number; seller: string }>;
  total: number;
  seller: string;
  sellerWhatsapp?: string;
  status: 'confirmado';
  createdAt: number;
}

export interface VendorSummary {
  name: string;
  location: string;
  productCount: number;
  rating: string;
  whatsapp?: string;
}
