interface LandingProps {
  onLogin: () => void;
  onRegister: () => void;
}

export function Landing({ onLogin, onRegister }: LandingProps) {
  return (
    <div className="max-w-[520px] w-full text-center pt-[env(safe-area-inset-top)] py-20 px-4">
      <h1 className="mb-2 mt-0 text-3xl font-extrabold tracking-tight text-white">
              The List
            </h1>
            <p className="mt-0 text-sm text-slate-400">
                    Enkla listor för dig och din familj
                  </p>
            <div className="flex flex-col gap-3 mt-12">
              <button
                className="bg-indigo-600 text-white font-semibold border-none rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-700 transition-all duration-150 shadow-md shadow-indigo-500/20"
                onClick={onRegister}
              >
                Skapa konto
              </button>
              <button
                className="bg-transparent text-indigo-600 border border-indigo-600 font-semibold rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-600/10 transition-colors duration-150"
                onClick={onLogin}
              >
                Jag har redan ett konto
              </button>
            </div>
    </div>
  );
}