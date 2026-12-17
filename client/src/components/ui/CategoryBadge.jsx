// "🍎 Food" with the category color. Works with a missing category (deleted).
export function CategoryBadge({ category, compact = false }) {
  if (!category) return <span className="badge color-gray">Unknown</span>;
  return (
    <span className={`badge color-${category.color ?? 'gray'}`} title={category.name}>
      <span aria-hidden="true">{category.icon}</span>
      {!compact && <span>{category.name}</span>}
    </span>
  );
}

// Round icon with the category color, for lists.
export function CategoryIcon({ category, size = 36 }) {
  return (
    <span className={`category-icon color-${category?.color ?? 'gray'}`} style={{ width: size, height: size }} aria-hidden="true">
      {category?.icon ?? '❔'}
    </span>
  );
}
