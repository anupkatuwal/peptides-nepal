import React from 'react';
import { useStore } from '../context/StoreContext';
import { Scale, X, ArrowRight } from 'lucide-react';

export const CompareTray: React.FC = () => {
  const {
    products,
    compareSlugs,
    removeFromCompare,
    clearCompare,
    setIsCompareOpen,
    currentView,
  } = useStore();

  if (compareSlugs.length === 0) return null;
  if (['checkout', 'order-confirmation', 'admin'].includes(currentView)) return null;

  const items = compareSlugs
    .map(slug => products.find(p => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (items.length === 0) return null;

  return (
    <aside
      aria-label="Product comparison tray"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl rounded-2xl bg-[#111815]/96 backdrop-blur-md border border-[#34D399]/45 shadow-2xl px-3.5 py-3 text-[#F2F7F4]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none min-w-0 pb-0.5 sm:pb-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#34D399] shrink-0">
            <Scale className="w-4 h-4" />
            <span className="tabular-nums">Compare ({items.length}/3)</span>
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            {items.map(p => (
              <span
                key={p.slug}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#16201C] border border-[#273831] text-xs font-semibold text-[#F2F7F4] whitespace-nowrap"
              >
                <span className="max-w-[110px] sm:max-w-[140px] truncate">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(p.slug)}
                  className="p-0.5 rounded hover:bg-[#273831] text-[#849D92] hover:text-[#F2F7F4]"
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
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#849D92] hover:text-[#F2F7F4] hover:bg-[#16201C] transition-colors"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] text-xs font-black transition-colors"
          >
            <span>Compare Side-by-Side</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
