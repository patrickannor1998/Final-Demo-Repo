import { TasksView } from '../common/Tasks';
import { ChildBanner, withChild } from './helpers';

export const ChildTasks = (types, title, icon, subtitle) => withChild((c) => (
  <>
    <ChildBanner />
    <TasksView studentId={c.id} classId={c.class_id} types={types} title={title} icon={icon} subtitle={subtitle(c)} />
  </>
));
