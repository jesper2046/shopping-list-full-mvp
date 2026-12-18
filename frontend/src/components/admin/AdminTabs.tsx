import type { AdminTab } from '../../types';

interface AdminTabsProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
}

export function AdminTabs({ activeTab, onTabChange }: AdminTabsProps) {
  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'stats', label: 'Overview' },
    { id: 'users', label: 'Users' },
    { id: 'lists', label: 'Lists' },
    { id: 'items', label: 'Items' },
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
            {tab.id === 'stats' && 'Statistics and quick actions'}
            {tab.id === 'users' && 'Manage users'}
            {tab.id === 'lists' && 'All lists in system'}
            {tab.id === 'items' && 'All items in system'}
          </div>
        </button>
      ))}
    </div>
  );
}