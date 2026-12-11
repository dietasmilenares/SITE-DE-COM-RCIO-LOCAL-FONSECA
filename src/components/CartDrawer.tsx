import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Minus, Plus, Trash2, MessageCircle, Link2 } from 'lucide-react';
import type { CartItem } from '../types';
import { buildWhatsappLink, formatKz } from '../utils/paymentLink';
import { ProductVisual } from './ProductVisual';
import { DSButton, DSInput } from '../design-system/components';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onGenerateCartLink: (payload: {
    title: string;
    amount: number;
    seller: string;
    location: string;
    whatsapp?: string;
    items: Array<{ name: string; price: number; qty: number }>;
  }) => void;
  onCheckoutSuccess: () => void;
  showToast: (msg: string) => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onGenerateCartLink,
  onCheckoutSuccess,
  showToast,
}: CartDrawerProps) {
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const total = items.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const firstSeller = items[0]?.product.seller || 'Praça do Cunene';
  const firstLocation = items[0]?.product.location || 'Ondjiva';
  const sellerPhone = items[0]?.product.whatsapp;

  const whatsappMessage =
    items.length > 0
      ? `Olá Praça do Cunene! Sou ${clientName.trim() || 'um cliente'} (${clientPhone.trim() || 'sem número'}), quero comprar:\n` +
        items
          .map(
            (item) =>
              `- ${item.qty}x ${item.product.name} (${formatKz(item.product.price * item.qty)})`
          )
          .join('\n') +
        `\nTotal: ${formatKz(total)}`
      : '';

  function handleGenerateDirectLink() {
    if (items.length === 0) {
      showToast('O carrinho está vazio.');
      return;
    }
    const summaryTitle =
      items.length === 1
        ? items[0].product.name
        : `Pedido Praça do Cunene (${items.reduce((s, i) => s + i.qty, 0)} itens)`;
    onClose();
    onGenerateCartLink({
      title: summaryTitle,
      amount: total,
      seller: items.every((i) => i.product.seller === firstSeller)
        ? firstSeller
        : 'Vários vendedores — Praça do Cunene',
      location: firstLocation,
      whatsapp: sellerPhone,
      items: items.map((i) => ({
        name: i.product.name,
        price: i.product.price,
        qty: i.qty,
      })),
    });
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/55 dark:bg-black/75 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-[#121714] text-[#111311] dark:text-[#F3F5F3] w-full max-w-md h-full flex flex-col border-l border-[#E2E4DE] dark:border-[#242E28] shadow-[var(--shadow-elevated)]"
          >
            <div className="px-5 py-4 border-b border-[#E2E4DE] dark:border-[#242E28] flex items-center justify-between">
              <div>
                <h2
                  id="cart-drawer-title"
                  className="font-display text-lg font-bold text-[#111311] dark:text-[#F3F5F3]"
                >
                  O Meu Carrinho
                </h2>
                <p className="text-xs text-[#5C665E] dark:text-[#8FA094] tabular-nums">
                  {items.reduce((s, i) => s + i.qty, 0)} itens selecionados
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar carrinho"
                className="w-10 h-10 rounded-xl border border-[#E2E4DE] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#171E1A] flex items-center justify-center text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm font-semibold text-[#111311] dark:text-[#F3F5F3]">
                    O teu carrinho está vazio.
                  </p>
                  <p className="text-xs text-[#5C665E] dark:text-[#8FA094] mt-1">
                    Adiciona produtos frescos, roupas ou artigos da praça para encomendar.
                  </p>
                </div>
              ) : (
                items.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    className="flex gap-3 p-3 rounded-xl border border-[#E2E4DE] dark:border-[#242E28] bg-[#F7F7F5] dark:bg-[#171E1A]"
                  >
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EFEFE9] dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] shrink-0">
                      <ProductVisual
                        src={product.img}
                        alt={product.name}
                        category={product.cat}
                        svgPreset={product.svgPreset}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#111311] dark:text-[#F3F5F3] truncate">
                          {product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remover ${product.name}`}
                          className="text-[#5C665E] dark:text-[#8FA094] hover:text-red-600 dark:hover:text-red-400 p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#434B45] dark:text-[#C1CBC3] truncate">
                        {product.seller}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#CBD0C7] dark:border-[#35443B] rounded-lg bg-white dark:bg-[#121714]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label="Diminuir"
                            className="w-8 h-8 flex items-center justify-center text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label="Aumentar"
                            className="w-8 h-8 flex items-center justify-center text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[#15803D] dark:text-[#34D399] tabular-nums">
                          {formatKz(product.price * qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="px-5 py-4 border-t border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#121714] space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[#434B45] dark:text-[#C1CBC3]">
                    Total do Pedido
                  </span>
                  <span className="font-mono text-xl font-bold text-[#15803D] dark:text-[#34D399] tabular-nums">
                    {formatKz(total)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <DSInput
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Teu nome"
                  />
                  <DSInput
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Teu WhatsApp"
                    className="font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <DSButton
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleGenerateDirectLink}
                    className="w-full"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>Pagar ou Gerar Link Direto</span>
                  </DSButton>

                  <a
                    href={buildWhatsappLink(sellerPhone, whatsappMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (!clientName.trim() || !clientPhone.trim()) {
                        showToast('Preenche o teu nome e número para identificar o pedido.');
                      } else {
                        onCheckoutSuccess();
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-[#CBD0C7] dark:border-[#35443B] bg-white dark:bg-[#171E1A] hover:bg-[#EFEFE9] dark:hover:bg-[#1F2923] text-[#111311] dark:text-[#F3F5F3] text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#166534] dark:text-[#34D399]" />
                    <span>Finalizar no WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={onClearCart}
                    className="w-full py-2 text-xs font-medium text-[#5C665E] dark:text-[#8FA094] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    Limpar carrinho
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
