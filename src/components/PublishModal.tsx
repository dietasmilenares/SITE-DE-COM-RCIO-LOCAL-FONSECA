import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, Check, Copy, ExternalLink, MessageCircle, Link2 } from 'lucide-react';
import type { PaymentLinkPayload, Product, ProductCategory } from '../types';
import { buildPaymentUrl, buildWhatsappLink, compressImageFile, formatKz } from '../utils/paymentLink';
import { DSButton, DSInput, DSModal, DSSelect, DSTextarea } from '../design-system/components';

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublished: (product: Product, paymentLink: PaymentLinkPayload) => void;
  onOpenPaymentPage: (payload: PaymentLinkPayload) => void;
  showToast: (msg: string) => void;
}

const CATEGORIES: ProductCategory[] = ['Alimentos', 'Roupas', 'Beleza', 'Casa', 'Eletrónica'];
const LOCATIONS = ['Ondjiva', 'Xangongo', 'Cahama', 'Cuanhama', 'Namacunde', 'Cuvelai'];

export function PublishModal({
  isOpen,
  onClose,
  onPublished,
  onOpenPaymentPage,
  showToast,
}: PublishModalProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [cat, setCat] = useState<ProductCategory>('Alimentos');
  const [seller, setSeller] = useState('');
  const [location, setLocation] = useState('Ondjiva');
  const [whatsapp, setWhatsapp] = useState('');
  const [mcxPhone, setMcxPhone] = useState('');
  const [iban, setIban] = useState('');
  const [desc, setDesc] = useState('');
  const [imgData, setImgData] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [createdResult, setCreatedResult] = useState<{
    product: Product;
    link: PaymentLinkPayload;
    url: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setImgData(compressed);
    } catch {
      showToast('Não foi possível carregar a foto selecionada.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const numericPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Indica o nome do produto e um preço válido em Kz.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          price: numericPrice,
          cat,
          seller: seller.trim() || 'Vendedor do Cunene',
          location,
          whatsapp: whatsapp.trim(),
          mcxPhone: mcxPhone.trim() || whatsapp.trim(),
          iban: iban.trim(),
          desc: desc.trim() || 'Produto disponível na Praça do Cunene.',
          img: imgData || undefined,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Erro ao publicar produto.');
      }

      const data = (await response.json()) as {
        product: Product;
        paymentLink: PaymentLinkPayload;
      };
      const shareUrl = buildPaymentUrl(data.paymentLink);
      setCreatedResult({ product: data.product, link: data.paymentLink, url: shareUrl });
      onPublished(data.product, data.paymentLink);
      showToast('Produto publicado e link de pagamento criado!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao publicar. Tenta novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopy() {
    if (!createdResult) return;
    navigator.clipboard?.writeText(createdResult.url);
    setCopied(true);
    showToast('Link direto copiado!');
    setTimeout(() => setCopied(false), 2000);
  }

  function resetAndClose() {
    setName('');
    setPrice('');
    setCat('Alimentos');
    setSeller('');
    setLocation('Ondjiva');
    setWhatsapp('');
    setMcxPhone('');
    setIban('');
    setDesc('');
    setImgData('');
    setError('');
    setCreatedResult(null);
    onClose();
  }

  return (
    <DSModal
      isOpen={isOpen}
      onClose={resetAndClose}
      titleId="publish-modal-title"
      title={createdResult ? 'Produto publicado na praça' : 'Publicar produto na hora'}
      subtitle={
        createdResult
          ? 'Já está visível para todos e com link direto de pagamento.'
          : 'Sem conta nem registo: publica e recebe logo o link de pagamento.'
      }
    >
      {createdResult ? (
        <div className="pt-5 space-y-5">
          <div className="p-4 rounded-xl bg-[#F7F7F5] dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#5C665E] dark:text-[#8FA094]">
                  {createdResult.product.cat} · {createdResult.product.location}
                </p>
                <p className="font-display font-semibold text-[#111311] dark:text-[#F3F5F3] mt-0.5">
                  {createdResult.product.name}
                </p>
                <p className="text-sm text-[#434B45] dark:text-[#C1CBC3]">
                  {createdResult.product.seller}
                </p>
              </div>
              <p className="font-mono text-lg font-semibold text-[#15803D] dark:text-[#34D399] tabular-nums shrink-0">
                {formatKz(createdResult.product.price)}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5">
              Link direto de pagamento para enviar ao cliente
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-3 py-2.5 rounded-xl border border-[#CBD0C7] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#121714] font-mono text-xs text-[#434B45] dark:text-[#C1CBC3] truncate">
                {createdResult.url}
              </div>
              <DSButton type="button" variant="secondary" size="md" onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </DSButton>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={buildWhatsappLink(
                undefined,
                `Olá! Já podes pagar "${createdResult.product.name}" (${formatKz(createdResult.product.price)}) diretamente neste link da Praça do Cunene:\n${createdResult.url}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-[#166534] hover:bg-[#14532D] dark:bg-[#047857] dark:hover:bg-[#065F46] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Partilhar no WhatsApp</span>
            </a>

            <DSButton
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                const linkToOpen = createdResult.link;
                resetAndClose();
                onOpenPaymentPage(linkToOpen);
              }}
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir Pagamento</span>
            </DSButton>
          </div>

          <button
            type="button"
            onClick={() => setCreatedResult(null)}
            className="w-full py-2 text-sm font-medium text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white cursor-pointer"
          >
            Publicar outro produto
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="pt-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pub-name"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Nome do produto *
              </label>
              <DSInput
                id="pub-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Fuba de Milho 10kg"
              />
            </div>

            <div>
              <label
                htmlFor="pub-price"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Preço (Kz) *
              </label>
              <DSInput
                id="pub-price"
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ex: 5000"
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pub-cat"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Categoria
              </label>
              <DSSelect
                id="pub-cat"
                value={cat}
                onChange={(e) => setCat(e.target.value as ProductCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </DSSelect>
            </div>

            <div>
              <label
                htmlFor="pub-loc"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Município / Local
              </label>
              <DSSelect
                id="pub-loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </DSSelect>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pub-seller"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                Teu nome ou loja
              </label>
              <DSInput
                id="pub-seller"
                type="text"
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                placeholder="Ex: Mamã Rosa"
              />
            </div>

            <div>
              <label
                htmlFor="pub-whatsapp"
                className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
              >
                WhatsApp / Multicaixa Express
              </label>
              <DSInput
                id="pub-whatsapp"
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Ex: 923 456 789"
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pub-iban"
              className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
            >
              IBAN para transferência (opcional)
            </label>
            <DSInput
              id="pub-iban"
              type="text"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="Ex: AO06 0040 0000 ..."
              className="font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="pub-desc"
              className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5"
            >
              Descrição curta
            </label>
            <DSTextarea
              id="pub-desc"
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Qualidade, peso, entrega ou ponto de encontro..."
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#111311] dark:text-[#F3F5F3] mb-1.5">
              Foto do produto (opcional)
            </span>
            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed border-[#CBD0C7] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#121714] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] cursor-pointer transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <Upload className="w-4 h-4 text-[#434B45] dark:text-[#C1CBC3] shrink-0" />
                <span className="text-sm text-[#434B45] dark:text-[#C1CBC3] truncate">
                  {imgData ? 'Foto carregada e pronta' : 'Escolher foto do telefone ou galeria'}
                </span>
              </div>
              {imgData && (
                <img
                  src={imgData}
                  alt="Pré-visualização"
                  className="w-10 h-10 rounded-lg object-cover border border-[#E2E4DE] dark:border-[#242E28] shrink-0"
                />
              )}
              <input type="file" accept="image/*" onChange={handleImageChange} className="sr-only" />
            </label>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <DSButton type="submit" variant="primary" size="lg" disabled={submitting} className="flex-1">
              <Link2 className="w-4 h-4" />
              <span>{submitting ? 'A publicar...' : 'Publicar e Gerar Link'}</span>
            </DSButton>
            <DSButton type="button" variant="secondary" size="lg" onClick={resetAndClose}>
              Cancelar
            </DSButton>
          </div>
        </form>
      )}
    </DSModal>
  );
}
