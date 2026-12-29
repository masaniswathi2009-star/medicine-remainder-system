import { Calendar, Clock, History, Package, Plus } from 'lucide-react';
import { NavTab } from '../types';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onAddMedicine: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Clock }[] = [
  { id: 'today', label: 'Today', icon: Clock },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'cabinet', label: 'Cabinet', icon: Package },
  { id: 'history', label: 'History', icon: History },
];

export function Header({
  activeTab,
  onSelectTab,
  onAddMedicine,
}: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#DCE3DF] bg-[#FFFFFF]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
          <button
            type="button"
            onClick={() => onSelectTab('today')}
            className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight text-[#14221D] transition-opacity hover:opacity-80"
          >
            Doseway
          </button>

          <nav
            className="hidden items-center gap-7 md:flex"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative shrink-0 whitespace-nowrap py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#0F6A57]'
                      : 'text-[#4F5F58] hover:text-[#14221D]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#0F6A57] lg:-bottom-[19px]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={onAddMedicine}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0F6A57] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5344] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              <span>Add medicine</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE3DF] bg-[#FFFFFF]/95 backdrop-blur-sm md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive
                    ? 'text-[#0F6A57]'
                    : 'text-[#667770] hover:text-[#14221D]'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
