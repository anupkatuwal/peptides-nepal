import React from 'react';
import { Search, X, Sparkles } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  totalResults?: number;
  onClear?: () => void;
  className?: string;
  suggestions?: string[];
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search peptides, brands, CAS, or batch codes (e.g. BPC-157, Retatrutide, HGH)...',
  totalResults,
  onClear,
  className = '',
  suggestions = ['BPC-157', 'HGH', 'Retatrutide', 'GHRP-6', 'Ipamorelin', 'Semaglutide', 'CJC-1295', 'GHK-Cu']
}) => {
  const handleClear = () => {
    onChange('');
    if (onClear) onClear();
  };

  return (
    <div className={`space-y-3 w-full ${className}`}>
      {/* Input container */}
      <div className="relative flex items-center">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849D92] pointer-events-none flex items-center">
          <Search className="w-4 h-4 text-[#34D399]" />
        </div>

        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-28 py-3 bg-[#090D0B] text-sm text-[#F2F7F4] placeholder:text-[#849D92] rounded-xl border border-[#273831] focus:outline-none focus:border-[#34D399] focus:ring-2 focus:ring-[#34D399]/20 transition-all"
          aria-label="Search peptides by name, brand, or batch"
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg text-[#849D92] hover:text-[#F2F7F4] hover:bg-[#1C2823] transition-colors"
              title="Clear search"
              aria-label="Clear search query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {typeof totalResults === 'number' && value.trim() && (
            <span className="tabular-nums px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#34D399] text-[#04150F]">
              {totalResults} {totalResults === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>
      </div>

      {/* Quick peptide filter chips */}
      {suggestions && suggestions.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
          <span className="text-[11px] font-bold text-[#849D92] flex items-center gap-1 shrink-0 mr-0.5">
            <Sparkles className="w-3 h-3 text-[#34D399]" /> Quick:
          </span>
          {suggestions.map((name) => {
            const isActive = value.toLowerCase() === name.toLowerCase();
            return (
              <button
                key={name}
                type="button"
                onClick={() => onChange(isActive ? '' : name)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#34D399] text-[#04150F] font-bold'
                    : 'bg-[#16201C] hover:bg-[#1C2823] text-[#B4C7BE] hover:text-[#F2F7F4] border border-[#273831]'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
