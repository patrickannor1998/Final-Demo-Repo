// Generic create / view / edit / delete panel driven by a field schema.
import { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable } from './DataTable';
import { FormModal } from './Form';
import { Confirm, Modal } from './Modal';
import { useToast } from './Toast';
import { Avatar, Card, ErrorNote, Loading, PageHeader } from './ui';
import { usePortal } from '../../context/PortalContext';
import { useApi } from '../../hooks/useApi';
import { create, remove, save } from '../../services/api';

function displayValue(field, row, lookups) {
  if (field.display) return field.display(row, lookups);
  const v = row[field.name];
  if (v === null || v === undefined || v === '') return '—';
  if (field.type === 'select') {
    const opts = typeof field.options === 'function' ? field.options(lookups) : field.options;
    const o = (opts || []).find((x) => String(typeof x === 'object' ? x.value : x) === String(v));
    return o ? (typeof o === 'object' ? o.label : o) : v;
  }
  if (field.type === 'checkbox') return Number(v) ? 'Yes' : 'No';
  if (field.type === 'image') return <img src={v} alt="" className="p-thumb" />;
  if (field.type === 'textarea') return String(v).length > 70 ? `${String(v).slice(0, 70)}…` : v;
  return v;
}

const qs = (p) => {
  const e = Object.entries(p || {}).filter(([, v]) => v !== '' && v !== undefined && v !== null);
  return e.length ? `?${new URLSearchParams(e)}` : '';
};

export default function CrudPanel({
  resource, title, subtitle, icon, fields, params, defaults = {}, filters = [], canCreate = true, canEdit = true,
  canDelete = true, rowActions, toolbar, createLabel, beforeSave, header = true, emptyText, pageSize, onChanged,
  editFields, rowFilter, afterSave, viewExtra, avatar, onView, refreshKey,
}) {
  const can = (v, r) => (typeof v === 'function' ? v(r) : v);
  const { lookups } = usePortal();
  const toast = useToast();
  const [filterVals, setFilterVals] = useState({});
  const { data, loading, error, reload } = useApi(`/r/${resource}${qs({ ...params, ...filterVals })}`);
  const [editing, setEditing] = useState(null); // {} for new, row for edit
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // a custom view (e.g. the admissions review) replaces the built-in details modal
  const view = (r) => (onView ? onView(r, reload) : setViewing(r));
  useEffect(() => { if (refreshKey) reload(); }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => (rowFilter ? (data || []).filter(rowFilter) : data || []), [data, rowFilter]);

  const columns = useMemo(() => {
    const cols = fields.filter((f) => f.table !== false && f.type !== 'password').map((f) => ({
      key: f.name, label: f.short || f.label, width: f.width,
      render: avatar && f.name === 'name'
        ? (r) => <span className="cell-person"><Avatar name={r.name} src={r.photo} size={34} color={avatar} /><strong>{r.name}</strong></span>
        : (r) => displayValue(f, r, lookups),
      text: (r) => { const d = displayValue(f, r, lookups); return typeof d === 'string' || typeof d === 'number' ? d : r[f.name]; },
    }));
    cols.push({
      key: '_actions', label: '', width: 120,
      render: (r) => (
        <div className="p-row-actions" onClick={(e) => e.stopPropagation()}>
          {rowActions?.(r, reload)}
          <button className="p-icon-btn" title="View" aria-label="View" onClick={() => view(r)}><Eye size={16} /></button>
          {can(canEdit, r) && <button className="p-icon-btn" title="Edit" aria-label="Edit" onClick={() => setEditing(r)}><Pencil size={16} /></button>}
          {can(canDelete, r) && <button className="p-icon-btn p-icon-btn--danger" title="Delete" aria-label="Delete" onClick={() => setDeleting(r)}><Trash2 size={16} /></button>}
        </div>
      ),
    });
    return cols;
  }, [fields, lookups, canEdit, canDelete, rowActions, reload, avatar, onView]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (values) => {
    let body = { ...values };
    fields.forEach((f) => { if (f.type === 'number' && body[f.name] !== '' && body[f.name] != null) body[f.name] = Number(body[f.name]); });
    if (beforeSave) body = await beforeSave(body, editing);
    let row;
    if (editing?.id) {
      row = await save(resource, editing.id, body);
      toast('Changes saved.');
    } else {
      row = await create(resource, { ...defaults, ...body });
      toast(`${createLabel || 'Record'} added.`);
    }
    if (afterSave) await afterSave(row, values, !editing?.id);
    reload();
    onChanged?.();
  };

  const filterBar = (
    <>
      {filters.map((f) => {
        const opts = typeof f.options === 'function' ? f.options(lookups) : f.options;
        return (
          <select key={f.name} className="p-select" value={filterVals[f.name] || ''} onChange={(e) => setFilterVals((s) => ({ ...s, [f.name]: e.target.value }))} aria-label={f.label}>
            <option value="">{f.label}: All</option>
            {opts.map((o) => {
              const v = typeof o === 'object' ? o.value : o;
              return <option key={v} value={v}>{typeof o === 'object' ? o.label : o}</option>;
            })}
          </select>
        );
      })}
      {toolbar}
      {canCreate && (
        <button className="p-btn p-btn--primary" onClick={() => setEditing({ ...defaults })}>
          <Plus size={16} /> {createLabel ? `Add ${createLabel.toLowerCase()}` : 'Add new'}
        </button>
      )}
    </>
  );

  const body = (
    <>
      <ErrorNote error={error} />
      {loading && !data ? <Loading /> : (
        <DataTable columns={columns} rows={rows} toolbar={filterBar} pageSize={pageSize} onRowClick={view}
          empty={emptyText ? <div className="p-empty"><strong>{emptyText}</strong></div> : undefined} />
      )}
    </>
  );

  return (
    <>
      {header && title && <PageHeader title={title} subtitle={subtitle} icon={icon} />}
      <Card pad>{body}</Card>

      {editing && (
        <FormModal
          title={editing.id ? `Edit ${createLabel?.toLowerCase() || 'record'}` : `Add ${createLabel?.toLowerCase() || 'record'}`}
          fields={editing.id && editFields ? editFields : fields}
          initial={editing}
          lookups={lookups}
          onSubmit={submit}
          onClose={() => setEditing(null)}
        />
      )}
      {viewing && (
        <Modal title={createLabel ? `${createLabel} details` : 'Details'} onClose={() => setViewing(null)} wide
          footer={can(canEdit, viewing) && <button className="p-btn p-btn--primary" onClick={() => { setEditing(viewing); setViewing(null); }}><Pencil size={16} /> Edit</button>}>
          <dl className="p-details">
            {fields.filter((f) => f.type !== 'password').map((f) => (
              <div key={f.name}>
                <dt>{f.label}</dt>
                <dd>{f.type === 'textarea' ? viewing[f.name] || '—' : displayValue({ ...f, type: f.type === 'textarea' ? 'text' : f.type }, viewing, lookups)}</dd>
              </div>
            ))}
          </dl>
          {viewExtra?.(viewing)}
        </Modal>
      )}
      {deleting && (
        <Confirm
          text="This record will be permanently deleted. This cannot be undone."
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await remove(resource, deleting.id);
              toast('Deleted.');
              reload();
              onChanged?.();
            } catch (e) {
              toast(e.message, 'error');
            }
          }}
        />
      )}
    </>
  );
}
