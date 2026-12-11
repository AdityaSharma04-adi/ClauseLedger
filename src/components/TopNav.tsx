import { Moon, Scale, Sun } from 'lucide-react';

export type ActiveTab = 'qa' | 'benchmark';
export type ThemeMode = 'dark' | 'light';

interface TopNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function TopNav({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
}: TopNavProps) {
  return (
    <header className="h-14 shrink-0 bg-white/90 dark:bg-[#0D1321]/90 backdrop-blur-md border-b border-slate-200 dark:border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 z-20">
      {/* Left: Brand logo icon + wordmark + RAG Verified pill */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange('qa')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-white flex items-center justify-center shadow-[0_0_16px_rgba(99,102,241,0.35)] shrink-0">
            <Scale className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors whitespace-nowrap">
            ClauseLedger
          </span>
        </button>

        <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-400/25 whitespace-nowrap">
          RAG Verified
        </span>
      </div>

      {/* Center: Segmented pill tab switcher */}
      <nav
        aria-label="Workspace view switcher"
        className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] shrink-0"
      >
        <button
          type="button"
          onClick={() => onTabChange('qa')}
          className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'qa'
              ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs dark:shadow-none dark:ring-1 dark:ring-white/10'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Q&amp;A Workspace
        </button>

        <button
          type="button"
          onClick={() => onTabChange('benchmark')}
          className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'benchmark'
              ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-xs dark:shadow-none dark:ring-1 dark:ring-white/10'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          15-Question Evaluation
        </button>
      </nav>

      {/* Right: Retrieval config pill + Instant Sun/Moon Theme Toggle */}
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="hidden lg:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
          Top-4 Retrieval · &ge;0.45 Threshold
        </span>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Obsidian Dark Mode'}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Obsidian Dark Mode'}
          className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
