import { MapPin, Check, UserPlus } from 'lucide-react';
import type { VendorSummary } from '../types';
import { DSButton, DSModal } from '../design-system/components';

interface VendorsModalProps {
  isOpen: boolean;
  vendors: VendorSummary[];
  followedVendors: string[];
  onToggleFollow: (vendorName: string) => void;
  onSelectVendor: (vendorName: string) => void;
  onClose: () => void;
}

export function VendorsModal({
  isOpen,
  vendors,
  followedVendors,
  onToggleFollow,
  onSelectVendor,
  onClose,
}: VendorsModalProps) {
  return (
    <DSModal
      isOpen={isOpen}
      onClose={onClose}
      titleId="vendors-modal-title"
      title="Vendedores da Praça"
      subtitle="Comerciantes locais de Ondjiva, Xangongo, Cahama e Cuanhama."
    >
      <div className="pt-2 divide-y divide-[#E2E4DE] dark:divide-[#242E28]">
        {vendors.map((vendor) => {
          const isFollowing = followedVendors.includes(vendor.name);
          return (
            <div key={vendor.name} className="py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-[#111311] dark:text-[#F3F5F3] truncate">
                  {vendor.name}
                </h3>
                <div className="flex items-center gap-2 text-xs text-[#5C665E] dark:text-[#8FA094] mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {vendor.location}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {vendor.productCount} {vendor.productCount === 1 ? 'produto' : 'produtos'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Avaliação {vendor.rating}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <DSButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onSelectVendor(vendor.name);
                    onClose();
                  }}
                >
                  Ver loja
                </DSButton>
                <DSButton
                  type="button"
                  variant={isFollowing ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => onToggleFollow(vendor.name)}
                  className={
                    isFollowing
                      ? 'border-[#166534] dark:border-[#34D399] text-[#166534] dark:text-[#34D399]'
                      : ''
                  }
                >
                  {isFollowing ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>{isFollowing ? 'A seguir' : 'Seguir'}</span>
                </DSButton>
              </div>
            </div>
          );
        })}
      </div>
    </DSModal>
  );
}

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSell: () => void;
}

export function AboutModal({ isOpen, onClose, onOpenSell }: AboutModalProps) {
  return (
    <DSModal
      isOpen={isOpen}
      onClose={onClose}
      titleId="about-modal-title"
      title="Sobre a Praça do Cunene"
      subtitle="Comércio digital para toda a província do Cunene"
    >
      <div className="pt-4 space-y-5">
        <div className="space-y-3 text-sm text-[#434B45] dark:text-[#C1CBC3] leading-relaxed">
          <p>
            A Praça do Cunene aproxima vendedores e compradores de Ondjiva, Xangongo, Cahama,
            Cuanhama e arredores num mercado simples, direto e gratuito.
          </p>
          <ul className="space-y-2 pt-1 text-[#111311] dark:text-[#F3F5F3]">
            <li>1. Qualquer pessoa publica produtos na hora, sem precisar criar conta.</li>
            <li>
              2. Cada produto gera automaticamente um link direto de pagamento para enviar no
              WhatsApp.
            </li>
            <li>
              3. Compra direta ao vendedor local com Multicaixa Express, IBAN ou pagamento na
              entrega.
            </li>
          </ul>
          <p className="pt-2 text-xs text-[#5C665E] dark:text-[#8FA094]">
            Criado por{' '}
            <strong className="text-[#111311] dark:text-[#F3F5F3] font-semibold">
              Fonseca da Costa
            </strong>{' '}
            — Feito em Angola, para o Cunene.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <DSButton
            type="button"
            variant="primary"
            size="lg"
            onClick={() => {
              onClose();
              onOpenSell();
            }}
            className="flex-1"
          >
            Publicar Produto Agora
          </DSButton>
          <DSButton type="button" variant="secondary" size="lg" onClick={onClose}>
            Fechar
          </DSButton>
        </div>
      </div>
    </DSModal>
  );
}
