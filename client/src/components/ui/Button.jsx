// Capsule button. variant: "glass" (default), "primary" (white), "danger", "ghost".
export function Button({ variant = 'glass', size = 'md', loading = false, disabled = false, type = 'button', children, className = '', ...props }) {
  const classes = ['btn', `btn-${variant}`, `btn-${size}`, variant === 'glass' ? 'glass' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} disabled={loading || disabled} aria-busy={loading || undefined} {...props}>
      {loading ? <span className="spinner spinner-sm" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

// A small round button with only an icon (needs a label for screen readers).
export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>
      {children}
    </button>
  );
}
