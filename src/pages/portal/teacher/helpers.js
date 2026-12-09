

const GRADES = [[80, 'A'], [70, 'B'], [60, 'C'], [50, 'D'], [40, 'E'], [0, 'F']];

export const gradeOf = (t) => GRADES.find(([m]) => t >= m)[1];

export const TERMS = ['First Term', 'Second Term', 'Third Term'];

/** Subjects the user may record for a class. */
export function subjectsFor(me, lookups, classId) {
  if (!classId) return [];
  if (me.user.role === 'admin' || (me.homeroomIds || []).includes(Number(classId))) return lookups.subjects;
  const ids = me.pairs.filter((p) => p.class_id === Number(classId)).map((p) => p.subject_id);
  return lookups.subjects.filter((s) => ids.includes(s.id));
}
