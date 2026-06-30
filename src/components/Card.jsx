export function Card({ className = '', ...props }) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface p-5 shadow-lg shadow-black/20 ${className}`}
      {...props}
    />
  );
}
