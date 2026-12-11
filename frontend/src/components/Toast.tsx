import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

type T = { id: number; msg: string; ok: boolean };
const Ctx = createContext<(msg: string, ok?: boolean) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const toast = useCallback((msg: string, ok = true) => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p, { id, msg, ok }]);
    setTimeout(() => setItems((p) => p.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="fixed top-16 inset-x-4 sm:left-auto sm:right-4 sm:w-96 space-y-2 z-[80] pointer-events-none">
        {items.map((t) => (
          <div key={t.id} className={`pointer-events-auto px-4 py-2.5 rounded-md shadow-lg text-sm bg-stone-900 text-white border-l-4 ${t.ok ? 'border-green-500' : 'border-red-500'}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
