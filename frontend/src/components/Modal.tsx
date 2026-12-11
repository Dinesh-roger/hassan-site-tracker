import { ReactNode } from 'react';

export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center p-4 overflow-y-auto z-50">
      <div className="bg-white rounded-md w-full max-w-lg mt-10 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="text-stone-500 hover:text-stone-800 text-xl leading-none">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
}
