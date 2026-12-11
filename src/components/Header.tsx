import { ShoppingBag, Menu, X, Sun, Moon } from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from '../design-system/theme';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenSell: () => void;
  onOpenPayLinkGenerator: () => void;
  onOpenVendors: () => void;
  onOpenAbout: () => void;
  onResetView: () => void;
}

export function Header({
  cartCount,
  onOpenCart,
  onOpenSell,
  onOpenPayLinkGenerator,
  onOpenVendors,
  onOpenAbout,
  onResetView,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-glass)] backdrop-blur-md border-b border-[#E2E4DE] dark:border-[#242E28] transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zona 1: Marca única em uma linha */}
        <button
          type="button"
          onClick={onResetView}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111311] dark:text-[#F3F5F3] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded-lg px-1 -ml-1"
        >
          Praça do Cunene
        </button>

        {/* Zona 2: Links de navegação concisos em uma linha */}
        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#434B45] dark:text-[#C1CBC3]"
          aria-label="Navegação principal"
        >
          <button
            type="button"
            onClick={onResetView}
            className="hover:text-[#111311] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded"
          >
            Explorar
          </button>
          <button
            type="button"
            onClick={onOpenSell}
            className="hover:text-[#111311] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded"
          >
            Vender
          </button>
          <button
            type="button"
            onClick={onOpenPayLinkGenerator}
            className="hover:text-[#111311] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded"
          >
            Pagamentos
          </button>
          <button
            type="button"
            onClick={onOpenVendors}
            className="hover:text-[#111311] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded"
          >
            Vendedores
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="hover:text-[#111311] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 focus-visible:outline-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399] rounded"
          >
            Sobre
          </button>
        </nav>

        {/* Zona 3: Ação primária + alternância acessível de tema */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            title={theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#E2E4DE] dark:border-[#35443B] bg-white dark:bg-[#171E1A] text-[#434B45] dark:text-[#C1CBC3] hover:text-[#111311] dark:hover:text-white hover:bg-[#EFEFE9] dark:hover:bg-[#1F2923] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#166534] hover:bg-[#14532D] dark:bg-[#047857] dark:hover:bg-[#065F46] text-white text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] dark:focus-visible:outline-[#34D399]"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Carrinho</span>
            <span className="tabular-nums font-mono text-xs bg-white/20 px-1.5 py-0.5 rounded-md">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#E2E4DE] dark:border-[#35443B] bg-white dark:bg-[#171E1A] text-[#111311] dark:text-[#F3F5F3] cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-[#E2E4DE] dark:border-[#242E28] bg-white dark:bg-[#121714] px-4 py-3 flex flex-col gap-1"
          >
            <button
              type="button"
              onClick={() => {
                onResetView();
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] min-h-[44px]"
            >
              Explorar Mercado
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenSell();
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] min-h-[44px]"
            >
              Publicar Produto (Sem Conta)
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenPayLinkGenerator();
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] min-h-[44px]"
            >
              Gerar Link de Pagamento
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenVendors();
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] min-h-[44px]"
            >
              Vendedores da Praça
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenAbout();
                setMobileMenuOpen(false);
              }}
              className="text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#111311] dark:text-[#F3F5F3] hover:bg-[#EFEFE9] dark:hover:bg-[#1D2520] min-h-[44px]"
            >
              Sobre a Praça
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
