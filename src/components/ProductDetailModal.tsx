import { X, ShoppingBag, Link2, Check, Copy, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PaymentLinkPayload, Product } from '../types';
import { buildPaymentUrl, formatKz } from '../utils/paymentLink';
import { ProductVisual } from './ProductVisual';
import { DSButton } from '../design-system/components';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onOpenDirectPay: (payload: PaymentLinkPayload) => void;
  showToast: (msg: string) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onOpenDirectPay,
  showToast,
}: ProductDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/55 dark:bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-[#171E1A] text-[#111311] dark:text-[#F3F5F3] w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#E2E4DE] dark:border-[#242E28] shadow-[var(--shadow-elevated)]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2">
              <div className="aspect-[4/3] sm:aspect-auto sm:min-h-[340px] bg-[#EFEFE9] dark:bg-[#121714] border-b sm:border-b-0 sm:border-r border-[#E2E4DE] dark:border-[#242E28] relative">
                <ProductVisual
                  src={product.img}
                  alt={product.name}
                  category={product.cat}
                  svgPreset={product.svgPreset}
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar detalhes"
                  className="sm:hidden absolute top-3 right-3 w-10 h-10 rounded-xl bg-white/90 dark:bg-[#121714]/90 border border-[#E2E4DE] dark:border-[#35443B] flex items-center justify-center text-[#111311] dark:text-[#F3F5F3] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-[#5C665E] dark:text-[#8FA094]">
                      {product.cat} · {product.location}
                    </p>
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Fechar detalhes"
                      className="hidden sm:flex w-9 h-9 rounded-xl border border-[#E2E4DE] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#121714] items-center justify-center text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h2
                    id="pdp-title"
                    className="font-display text-2xl font-bold text-[#111311] dark:text-[#F3F5F3] mt-1.5"
                  >
                    {product.name}
                  </h2>

                  <p className="font-mono text-2xl font-bold text-[#15803D] dark:text-[#34D399] tabular-nums mt-2">
                    {formatKz(product.price)}
                  </p>

                  <div className="flex items-center gap-1.5 text-sm text-[#434B45] dark:text-[#C1CBC3] mt-3">
                    <MapPin className="w-4 h-4 text-[#5C665E] dark:text-[#8FA094] shrink-0" />
                    <span>
                      Vendido por{' '}
                      <strong className="font-semibold text-[#111311] dark:text-[#F3F5F3]">
                        {product.seller}
                      </strong>{' '}
                      em {product.location}
                    </span>
                  </div>

                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] leading-relaxed mt-4">
                    {product.desc}
                  </p>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-[#E2E4DE] dark:border-[#242E28]">
                  <DSButton
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => {
                      const paymentPayload: PaymentLinkPayload = {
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
                      onClose();
                      onOpenDirectPay(paymentPayload);
                    }}
                    className="w-full"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>Pagar Agora (Link Direto)</span>
                  </DSButton>

                  <DSButton
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={() => {
                      onAddToCart(product);
                      onClose();
                    }}
                    className="w-full"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Adicionar ao Carrinho</span>
                  </DSButton>

                  <button
                    type="button"
                    onClick={() => {
                      const paymentPayload: PaymentLinkPayload = {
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
                      const shareUrl = buildPaymentUrl(paymentPayload);
                      navigator.clipboard?.writeText(shareUrl);
                      setCopied(true);
                      showToast('Link direto de pagamento copiado!');
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copied ? 'Link direto copiado!' : 'Copiar link direto de pagamento'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
