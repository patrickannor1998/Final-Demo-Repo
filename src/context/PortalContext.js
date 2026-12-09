import { createContext, useContext } from 'react';

// { me, lookups: { classes, subjects, teachers, classMap, subjectMap, teacherMap }, go(section), refreshMe() }
export const PortalContext = createContext(null);

export const usePortal = () => useContext(PortalContext);

export const opt = (rows = [], label = 'name') => rows.map((r) => ({ value: r.id, label: typeof label === 'function' ? label(r) : r[label] }));
