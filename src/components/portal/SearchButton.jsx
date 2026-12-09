// Top-bar search: jump to any section or find people, work and notices the user is allowed to see.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CornerDownLeft, FileText, GraduationCap, LayoutGrid, Megaphone, School, Search, Trophy, UserCheck, Users } from 'lucide-react';
import { createPortal } from 'react-dom';
import { overlayRoot } from './Modal';
import { usePortal } from '../../context/PortalContext';
import { list } from '../../services/api';

const KIND = {
  Page: { icon: LayoutGrid, color: 'blue' },
  Student: { icon: GraduationCap, color: 'teal' },
  Child: { icon: GraduationCap, color: 'teal' },
  Teacher: { icon: UserCheck, color: 'indigo' },
  Parent: { icon: Users, color: 'orange' },
  Class: { icon: School, color: 'purple' },
  Work: { icon: FileText, color: 'orange' },
  Notice: { icon: Megaphone, color: 'purple' },
  Activity: { icon: Trophy, color: 'green' },
};

/** Records to search, per role. Each loader returns [{kind, title, sub, section, q, childId}]. */
function loaders(me, lookups) {
  const cls = (id) => lookups.classMap[id]?.name || '';
  const notices = async () => (await list('notices', { limit: 60 })).filter((n) => n.published).map((n) => ({ kind: 'Notice', title: n.title, sub: n.category, section: 'notices' }));
  const activities = async () => (await list('activities')).map((a) => ({ kind: 'Activity', title: a.title, sub: a.place, section: 'activities' }));
  const tasks = (section, filter = {}) => async () => (await list('tasks', filter)).map((t) => ({ kind: 'Work', title: t.title, sub: `${t.type} · ${lookups.subjectMap[t.subject_id]?.name || ''} · ${cls(t.class_id)}`, section, q: t.title }));
  switch (me.user.role) {
    case 'admin':
      return [
        async () => (await list('students')).map((s) => ({ kind: 'Student', title: s.name, sub: `${s.student_no} · ${cls(s.class_id)}`, section: 'students', q: s.name })),
        async () => (await list('parents')).map((p) => ({ kind: 'Parent', title: p.name, sub: p.phone, section: 'parents', q: p.name })),
        async () => lookups.teachers.map((t) => ({ kind: 'Teacher', title: `${t.title} ${t.name}`, sub: t.role_title, section: 'teachers', q: t.name })),
        async () => lookups.classes.map((c) => ({ kind: 'Class', title: c.name, sub: c.room, section: 'classes', q: c.name })),
        tasks('tasks'), notices, activities,
      ];
    case 'teacher':
      return [
        async () => (await list('students')).map((s) => ({ kind: 'Student', title: s.name, sub: `${s.student_no} · ${cls(s.class_id)}`, section: 'students', q: s.name })),
        tasks('tasks', { teacher_id: me.profile.id }), notices, activities,
      ];
    case 'parent':
      return [
        async () => (me.children || []).map((c) => ({ kind: 'Child', title: c.name, sub: cls(c.class_id), section: 'home', childId: c.id })),
        async () => lookups.teachers.filter((t) => (me.children || []).some((c) => lookups.classMap[c.class_id]?.class_teacher_id === t.id)).map((t) => ({ kind: 'Teacher', title: `${t.title} ${t.name}`, sub: 'Class teacher', section: 'class' })),
        tasks('homework'), notices, activities,
      ];
    default:
      return [tasks('homework'), notices, activities];
  }
}

export default function SearchButton({ sections }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); }
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <>
      <button className="tsearch" onClick={() => setOpen(true)} aria-label="Search (Ctrl+K)">
        <Search size={17} /> <span>Search the portal…</span> <kbd>Ctrl K</kbd>
      </button>
      {open && <SearchPalette sections={sections} onClose={() => setOpen(false)} />}
    </>
  );
}

function SearchPalette({ sections, onClose }) {
  const { me, lookups, go, setChildId } = usePortal();
  const [q, setQ] = useState('');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    let alive = true;
    Promise.allSettled(loaders(me, lookups).map((fn) => fn())).then((res) => {
      if (!alive) return;
      setRecords(res.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])));
      setLoading(false);
    });
    return () => { alive = false; };
  }, [me, lookups]);

  const pages = useMemo(() => sections.map((s) => ({ kind: 'Page', title: s.label, sub: s.group, section: s.id, icon: s.icon })), [sections]);
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return pages.slice(0, 8);
    const words = term.split(/\s+/);
    const match = (r) => words.every((w) => `${r.title} ${r.sub || ''}`.toLowerCase().includes(w));
    const score = (r) => (r.title.toLowerCase().startsWith(term) ? 0 : 1);
    return [...pages.filter(match), ...records.filter(match)].sort((a, b) => score(a) - score(b)).slice(0, 12);
  }, [q, pages, records]);
  useEffect(() => setActive(0), [q]);

  const choose = useCallback((r) => {
    if (!r) return;
    if (r.childId) setChildId(r.childId);
    if (r.q) sessionStorage.setItem('schooltrack_search', JSON.stringify({ q: r.q, t: Date.now() }));
    onClose();
    go(r.section);
  }, [go, onClose, setChildId]);

  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]); }
  };
  useEffect(() => { listRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  return createPortal(
    <div className="palette" role="dialog" aria-modal="true" aria-label="Search" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette__card">
        <label className="palette__input">
          <Search size={20} />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            placeholder={me.user.role === 'admin' ? 'Search students, staff, parents, classes, notices…' : me.user.role === 'teacher' ? 'Search students, tasks, notices…' : 'Search pages, homework, notices…'}
            aria-label="Search" aria-controls="palette-results" aria-activedescendant={results[active] ? `pr-${active}` : undefined} />
          <kbd>Esc</kbd>
        </label>
        <div className="palette__label">{q.trim() ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Jump to'}{loading && q.trim() ? ' · searching records…' : ''}</div>
        <ul className="palette__list" id="palette-results" role="listbox" ref={listRef}>
          {results.map((r, i) => {
            const k = KIND[r.kind] || KIND.Page;
            const I = r.icon || k.icon;
            return (
              <li key={`${r.kind}-${r.title}-${i}`} id={`pr-${i}`} role="option" aria-selected={i === active}>
                <button className={i === active ? 'is-active' : ''} onMouseEnter={() => setActive(i)} onClick={() => choose(r)}>
                  <span className={`palette__icon tint-${k.color}`}><I size={17} /></span>
                  <span className="palette__text"><strong>{r.title}</strong>{r.sub && <small>{r.sub}</small>}</span>
                  <em>{r.kind === 'Page' ? 'Go to' : r.kind}</em>
                  <ArrowRight size={15} />
                </button>
              </li>
            );
          })}
          {!results.length && <li className="palette__empty">No matches for “{q}”.</li>}
        </ul>
        <footer className="palette__foot"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd><CornerDownLeft size={11} /></kbd> to open</span><span><kbd>Ctrl K</kbd> anywhere</span></footer>
      </div>
    </div>,
    overlayRoot(),
  );
}
