import { useState, FormEvent } from 'react';
import { useAuth } from '../hooks/AuthContext';

interface LoginFormProps {
  onSuccess: (user: { username: string }) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(username, password);
      if (user) onSuccess(user);
    } catch {
      setError('Invalid username or password');
    }
  };

  return (
    <div className="max-w-[440px] w-full pt-[env(safe-area-inset-top)] py-8 px-4">
      <h1 className="mt-0 mb-0 text-xl font-extrabold tracking-tight text-white">
              The List
            </h1>
            <form className="flex flex-col gap-3 mb-6" onSubmit={handleSubmit}>
              <input
                type="text"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Användarnamn"
                className="p-3 px-4 text-sm border border-[#3a3a3e] rounded-xl outline-none bg-[#17171e] text-white w-full min-h-[44px] focus:border-indigo-500 transition-colors duration-150"
                required
                autoComplete="username"
              />
              <div className="relative w-full">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Lösenord"
                  className="pr-12 p-3 px-4 text-sm border border-[#3a3a3e] rounded-xl outline-none bg-[#17171e] text-white w-full min-h-[44px] focus:border-indigo-500 transition-colors duration-150"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer p-0 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? '🔓' : '🔒'}
                </button>
              </div>
              {error && <p className="text-red-500 text-sm text-center">{error}</p>}
              <button
                type="submit"
                className="bg-indigo-600 text-white font-semibold border-none rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-700 transition-all duration-150 shadow-md shadow-indigo-500/20"
              >
                Logga in
              </button>
            </form>
            <p className="text-xs text-indigo-500 cursor-pointer text-left px-2 min-h-[40px]">
              Ny användare kan registrera sig här?{' '}
              <button
                type="button"
                className="text-indigo-500 underline underline-offset-2"
                onClick={() => window.location.reload()} // TODO: navigera till register
              >
                Skapa konto
              </button>
            </p>
    </div>
  );
}