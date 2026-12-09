import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Empty } from './ui';

// ---------- table ----------
/** A search chosen in the top-bar palette pre-fills the next table opened (for a few seconds only). */
function takeSearchHint() {
  try {
    const h = JSON.parse(sessionStorage.getItem('schooltrack_search') || 'null');
    sessionStorage.removeItem('schooltrack_search');
    return h && Date.now() - h.t < 4000 ? h.q : '';
  } catch { return ''; }
}

export function DataTable({ columns, rows, searchable = true, pageSize = 15, empty, toolbar, rowKey = 'id', onRowClick }) {
  const [q, setQ] = useState(takeSearchHint);
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const s = q.toLowerCase();
    return rows.filter((r) => columns.some((c) => String(c.text ? c.text(r) : r[c.key] ?? '').toLowerCase().includes(s)));
  }, [q, rows, columns]);
  useEffect(() => setPage(0), [q, rows.length]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const slice = filtered.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div className="p-table-wrap">
      {(searchable || toolbar) && (
        <div className="p-table-toolbar">
          {searchable && (
            <label className="p-search">
              <Search size={16} />
              <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          )}
          <div className="p-table-toolbar__extra">{toolbar}</div>
        </div>
      )}
      {filtered.length === 0 ? (
        empty || <Empty title={q ? 'No matches' : 'No records yet'} />
      ) : (
        <div className="p-table-scroll">
          <table className="p-table">
            <thead>
              <tr>{columns.map((c) => <th key={c.key || c.label} style={{ width: c.width }}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              {slice.map((r, i) => (
                <tr key={r[rowKey] ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined} className={onRowClick ? 'is-clickable' : ''}>
                  {columns.map((c) => <td key={c.key || c.label} data-label={c.label}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="p-pager">
          <span>{filtered.length} records</span>
          <button className="p-icon-btn" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span>Page {page + 1} of {pages}</span>
          <button className="p-icon-btn" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
