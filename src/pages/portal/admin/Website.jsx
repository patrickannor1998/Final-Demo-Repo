import { useState } from 'react';
import { Copy, Download, Globe, Mail, Trash2 } from 'lucide-react';
import { Confirm } from '../../../components/portal/Modal';
import { useToast } from '../../../components/portal/Toast';
import { Card, Empty, ErrorNote, Loading, PageHeader, Tabs } from '../../../components/portal/ui';
import { useApi } from '../../../hooks/useApi';
import { fmtDate, todayISO } from '../../../lib/format';
import { GalleryPanel } from './Gallery';
import { KvEditor, SITE_FIELDS } from './KvEditor';
import { ProgrammesPanel } from './Programmes';
import { TeachersPanel } from './Teachers';
import { api } from '../../../services/api';

export function WebsiteAdmin() {
  const [tab, setTab] = useState('Page text');
  return (
    <>
      <div className="p-tabs-top"><Tabs tabs={['Page text', 'Programmes', 'Gallery', 'Teachers on website', 'Newsletter']} value={tab} onChange={setTab} /></div>
      {tab === 'Page text' && <KvEditor table="site_content" title="Website content" subtitle="Edit the text and contact details shown on the public website." icon={Globe} fields={SITE_FIELDS} />}
      {tab === 'Programmes' && <ProgrammesPanel />}
      {tab === 'Gallery' && <GalleryPanel />}
      {tab === 'Teachers on website' && <TeachersPanel />}
      {tab === 'Newsletter' && <SubscribersPanel />}
    </>
  );
}

/** Newsletter sign-ups from the website footer. Sending is done from the school's mailing service. */
function SubscribersPanel() {
  const toast = useToast();
  const { data, error, reload } = useApi('/admin/subscribers');
  const [removing, setRemoving] = useState(null);
  const emails = (data || []).map((s) => s.email);
  const download = () => {
    const csv = ['email,signed_up', ...(data || []).map((s) => `${s.email},${s.created_at}`)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `newsletter-subscribers-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <PageHeader
        title="Newsletter subscribers"
        subtitle="Email addresses collected by the sign-up form in the website footer. To send a newsletter, download the list and import it into your mailing service (for example Mailchimp or Brevo)."
        icon={Mail}
        actions={data?.length ? (
          <>
            <button className="p-btn p-btn--ghost" onClick={async () => { try { await navigator.clipboard.writeText(emails.join(', ')); toast('Email addresses copied.'); } catch { toast('Could not copy — use Download instead.', 'error'); } }}><Copy size={16} /> Copy all</button>
            <button className="p-btn p-btn--primary" onClick={download}><Download size={16} /> Download CSV</button>
          </>
        ) : null}
      />
      <Card>
        <ErrorNote error={error} />
        {!data ? <Loading /> : !data.length ? <Empty icon={Mail} title="No subscribers yet" text="Sign-ups from the website footer will appear here." /> : (
          <div className="p-table-scroll">
            <table className="p-table">
              <thead><tr><th>Email</th><th>Signed up</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {data.map((s) => (
                  <tr key={s.id}>
                    <td data-label="Email"><a className="p-link" href={`mailto:${s.email}`}>{s.email}</a></td>
                    <td data-label="Signed up">{fmtDate(s.created_at)}</td>
                    <td data-label=""><button className="p-icon-btn" aria-label={`Remove ${s.email}`} onClick={() => setRemoving(s)}><Trash2 size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {removing && (
        <Confirm
          text={`Remove ${removing.email} from the newsletter list?`}
          confirmLabel="Remove"
          onClose={() => setRemoving(null)}
          onConfirm={async () => { await api(`/admin/subscribers/${removing.id}`, { method: 'DELETE' }); toast('Subscriber removed.'); reload(); }}
        />
      )}
    </>
  );
}
