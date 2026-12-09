import { Coffee, Utensils } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { todayISO } from '../../../lib/format';
import { DAYS } from './helpers';

// ---------------- meals ----------------
export function MealTimetablePanel() {
  return (
    <CrudPanel
      resource="meal_timetable" title="Weekly meal timetable" subtitle="The standard menu for each school day, shown to parents and students." icon={Utensils} createLabel="Day"
      fields={[
        { name: 'day', label: 'Day', type: 'select', required: true, options: DAYS },
        { name: 'breakfast', label: 'Breakfast', required: true },
        { name: 'lunch', label: 'Lunch', required: true },
        { name: 'snack', label: 'Snack' },
      ]}
    />
  );
}

export function MealsPanel() {
  return (
    <CrudPanel
      resource="meals" title="Daily meals" subtitle="Publish what pupils ate (or will eat) each day. Parents are notified about new meals." icon={Coffee} createLabel="Meal"
      defaults={{ date: todayISO(), meal_type: 'Lunch' }}
      filters={[{ name: 'meal_type', label: 'Meal', options: ['Breakfast', 'Lunch', 'Snack'] }]}
      fields={[
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'meal_type', label: 'Meal', type: 'select', required: true, options: ['Breakfast', 'Lunch', 'Snack'] },
        { name: 'menu', label: 'Menu', required: true, full: true },
        { name: 'description', label: 'Description', type: 'textarea', full: true, table: false },
        { name: 'allergens', label: 'Allergens', placeholder: 'e.g. Groundnuts, Egg' },
      ]}
    />
  );
}
