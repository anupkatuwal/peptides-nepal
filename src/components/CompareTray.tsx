import React from 'react';
import { useStore } from '../context/StoreContext';
import { Scale, X, ArrowRight } from 'lucide-react';

export const CompareTray: React.FC = () => {
  const {
    products,
    isApprovedMember,
    compareSlugs,
    removeFromCompare,
    clearCompare,
    setIsCompareOpen,
    currentView,
  } = useStore();

  if (!isApprovedMember || compareSlugs.length === 0) return null;
  if (['checkout', 'order-confirmation', 'admin'].includes(currentView)) return null;

  const items = compareSlugs
    .map(slug => products.find(p => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (items.length === 0) return null;

  return (
    <aside
      aria-label="Product comparison tray"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl rounded-2xl bg-[#FFFFFF]/96 backdrop-blur-md border border-[#184B3C]/45 shadow-2xl px-3.5 py-3 text-[#16201B]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none min-w-0 pb-0.5 sm:pb-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#184B3C] shrink-0">
            <Scale className="w-4 h-4" />
            <span className="tabular-nums">Compare ({items.length}/3)</span>
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            {items.map(p => (
              <span
                key={p.slug}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#F3F0EA] border border-[#E2DDD3] text-xs font-semibold text-[#16201B] whitespace-nowrap"
              >
                <span className="max-w-[110px] sm:max-w-[140px] truncate">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(p.slug)}
                  className="p-0.5 rounded hover:bg-[#E2DDD3] text-[#6E7B74] hover:text-[#16201B]"
                  aria-label={`Remove ${p.name} from compare`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={clearCompare}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#6E7B74] hover:text-[#16201B] hover:bg-[#F3F0EA] transition-colors"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-black transition-colors"
          >
            <span>Compare Side-by-Side</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
