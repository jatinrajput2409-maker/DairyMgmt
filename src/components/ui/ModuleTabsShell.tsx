import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { ROLE_LABELS } from '../../data/i18n';
import { Badge } from './Common';

export interface SubModuleTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export const ModuleTabsShell: React.FC<{
  title: string;
  tabs: SubModuleTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, tabs, activeTab, onTabChange, onBack, rightSlot, children }) => {
  const { roleView, language } = useDairy();

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              title="Back"
              aria-label="Back"
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <Badge variant="green">{ROLE_LABELS[roleView][language]}</Badge>
        </div>
        {rightSlot && <div>{rightSlot}</div>}
      </div>

      {/* Sub-module Tabs */}
      {tabs.length > 1 && (
        <div className="no-print flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-green-700 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      <div>{children}</div>
    </div>
  );
};
