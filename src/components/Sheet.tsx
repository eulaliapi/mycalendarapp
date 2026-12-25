import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Pannello modale dal basso, basato su <dialog> (focus e tasto Esc nativi). */
export function Sheet({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="grid size-11 shrink-0 place-items-center rounded-full" onClick={onClose} aria-label="Chiudi">
          <X aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}
