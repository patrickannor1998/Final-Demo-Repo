import { useMemo } from 'react';
import { useApi } from './useApi';
import { sortTerms, termKey } from '../lib/academics';

// ---------------- results & performance ----------------
export function useResults(studentId) {
  const { data, loading } = useApi(studentId ? `/r/results?student_id=${studentId}` : null);
  const terms = useMemo(() => sortTerms([...new Set((data || []).map(termKey))]), [data]);
  return { data: data || [], loading, terms };
}
