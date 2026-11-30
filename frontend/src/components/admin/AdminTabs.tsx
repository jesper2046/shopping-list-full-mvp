import type { AdminTab } from '../../types';

interface AdminTabsProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
}

export function AdminTabs({ activeTab, onTabChange }: AdminTabsProps) {
  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'stats', label: 'Översikt' },
    { id: 'users', label: 'Användare' },
    { id: 'lists', label: 'Listor' },
    { id: 'items', label: 'Varor' },
  ];

  return (
    <div className="flex gap-2 mb-6 border-b border-[#2a2a2e] pb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`flex-1 px-3 py-2 text-left transition-colors rounded-lg text-sm font-medium ${
            activeTab === tab.id
              ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
              : 'border-transparent hover:bg-indigo-500/10 text-slate-400'
          }`}
        >
          <div className="font-bold mb-1">{tab.label}</div>
          <div className="text-xs text-slate-500">
            {tab.id === 'stats' && 'Statistik och snabbåtgärder'}
            {tab.id === 'users' && 'Hantera användare'}
            {tab.id === 'lists' && 'Alla listor i systemet'}
            {tab.id === 'items' && 'Alla varor i systemet'}
          </div>
        </button>
      ))}
    </div>
  );
}