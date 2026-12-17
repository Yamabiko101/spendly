// A glass panel with an optional title row.
export function Card({ title, action, children, className = '', ...props }) {
  return (
    <section className={`card glass ${className}`} {...props}>
      {(title || action) && (
        <header className="card-header">
          {title && <h2 className="card-title">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
