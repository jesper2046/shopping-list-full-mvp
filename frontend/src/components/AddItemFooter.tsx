import { FormEvent, KeyboardEvent } from 'react';

interface AddItemFooterProps {
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: FormEvent) => void;
  onKeyPress?: (e: KeyboardEvent<HTMLInputElement>) => void;
  buttonLabel?: string;
}

export function AddItemFooter({
  placeholder,
  value,
  onChange,
  onSubmit,
  onKeyPress,
  buttonLabel = '+',
}: AddItemFooterProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 w-full border-t border-[#2a2a2e] bg-[#0a0a0a] pb-[calc(20px+env(safe-area-inset-bottom))] pt-4 px-4 md:relative md:mx-auto md:mt-4 md:rounded-2xl md:shadow-xl md:border md:border-[#2a2a2e] md:pb-4 md:inset-x-auto md:static md:w-full md:max-w-[700px]">
      <form className="flex items-center gap-2" onSubmit={onSubmit}>
        <button type="submit" className="text-indigo-400 font-bold text-xl shrink-0" aria-label="Lägg till">
          {buttonLabel}
        </button>
        <input
          value={value}
          onChange={onChange}
          onKeyPress={onKeyPress}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-white text-base outline-none"
        />
      </form>
    </div>
  );
}