interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Ta bort',
  cancelText = 'Avbryt',
  variant = 'danger',
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const confirmColor = variant === 'danger' 
    ? 'bg-red-600 hover:bg-red-700' 
    : 'bg-indigo-600 hover:bg-indigo-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="w-full max-w-sm bg-[#17171e] border border-[#2a2a2e] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#2a2a2e]">
          <h3 className="text-lg font-bold text-white">{title}</h3>
        </div>
        <div className="px-6 py-4 text-slate-300">
          <p>{message}</p>
        </div>
        <div className="px-4 py-4 border-t border-[#2a2a2e] flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors rounded-lg hover:bg-[#2a2a2e] transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className={`px-4 py-2 text-sm font-bold text-white rounded-lg transition-colors ${confirmColor}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}