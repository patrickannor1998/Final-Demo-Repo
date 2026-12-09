import { useMemo, useState } from 'react';
import { CalendarDays, Clock, Coffee, MessageSquare, Plus, Reply, Soup, Star, Utensils } from 'lucide-react';
import { FormModal } from '../../../components/portal/Form';
import { useToast } from '../../../components/portal/Toast';
import { Badge, Card, Empty, Loading, PageHeader, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDate, fmtDay, timeAgo, todayISO } from '../../../lib/format';
import { create } from '../../../services/api';

// ---------------- meals ----------------
const MEAL_ICON = { Breakfast: Coffee, Lunch: Utensils, Snack: Soup };

export function TodayMeals({ compact }) {
  const today = todayISO();
  const { data } = useApi(`/r/meals?date_from=${today}&date_to=${today}`);
  if (!data) return <Loading />;
  if (!data.length) return <Empty icon={Utensils} title="No meals published for today" />;
  return (
    <div className={`meal-cards ${compact ? 'is-compact' : ''}`}>
      {['Breakfast', 'Lunch', 'Snack'].map((t) => {
        const m = data.find((x) => x.meal_type === t);
        if (!m) return null;
        const I = MEAL_ICON[t];
        return (
          <div key={t} className={`meal-card meal-card--${t.toLowerCase()}`}>
            <span className="meal-card__icon"><I size={20} /></span>
            <small>{t}</small>
            <strong>{m.menu}</strong>
            {!compact && <span>{m.description}</span>}
            {!compact && m.allergens && <Badge color="orange">Contains: {m.allergens}</Badge>}
          </div>
        );
      })}
    </div>
  );
}

export function MealsView({ canFeedback }) {
  const { child } = usePortal();
  const toast = useToast();
  const { data: week } = useApi('/r/meal_timetable');
  const from = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10);
  const { data: recent } = useApi(`/r/meals?date_from=${from}&date_to=${todayISO()}`);
  const { data: myFeedback, reload } = useApi(canFeedback ? '/r/feedback?type=Meal' : null);
  const [rating, setRating] = useState(null); // meal row
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long' });
  const byDate = useMemo(() => {
    const g = {};
    (recent || []).forEach((m) => { (g[m.date] ||= []).push(m); });
    return Object.entries(g).sort((a, b) => b[0].localeCompare(a[0]));
  }, [recent]);

  return (
    <>
      <PageHeader title="School meals" subtitle={canFeedback ? `What ${child?.name?.split(' ')[0] || 'your child'} eats at school` : 'Daily menu and weekly meal timetable'} icon={Utensils} />
      <Card title={`Today · ${fmtDate(todayISO(), { weekday: 'long' })}`} icon={Utensils}><TodayMeals /></Card>
      <div className="p-grid p-grid--2">
        <Card title="Weekly meal timetable" icon={CalendarDays} pad={false}>
          <table className="p-table p-table--plain">
            <thead><tr><th>Day</th><th>Breakfast</th><th>Lunch</th><th>Snack</th></tr></thead>
            <tbody>
              {(week || []).map((d) => (
                <tr key={d.id} className={d.day === today ? 'is-today' : ''}>
                  <th>{d.day}</th><td>{d.breakfast}</td><td><strong>{d.lunch}</strong></td><td>{d.snack}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Recent meals" icon={Clock}>
          <ul className="meal-history">
            {byDate.slice(0, 6).map(([date, meals]) => (
              <li key={date}>
                <span className="meal-history__date">{fmtDay(date)}</span>
                <span>{meals.find((m) => m.meal_type === 'Lunch')?.menu || meals[0].menu}</span>
                {canFeedback && (
                  <button className="p-btn p-btn--soft p-btn--sm" onClick={() => setRating(meals.find((m) => m.meal_type === 'Lunch') || meals[0])}>
                    <Star size={14} /> Rate
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {canFeedback && (
        <Card title="My meal feedback" icon={MessageSquare} actions={<button className="p-btn p-btn--primary p-btn--sm" onClick={() => setRating({})}><Plus size={14} /> Give feedback</button>}>
          {(myFeedback || []).length === 0 ? <Empty title="No meal feedback yet" text="Tell us what your child thinks of the school meals." /> : (
            <ul className="feedback-list">
              {myFeedback.map((f) => (
                <li key={f.id}>
                  <div className="feedback-list__top"><Stars value={f.rating} /> <StatusBadge status={f.status} /> <small>{timeAgo(f.created_at)}</small></div>
                  <p>{f.message}</p>
                  {f.reply && <p className="feedback-list__reply"><Reply size={14} /> <strong>School:</strong> {f.reply}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      {rating && (
        <FormModal
          title={rating.menu ? `Rate: ${rating.menu}` : 'Meal feedback'}
          fields={[
            { name: 'rating', label: 'Rating', type: 'select', options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${'★'.repeat(n)}${'☆'.repeat(5 - n)}  (${n}/5)` })), required: true, full: true },
            { name: 'message', label: 'Your comments', type: 'textarea', required: true, full: true, placeholder: 'e.g. My child enjoyed the jollof but the portion was small.' },
          ]}
          initial={{ rating: 5 }}
          submitLabel="Send feedback"
          onSubmit={async (v) => {
            await create('feedback', { type: 'Meal', subject: rating.menu ? `${rating.meal_type} on ${fmtDate(rating.date)}` : 'Meal feedback', meal_id: rating.id, rating: Number(v.rating), message: v.message });
            toast('Thank you! Your feedback has been sent to the school.');
            reload();
          }}
          onClose={() => setRating(null)}
        />
      )}
    </>
  );
}

export const Stars = ({ value }) => (
  <span className="stars" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= value ? 'currentColor' : 'none'} />)}
  </span>
);
