export function Notice({ message, error }: { message: string; error?: boolean }) {
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={message ? `rounded-2xl p-3 text-sm font-semibold ${error ? 'bg-period-tint' : 'bg-fertile-tint'}` : 'sr-only'}
    >
      {message}
    </p>
  );
}
