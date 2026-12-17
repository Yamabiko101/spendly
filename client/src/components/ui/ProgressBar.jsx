// A thin bar. tone: "ok" (white), "warning" (orange), "over" (red), "good" (green).
// marker: an optional line at a percent (for example "where you should be by now").
export function ProgressBar({ percent, tone = 'ok', marker, label }) {
  const width = Math.max(0, Math.min(percent, 100));
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`progress-fill tone-${tone}`} style={{ width: `${width}%` }} />
      {marker !== undefined && <div className="progress-marker" style={{ left: `${Math.min(marker, 100)}%` }} />}
    </div>
  );
}
