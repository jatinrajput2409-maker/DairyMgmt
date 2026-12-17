import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import type { Farmer } from '../../types/erp';
import { Badge } from '../ui/Common';

interface FarmerSelectorDropdownProps {
  farmers: Farmer[];
  selectedFarmer: Farmer | undefined;
  onSelect: (farmerId: string) => void;
  label?: string;
}

export const FarmerSelectorDropdown: React.FC<FarmerSelectorDropdownProps> = ({
  farmers,
  selectedFarmer,
  onSelect,
  label = 'Select Farmer *',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filteredFarmers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return farmers;
    return farmers.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q) ||
        f.village.toLowerCase().includes(q) ||
        f.mobile.toLowerCase().includes(q)
    );
  }, [farmers, query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  return (
    <div ref={dropdownRef} className="relative">
      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        className="mt-1 flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left outline-none transition hover:border-green-500 focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
      >
        {selectedFarmer ? (
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800 dark:bg-green-900/40 dark:text-green-300">
              {selectedFarmer.code}
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {selectedFarmer.name}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({selectedFarmer.village} • {selectedFarmer.mobile})
            </span>
          </div>
        ) : (
          <span className="text-sm text-slate-400">Select farmer...</span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-2 dark:border-slate-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setOpen(false);
                  } else if (e.key === 'Enter' && filteredFarmers.length > 0) {
                    e.preventDefault();
                    onSelect(filteredFarmers[0].id);
                    setOpen(false);
                    setQuery('');
                  }
                }}
                placeholder="Search farmer by full name, ID, village, or mobile..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {filteredFarmers.length === 0 ? (
              <div className="px-4 py-4 text-center text-sm text-slate-500">
                No farmer found matching &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filteredFarmers.map((f) => {
                const isSel = f.id === selectedFarmer?.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onSelect(f.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-green-50 dark:hover:bg-green-950/30 ${
                      isSel ? 'bg-green-50/80 dark:bg-green-950/40' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {f.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {f.name}
                        </span>
                        <Badge variant={f.active ? 'green' : 'slate'}>
                          {f.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {f.village} • {f.mobile}
                      </p>
                    </div>
                    {isSel && <Check className="h-4 w-4 shrink-0 text-green-600" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
