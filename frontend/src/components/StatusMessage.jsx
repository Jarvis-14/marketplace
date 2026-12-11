// One component for loading / error / empty states so every page speaks the same way.
// role="alert" makes screen readers announce errors immediately.
export default function StatusMessage({ kind = 'info', title, children, action }) {
  return (
    <div className={`status status--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {title && <h2>{title}</h2>}
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
