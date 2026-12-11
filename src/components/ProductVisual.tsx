import { useState } from 'react';
import { Package, ShoppingBag, Smartphone, Sparkles, Utensils, Home } from 'lucide-react';
import type { ProductCategory, SvgPreset } from '../types';

interface ProductVisualProps {
  src?: string;
  alt: string;
  category?: ProductCategory;
  svgPreset?: SvgPreset;
  className?: string;
}

function CustomSvgIllustration({
  preset,
  category,
  title,
}: {
  preset?: SvgPreset;
  category?: ProductCategory;
  title: string;
}) {
  if (preset === 'panela') {
    return (
      <div className="w-full h-full bg-[#EFEFE9] dark:bg-[#171E1A] flex flex-col items-center justify-center p-6 select-none transition-colors">
        <svg viewBox="0 0 180 130" className="w-36 h-28" aria-hidden="true">
          <ellipse cx="90" cy="108" rx="52" ry="7" className="fill-[#D6D3CD] dark:fill-[#0A0D0B]" />
          <path
            d="M40 52 H140 L132 98 C131 103 126 106 121 106 H59 C54 106 49 103 48 98 Z"
            fill="#A8A29E"
            stroke="#44403C"
            strokeWidth="2.5"
          />
          <path d="M44 52 H136 V60 H44 Z" fill="#D6D3D1" stroke="#44403C" strokeWidth="2" />
          <path d="M26 58 C26 52 38 52 40 58" fill="none" stroke="#57534E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M140 58 C142 52 154 52 154 58" fill="none" stroke="#57534E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M48 44 C52 34 128 34 132 44 Z" fill="#E7E5E4" stroke="#44403C" strokeWidth="2.5" />
          <rect x="81" y="25" width="18" height="9" rx="3" fill="#44403C" />
          <line x1="62" y1="68" x2="66" y2="96" stroke="#F5F5F4" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        </svg>
        <span className="text-xs font-medium text-[#434B45] dark:text-[#C1CBC3] mt-1 truncate max-w-full">
          {title}
        </span>
      </div>
    );
  }

  if (preset === 'batata') {
    return (
      <div className="w-full h-full bg-[#F1EBE2] dark:bg-[#1A1815] flex flex-col items-center justify-center p-6 select-none transition-colors">
        <svg viewBox="0 0 180 130" className="w-36 h-28" aria-hidden="true">
          <ellipse cx="90" cy="108" rx="56" ry="8" className="fill-[#DDD5C7] dark:fill-[#0A0D0B]" />
          <path
            d="M38 82 C36 62 70 46 104 54 C126 59 138 74 130 88 C122 102 82 104 56 96 C43 92 39 88 38 82 Z"
            fill="#9A3412"
            stroke="#431407"
            strokeWidth="2.2"
          />
          <path
            d="M62 66 C76 58 112 58 134 72 C148 80 144 96 124 98 C100 100 68 92 58 80 C54 74 56 69 62 66 Z"
            fill="#C2410C"
            stroke="#431407"
            strokeWidth="2.2"
          />
          <path
            d="M84 48 C96 42 124 46 130 58 C134 65 120 72 100 68 C84 64 76 54 84 48 Z"
            fill="#EA580C"
            stroke="#431407"
            strokeWidth="2.2"
          />
          <circle cx="96" cy="79" r="2" fill="#431407" opacity="0.5" />
          <circle cx="114" cy="84" r="2" fill="#431407" opacity="0.5" />
          <circle cx="76" cy="86" r="1.5" fill="#431407" opacity="0.5" />
        </svg>
        <span className="text-xs font-medium text-[#434B45] dark:text-[#C1CBC3] mt-1 truncate max-w-full">
          {title}
        </span>
      </div>
    );
  }

  const Icon =
    category === 'Alimentos'
      ? Utensils
      : category === 'Roupas'
        ? ShoppingBag
        : category === 'Beleza'
          ? Sparkles
          : category === 'Casa'
            ? Home
            : category === 'Eletrónica'
              ? Smartphone
              : Package;

  return (
    <div className="w-full h-full bg-[#EFEFE9] dark:bg-[#171E1A] flex flex-col items-center justify-center p-6 select-none transition-colors">
      <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#121714] border border-[#E2E4DE] dark:border-[#242E28] flex items-center justify-center mb-2.5 text-[#166534] dark:text-[#34D399] shadow-sm">
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-xs font-medium text-[#434B45] dark:text-[#C1CBC3] text-center line-clamp-2 max-w-[180px]">
        {title}
      </span>
    </div>
  );
}

export function ProductVisual({ src, alt, category, svgPreset, className = '' }: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return <CustomSvgIllustration preset={svgPreset} category={category} title={alt} />;
}
