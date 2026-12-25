import React, { useState } from 'react';

type Kind = 'hydrophobic' | 'positive' | 'negative' | 'polar' | 'special';

const AMINO: Record<string, { name: string; kind: Kind }> = {
  A: { name: 'Alanine', kind: 'hydrophobic' },
  V: { name: 'Valine', kind: 'hydrophobic' },
  L: { name: 'Leucine', kind: 'hydrophobic' },
  I: { name: 'Isoleucine', kind: 'hydrophobic' },
  M: { name: 'Methionine', kind: 'hydrophobic' },
  F: { name: 'Phenylalanine', kind: 'hydrophobic' },
  W: { name: 'Tryptophan', kind: 'hydrophobic' },
  K: { name: 'Lysine', kind: 'positive' },
  R: { name: 'Arginine', kind: 'positive' },
  H: { name: 'Histidine', kind: 'positive' },
  D: { name: 'Aspartic acid', kind: 'negative' },
  E: { name: 'Glutamic acid', kind: 'negative' },
  S: { name: 'Serine', kind: 'polar' },
  T: { name: 'Threonine', kind: 'polar' },
  N: { name: 'Asparagine', kind: 'polar' },
  Q: { name: 'Glutamine', kind: 'polar' },
  C: { name: 'Cysteine', kind: 'polar' },
  Y: { name: 'Tyrosine', kind: 'polar' },
  G: { name: 'Glycine', kind: 'special' },
  P: { name: 'Proline', kind: 'special' },
};

const KIND_STYLE: Record<Kind, string> = {
  hydrophobic: 'bg-[#F59E0B] text-[#16201B] border-[#D97706]',
  positive: 'bg-[#2563EB] text-white border-[#1D4ED8]',
  negative: 'bg-[#DC2626] text-white border-[#B91C1C]',
  polar: 'bg-[#184B3C] text-white border-[#11382D]',
  special: 'bg-[#FFFFFF] text-[#16201B] border-[#C9C2B5]',
};

export const KIND_LABEL: { kind: Kind; label: string }[] = [
  { kind: 'hydrophobic', label: 'Avoids water' },
  { kind: 'positive', label: 'Positive charge' },
  { kind: 'negative', label: 'Negative charge' },
  { kind: 'polar', label: 'Likes water' },
  { kind: 'special', label: 'Special shape' },
];

export const SEQUENCES = [
  { id: 'bpc', name: 'BPC-157', seq: 'GEPPPGKPADDAGLV', note: '15 amino acids, first described from a protein in stomach juice.' },
  { id: 'oxt', name: 'Oxytocin', seq: 'CYIQNCPLG', note: '9 amino acids, made in your brain. Drives labour and milk release.' },
  { id: 'ghk', name: 'GHK', seq: 'GHK', note: '3 amino acids. Binds copper in blood plasma as GHK-Cu.' },
];

export const AminoTile: React.FC<{ letter: string; size?: 'lg' | 'sm'; index?: number; animate?: boolean }> = ({
  letter, size = 'lg', index = 0, animate = false,
}) => {
  const a = AMINO[letter];
  const dims = size === 'lg'
    ? 'w-11 h-14 sm:w-[54px] sm:h-[68px] text-xl sm:text-[28px] rounded-lg border-2'
    : 'w-7 h-9 text-base rounded border';
  return (
    <span
      className={`group relative inline-flex items-center justify-center font-display font-black select-none ${dims} ${KIND_STYLE[a.kind]} ${animate ? 'tile-in' : ''}`}
      style={animate ? { animationDelay: `${index * 40}ms` } : undefined}
      title={`${letter}: ${a.name}`}
    >
      <span aria-hidden="true">{letter}</span>
      <span className="sr-only">{a.name}</span>
    </span>
  );
};

export const KindKey: React.FC<{ className?: string }> = ({ className = '' }) => (
  <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#4A5750] ${className}`}>
    {KIND_LABEL.map(k => (
      <li key={k.kind} className="flex items-center gap-2">
        <span className={`inline-block w-3 h-3 rounded-[3px] border ${KIND_STYLE[k.kind]}`} />
        {k.label}
      </li>
    ))}
  </ul>
);

// A peptide spelled out in tiles, with a switcher between real peptides.
export const SequenceSpeller: React.FC = () => {
  const [current, setCurrent] = useState(SEQUENCES[0]);
  const [picked, setPicked] = useState<number | null>(null);
  const letters = current.seq.split('');

  return (
    <div>
      <div role="tablist" aria-label="Choose a peptide" className="flex flex-wrap gap-2 mb-4">
        {SEQUENCES.map(s => (
          <button
            key={s.id}
            role="tab"
            aria-selected={s.id === current.id}
            onClick={() => { setCurrent(s); setPicked(null); }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              s.id === current.id
                ? 'bg-[#184B3C] text-white border-[#184B3C]'
                : 'bg-[#FFFFFF] text-[#4A5750] border-[#E2DDD3] hover:border-[#184B3C] hover:text-[#16201B]'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div key={current.id} className="flex flex-wrap gap-1.5" aria-label={`${current.name} sequence: ${letters.map(l => AMINO[l].name).join(', ')}`}>
        {letters.map((l, i) => (
          <button
            key={i}
            onClick={() => setPicked(i)}
            className={`rounded-lg transition-transform ${picked === i ? '-translate-y-1.5 ring-2 ring-[#184B3C]' : 'hover:-translate-y-1'}`}
            aria-label={`Position ${i + 1}: ${AMINO[l].name}`}
          >
            <AminoTile letter={l} index={i} animate />
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-[#4A5750] min-h-[1.5em]" aria-live="polite">
        {picked !== null
          ? <>Position <span className="tabular-nums font-bold text-[#184B3C]">{picked + 1}</span>: <strong className="text-[#16201B]">{AMINO[letters[picked]].name}</strong> ({letters[picked]}), {KIND_LABEL.find(k => k.kind === AMINO[letters[picked]].kind)!.label.toLowerCase()}.</>
          : <><strong className="text-[#16201B]">{current.name}:</strong> {current.note} Tap any letter to inspect.</>}
      </p>
    </div>
  );
};

// Evidence status chips — WCAG AA contrast on daylight surfaces.
export const StatusChip: React.FC<{ status: string; label?: string }> = ({ status, label }) => {
  const style =
    status === 'Approved'
      ? 'bg-[#ECFDF5] text-[#14532D] border border-[#BBF7D0]'
      : status === 'In trials'
      ? 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]'
      : 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]';
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${style}`}>
      {label || status}
    </span>
  );
};
