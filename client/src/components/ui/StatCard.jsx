// A number with a label and an optional comparison ("+12% vs last month").
export function StatCard({ label, value, detail, tone }) {
  return (
    <div className="stat glass">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${tone ? `tone-text-${tone}` : ''}`}>{value}</span>
      {detail && <span className="stat-detail">{detail}</span>}
    </div>
  );
}
