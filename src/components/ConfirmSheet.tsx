import { Sheet } from './Sheet';

export function ConfirmSheet({ title, message, confirmLabel, onConfirm, onCancel }: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Sheet title={title} onClose={onCancel}>
      <p className="mb-4">{message}</p>
      <div className="grid gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel} autoFocus>
          Annulla
        </button>
        <button type="button" className="btn-primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}
