import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, Plus, Link2, ArrowRight, X } from 'lucide-react';
import { SEED_PRODUCTS } from './data/seedProducts';
import type {
  CartItem,
  FilterCategory,
  PaymentLinkItem,
  PaymentLinkPayload,
  Product,
  VendorSummary,
} from './types';
import { formatKz, parsePaymentParams } from './utils/paymentLink';
import { DSButton, SkeletonProductCard } from './design-system/components';
import { Header } from './components/Header';
import { ProductVisual } from './components/ProductVisual';
import { PublishModal } from './components/PublishModal';
import { PaymentLinkModal } from './components/PaymentLinkModal';
import { DirectCheckoutView } from './components/DirectCheckoutView';
import { CartDrawer } from './components/CartDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AboutModal, VendorsModal } from './components/VendorsAndAboutModals';

const CATEGORIES: FilterCategory[] = [
  'Todos',
  'Alimentos',
  'Roupas',
  'Beleza',
  'Casa',
  'Eletrónica',
];

const CART_STORAGE_KEY = 'praca_cunene_cart_v1';
const FOLLOW_STORAGE_KEY = 'praca_cunene_followed_v1';

export default function App() {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('Todos');
  const [activeVendorFilter, setActiveVendorFilter] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [followedVendors, setFollowedVendors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FOLLOW_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [activePaymentLink, setActivePaymentLink] = useState<PaymentLinkPayload | null>(null);
  const [loadingPaymentPage, setLoadingPaymentPage] = useState(false);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSellOpen, setIsSellOpen] = useState(false);
  const [isVendorsOpen, setIsVendorsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [payLinkModalConfig, setPayLinkModalConfig] = useState<{
    open: boolean;
    initialData: {
      title: string;
      amount: number;
      seller: string;
      location: string;
      whatsapp?: string;
      mcxPhone?: string;
      iban?: string;
      desc?: string;
      img?: string;
      productId?: string;
      items?: PaymentLinkItem[];
      existingCode?: string;
    } | null;
  }>({ open: false, initialData: null });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
  }

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(FOLLOW_STORAGE_KEY, JSON.stringify(followedVendors));
    } catch {
      // Ignore storage quota errors
    }
  }, [followedVendors]);

  // Carregar produtos do servidor ao iniciar
  useEffect(() => {
    let cancelled = false;
    async function fetchProducts() {
      try {
        const res = await fetch('/api/products');
        if (!res.ok) throw new Error('Falha ao carregar catálogo');
        const data = (await res.json()) as { products?: Product[] };
        if (!cancelled && Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
        }
      } catch {
        // Mantém SEED_PRODUCTS se a rede estiver indisponível
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    }
    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  // Resolver link direto de pagamento via URL (?pagar=...)
  useEffect(() => {
    const { code, fallback } = parsePaymentParams();
    if (!code) return;

    let cancelled = false;
    async function resolveLink() {
      setLoadingPaymentPage(true);
      if (fallback) {
        setActivePaymentLink(fallback);
      }
      try {
        const res = await fetch(`/api/payment-links/${encodeURIComponent(code!)}`);
        if (res.ok) {
          const data = (await res.json()) as { paymentLink?: PaymentLinkPayload };
          if (!cancelled && data.paymentLink) {
            setActivePaymentLink(data.paymentLink);
          }
        }
      } catch {
        // Fallback compacto já carregado acima
      } finally {
        if (!cancelled) setLoadingPaymentPage(false);
      }
    }
    resolveLink();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = activeCategory === 'Todos' || p.cat === activeCategory;
      const matchesVendor = !activeVendorFilter || p.seller === activeVendorFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.seller.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.cat.toLowerCase().includes(q);
      return matchesCat && matchesVendor && matchesQuery;
    });
  }, [products, searchQuery, activeCategory, activeVendorFilter]);

  const vendorsList: VendorSummary[] = useMemo(() => {
    const map = new Map<string, VendorSummary>();
    for (const p of products) {
      const existing = map.get(p.seller);
      if (existing) {
        existing.productCount += 1;
      } else {
        map.set(p.seller, {
          name: p.seller,
          location: p.location,
          productCount: 1,
          rating: p.seller === 'Loja Júlia' ? '5.0' : '4.9',
          whatsapp: p.whatsapp,
        });
      }
    }
    return Array.from(map.values());
  }, [products]);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  function addToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    showToast(`${product.name} adicionado ao carrinho`);
  }

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function removeCartItem(productId: string) {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }

  function toggleFollowVendor(vendorName: string) {
    setFollowedVendors((prev) => {
      const exists = prev.includes(vendorName);
      const next = exists ? prev.filter((v) => v !== vendorName) : [...prev, vendorName];
      showToast(exists ? `Deixaste de seguir ${vendorName}` : `A seguir ${vendorName}`);
      return next;
    });
  }

  function openPaymentPage(payload: PaymentLinkPayload) {
    setActivePaymentLink(payload);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('pagar', payload.code);
      window.history.pushState({}, '', url.toString());
    } catch {
      // Ignora caso pushState não seja suportado
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function returnToMarketplace() {
    setActivePaymentLink(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('pagar');
      url.searchParams.delete('d');
      window.history.pushState({}, '', url.pathname);
    } catch {
      // Ignora
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleProductPublished(product: Product) {
    setProducts((prev) => [product, ...prev]);
    setActiveCategory('Todos');
    setActiveVendorFilter(null);
  }

  function openProductPayLinkModal(product: Product) {
    setPayLinkModalConfig({
      open: true,
      initialData: {
        title: product.name,
        amount: product.price,
        seller: product.seller,
        location: product.location,
        whatsapp: product.whatsapp,
        mcxPhone: product.mcxPhone,
        iban: product.iban,
        desc: product.desc,
        img: product.img,
        productId: product.id,
        existingCode: product.payCode,
      },
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] dark:bg-[#0A0D0B] text-[#111311] dark:text-[#F3F5F3] transition-colors duration-200">
      <Header
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSell={() => setIsSellOpen(true)}
        onOpenPayLinkGenerator={() =>
          setPayLinkModalConfig({ open: true, initialData: null })
        }
        onOpenVendors={() => setIsVendorsOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        onResetView={() => {
          returnToMarketplace();
          setActiveCategory('Todos');
          setActiveVendorFilter(null);
          setSearchQuery('');
        }}
      />

      {activePaymentLink ? (
        loadingPaymentPage ? (
          <div className="flex-1 flex items-center justify-center p-12 text-sm text-[#434B45] dark:text-[#C1CBC3]">
            A carregar dados do pagamento...
          </div>
        ) : (
          <div className="flex-1">
            <DirectCheckoutView
              paymentLink={activePaymentLink}
              onBackToMarket={returnToMarketplace}
              showToast={showToast}
            />
          </div>
        )
      ) : (
        <main className="flex-1">
          {/* Secção 1: Hero Futurista e Arquitetural */}
          <section className="relative overflow-hidden border-b border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#121714] transition-colors duration-200">
            {/* Aura de iluminação sutil no canto superior */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 right-0 w-[560px] h-[420px] rounded-full bg-[#166534]/[0.06] dark:bg-[#10B981]/[0.08] blur-3xl"
            />

            <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 flex flex-col justify-center space-y-5"
                >
                  <p className="text-xs font-medium tracking-wide text-[#5C665E] dark:text-[#8FA094]">
                    Ondjiva · Xangongo · Cahama · Cuanhama
                  </p>

                  <h1 className="font-display text-[clamp(2.15rem,4vw,3.4rem)] font-bold tracking-tight text-[#111311] dark:text-[#F3F5F3] leading-[1.08] text-balance">
                    O mercado aberto do Cunene, pronto na hora.
                  </h1>

                  <p className="text-base text-[#434B45] dark:text-[#C1CBC3] max-w-xl leading-relaxed">
                    Qualquer vendedor publica o seu produto sem criar conta e gera de imediato um
                    link direto de pagamento para partilhar com os clientes.
                  </p>

                  {/* Pesquisa elevada com foco preciso */}
                  <div className="relative max-w-xl">
                    <Search className="w-4 h-4 text-[#5C665E] dark:text-[#8FA094] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Pesquisar milho, tomate, vestido, telefone, vendedor..."
                      aria-label="Pesquisar produtos"
                      className="w-full pl-11 pr-4 py-3.5 min-h-[48px] rounded-xl border border-[#CBD0C7] dark:border-[#35443B] bg-[#F7F7F5] dark:bg-[#0A0D0B] text-sm text-[#111311] dark:text-[#F3F5F3] placeholder:text-[#5C665E] dark:placeholder:text-[#8FA094] focus:outline-none focus:border-[#166534] dark:focus:border-[#34D399] focus:bg-white dark:focus:bg-[#121714] focus:ring-2 focus:ring-[#166534]/15 dark:focus:ring-[#34D399]/20 transition-all"
                    />
                  </div>

                  {/* 1 CTA Primário + Ação Secundária Discreta */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <DSButton
                      type="button"
                      variant="primary"
                      size="lg"
                      onClick={() => setIsSellOpen(true)}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Publicar Produto Sem Conta</span>
                    </DSButton>

                    <DSButton
                      type="button"
                      variant="secondary"
                      size="lg"
                      onClick={() =>
                        setPayLinkModalConfig({ open: true, initialData: null })
                      }
                    >
                      <Link2 className="w-4 h-4 text-[#166534] dark:text-[#34D399]" />
                      <span>Gerar Link de Pagamento</span>
                    </DSButton>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6"
                >
                  <div className="relative aspect-[16/9] lg:aspect-auto lg:h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#E2E4DE] dark:border-[#242E28] bg-[#EFEFE9] dark:bg-[#171E1A] shadow-[var(--shadow-card)]">
                    <img
                      src="/src/assets/images/hero_praca_cunene_1796771058357.jpg"
                      alt="Mercado local da Praça do Cunene com cestos de milho fresco, tomates e panos africanos"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
                      <div>
                        <p className="text-xs font-medium text-white/80">
                          Comércio local em direto
                        </p>
                        <p className="font-display text-base sm:text-lg font-semibold leading-snug">
                          Publicação instantânea e pagamento direto ao vendedor
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* Secção 2: Catálogo com Filtros Segmentados e Grelha Uniforme */}
          <section id="catalogo" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E2E4DE] dark:border-[#242E28]">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEFE9] dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] overflow-x-auto max-w-full"
                role="tablist"
                aria-label="Filtrar por categoria"
              >
                {CATEGORIES.map((category) => {
                  const active = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveCategory(category)}
                      className={`relative px-3.5 py-2 min-h-[40px] rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] ${
                        active
                          ? 'text-white dark:text-[#111311]'
                          : 'text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-category-pill"
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute inset-0 rounded-lg bg-[#111311] dark:bg-[#F3F5F3]"
                        />
                      )}
                      <span className="relative z-10">{category}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs text-[#5C665E] dark:text-[#8FA094]">
                {activeVendorFilter && (
                  <button
                    type="button"
                    onClick={() => setActiveVendorFilter(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-white dark:bg-[#171E1A] border border-[#CBD0C7] dark:border-[#35443B] text-[#111311] dark:text-[#F3F5F3] font-medium hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] cursor-pointer"
                  >
                    <span>Loja: {activeVendorFilter}</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <span className="tabular-nums font-medium">
                  {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'produto disponível' : 'produtos disponíveis'}
                </span>
              </div>
            </div>

            {loadingProducts && products.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonProductCard key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] rounded-2xl mt-6 p-8 shadow-[var(--shadow-card)]">
                <p className="font-display text-lg font-semibold text-[#111311] dark:text-[#F3F5F3]">
                  Nenhum produto encontrado com este filtro.
                </p>
                <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] mt-1">
                  Limpa a pesquisa ou publica o teu próprio produto agora mesmo sem conta.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <DSButton
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('Todos');
                      setActiveVendorFilter(null);
                    }}
                  >
                    Ver todos os produtos
                  </DSButton>
                  <DSButton type="button" variant="primary" onClick={() => setIsSellOpen(true)}>
                    Publicar Produto
                  </DSButton>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {filteredProducts.map((product, index) => (
                  <motion.article
                    key={product.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(index * 0.03, 0.18),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] hover:border-[#CBD0C7] dark:hover:border-[#35443B] rounded-2xl overflow-hidden flex flex-col shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="aspect-[4/3] w-full bg-[#EFEFE9] dark:bg-[#171E1A] border-b border-[#E2E4DE] dark:border-[#242E28] overflow-hidden cursor-pointer block text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399]"
                    >
                      <ProductVisual
                        src={product.img}
                        alt={product.name}
                        category={product.cat}
                        svgPreset={product.svgPreset}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#5C665E] dark:text-[#8FA094] truncate">
                          {product.cat} · {product.location}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="text-left block w-full mt-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded"
                        >
                          <h2 className="font-display text-base font-semibold text-[#111311] dark:text-[#F3F5F3] group-hover:text-[#166534] dark:group-hover:text-[#34D399] transition-colors line-clamp-1">
                            {product.name}
                          </h2>
                        </button>
                        <p className="text-xs text-[#434B45] dark:text-[#C1CBC3] mt-0.5 truncate">
                          {product.seller}
                        </p>
                        <p className="font-mono text-base font-bold text-[#15803D] dark:text-[#34D399] tabular-nums mt-2.5">
                          {formatKz(product.price)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-[#E2E4DE] dark:border-[#242E28]">
                        <DSButton
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => addToCart(product)}
                          className="flex-1"
                        >
                          + Adicionar
                        </DSButton>
                        <DSButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => openProductPayLinkModal(product)}
                          title="Gerar ou partilhar link direto de pagamento"
                          aria-label={`Link direto de pagamento para ${product.name}`}
                        >
                          <Link2 className="w-3.5 h-3.5 text-[#166534] dark:text-[#34D399]" />
                          <span>Link</span>
                        </DSButton>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </section>

          {/* Secção 3: Como Funciona a Publicação Sem Conta e Pagamento Direto */}
          <section className="border-t border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#121714] transition-colors duration-200">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111311] dark:text-[#F3F5F3]">
                    Vende em segundos, sem criar conta
                  </h2>
                  <p className="text-sm sm:text-base text-[#434B45] dark:text-[#C1CBC3] mt-1.5 max-w-xl">
                    Pensado para os comerciantes de Ondjiva, Xangongo, Cahama e Cuanhama receberem
                    encomendas e pagamentos de forma direta.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSellOpen(true)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] dark:text-[#34D399] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer py-2"
                >
                  <span>Publicar primeiro produto</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="pt-4 border-t border-[#E2E4DE] dark:border-[#242E28] space-y-2">
                  <p className="font-mono text-xs font-semibold text-[#15803D] dark:text-[#34D399]">
                    01
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#111311] dark:text-[#F3F5F3]">
                    Publica o produto na hora
                  </h3>
                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] leading-relaxed">
                    Escreve o nome, preço em Kwanzas, município e foto opcional. Fica visível
                    imediatamente no catálogo para toda a praça.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E4DE] dark:border-[#242E28] space-y-2">
                  <p className="font-mono text-xs font-semibold text-[#15803D] dark:text-[#34D399]">
                    02
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#111311] dark:text-[#F3F5F3]">
                    Gera um link direto de pagamento
                  </h3>
                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] leading-relaxed">
                    Cada produto publicado ou cobrança avulsa cria um link único pronto a copiar e
                    enviar pelo WhatsApp ou SMS.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E4DE] dark:border-[#242E28] space-y-2">
                  <p className="font-mono text-xs font-semibold text-[#15803D] dark:text-[#34D399]">
                    03
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#111311] dark:text-[#F3F5F3]">
                    Recebe por Express, IBAN ou na entrega
                  </h3>
                  <p className="text-sm text-[#434B45] dark:text-[#C1CBC3] leading-relaxed">
                    O cliente abre o link, escolhe como pagar, gera o comprovativo do pedido e
                    envia-te diretamente no WhatsApp.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="border-t border-[#E2E4DE] dark:border-[#242E28] bg-[#F7F7F5] dark:bg-[#0A0D0B] transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C665E] dark:text-[#8FA094]">
          <p>
            Praça do Cunene © 2026 — Criado por Fonseca da Costa · Feito em Angola, para o Cunene
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setIsSellOpen(true)}
              className="hover:text-[#111311] dark:hover:text-[#F3F5F3] transition-colors cursor-pointer py-1"
            >
              Vender Produto
            </button>
            <button
              type="button"
              onClick={() => setPayLinkModalConfig({ open: true, initialData: null })}
              className="hover:text-[#111311] dark:hover:text-[#F3F5F3] transition-colors cursor-pointer py-1"
            >
              Link de Pagamento
            </button>
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="hover:text-[#111311] dark:hover:text-[#F3F5F3] transition-colors cursor-pointer py-1"
            >
              Sobre
            </button>
          </div>
        </div>
      </footer>

      {/* Modais e Gavetas */}
      <PublishModal
        isOpen={isSellOpen}
        onClose={() => setIsSellOpen(false)}
        onPublished={(product) => handleProductPublished(product)}
        onOpenPaymentPage={openPaymentPage}
        showToast={showToast}
      />

      <PaymentLinkModal
        isOpen={payLinkModalConfig.open}
        initialData={payLinkModalConfig.initialData}
        onClose={() => setPayLinkModalConfig({ open: false, initialData: null })}
        onOpenPaymentPage={openPaymentPage}
        showToast={showToast}
      />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
        onOpenDirectPay={openPaymentPage}
        showToast={showToast}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => {
          setCart([]);
          showToast('Carrinho limpo');
        }}
        onGenerateCartLink={(data) =>
          setPayLinkModalConfig({ open: true, initialData: data })
        }
        onCheckoutSuccess={() => {
          setCart([]);
          setIsCartOpen(false);
          showToast('Pedido enviado para o WhatsApp!');
        }}
        showToast={showToast}
      />

      <VendorsModal
        isOpen={isVendorsOpen}
        vendors={vendorsList}
        followedVendors={followedVendors}
        onToggleFollow={toggleFollowVendor}
        onSelectVendor={(vendorName) => {
          returnToMarketplace();
          setActiveVendorFilter(vendorName);
          setActiveCategory('Todos');
        }}
        onClose={() => setIsVendorsOpen(false)}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        onOpenSell={() => setIsSellOpen(true)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111311] dark:bg-[#F3F5F3] text-white dark:text-[#111311] text-sm font-medium shadow-[var(--shadow-elevated)] border border-white/10 dark:border-black/10"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
