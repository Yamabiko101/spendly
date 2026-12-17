import { useEffect, useState } from 'react';
import { transactionsApi } from '../../api/endpoints.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatCents } from '../../utils/money.js';

/**
 * Title input with "smart" suggestions from your history:
 * type "cof" -> "Coffee · $4.50". Picking one also fills category and amount.
 */
export function TitleInput({ value, onChange, onPick, id, ...props }) {
  const { currency } = useAuth();
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = useDebounce(value, 200);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setSuggestions([]);
      return undefined;
    }
    // AbortController cancels the old request if the user keeps typing.
    const controller = new AbortController();
    transactionsApi
      .suggestions(query.trim(), { signal: controller.signal })
      .then((res) => setSuggestions(res.items.filter((s) => s.title.toLowerCase() !== query.trim().toLowerCase())))
      .catch(() => {});
    return () => controller.abort();
  }, [query, open]);

  function pick(suggestion) {
    onPick(suggestion);
    setSuggestions([]);
    setOpen(false);
  }

  function handleKeyDown(event) {
    if (suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      pick(suggestions[active]);
    } else if (event.key === 'Escape') {
      setSuggestions([]);
    }
  }

  return (
    <div className="title-input">
      <input
        id={id}
        value={value}
        autoComplete="off"
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        {...props}
      />
      {open && suggestions.length > 0 && (
        <ul className="suggestions" role="listbox">
          {suggestions.map((s, index) => (
            <li key={s.title}>
              <button type="button" className={index === active ? 'active' : ''} onMouseDown={() => pick(s)}>
                <span>{s.title}</span>
                <span className="muted">
                  {formatCents(s.amountCents, currency)} · {s.uses}×
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
