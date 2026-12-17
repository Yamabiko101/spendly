// Small components for loading, empty and error states.

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="center-state" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

// Grey placeholder blocks while data loads.
export function Skeleton({ lines = 3, height = 18 }) {
  return (
    <div className="skeleton-group" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton" style={{ height, width: `${100 - i * 12}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = '🫙', title, children, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}

/**
 * Shows an error from the API (or a network error).
 * The request id helps to find the same error in the server log.
 */
export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;

  // fetch() throws a TypeError when the server cannot be reached at all.
  const message = error instanceof TypeError ? 'Cannot reach the server. Is it running?' : error.message;

  return (
    <div className="error-box" role="alert">
      <p>{message}</p>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      <div className="error-meta">
        {error.requestId && <span>Request {error.requestId}</span>}
        {onRetry && (
          <button type="button" className="link-button" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
