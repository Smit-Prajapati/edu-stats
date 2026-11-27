import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { testKeys, testsApi, type UpdateTestInput } from '@/services/tests/testsApi';
import type { MarkEntry, TestDetail } from '@/types/domain';
import { cellText, parseCell } from '@/utils/marksInput';

/** Edits a draft test's details (name, type, date, maximum marks, description). */
export function useUpdateTest(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTestInput) => testsApi.update(id, input),
    meta: { silent: true }, // the dialog shows the reason inline
    onSuccess: (detail) => {
      qc.setQueryData(testKeys.detail(id), detail);
      void qc.invalidateQueries({ queryKey: testKeys.all });
    },
  });
}

export function useTestDetail(id: string) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: testKeys.detail(id),
    queryFn: ({ signal }) => testsApi.get(id, signal),
  });

  const publish = useMutation({
    mutationFn: () => testsApi.publish(id),
    meta: { silent: true }, // the confirm dialog shows the reason inline
    onSuccess: (detail) => {
      qc.setQueryData(testKeys.detail(id), detail);
      void qc.invalidateQueries({ queryKey: testKeys.all });
    },
  });

  const save = useMutation({
    mutationFn: (input: { entries: MarkEntry[]; reason?: string }) => testsApi.saveMarks(id, input),
    meta: { silent: true }, // shown as the "could not save" indicator / correction form error
    onSuccess: (detail) => qc.setQueryData(testKeys.detail(id), detail),
  });

  return { detail: query.data, isLoading: query.isLoading, error: query.error, refetch: query.refetch, publish, save };
}

/**
 * The marks grid's working state. `values` holds what is typed in each cell and nothing is sent anywhere
 * while typing: the changes (compared with the server copy) are collected in `dirtyEntries` until the page
 * saves them with the Save button (a published test also needs a reason, see the correction form).
 */
export function useMarksEditor(
  detail: TestDetail | undefined,
) {
  const [values, setValues] = useState<Record<string, string>>({});
  const loadedFor = useRef<string | null>(null);
  const latest = useRef(detail);
  latest.current = detail;

  // Fill the grid once per test; later server responses must not overwrite what is being typed.
  useEffect(() => {
    if (detail && loadedFor.current !== detail.test.id) {
      loadedFor.current = detail.test.id;
      setValues(Object.fromEntries(detail.students.map((s) => [s.studentUserId, cellText(s)])));
    }
  }, [detail]);

  const maxMarks = detail?.test.maxMarks ?? 0;

  /** Entries that are valid and differ from the saved copy, plus the cells with invalid text. */
  const evaluate = useCallback(
    (current: Record<string, string>) => {
      const entries: MarkEntry[] = [];
      const invalid = new Set<string>();
      for (const s of latest.current?.students ?? []) {
        const text = current[s.studentUserId];
        if (text === undefined) continue;
        const parsed = parseCell(text, maxMarks);
        if (!parsed.ok) {
          invalid.add(s.studentUserId);
          continue;
        }
        if (parsed.status !== s.status || parsed.marks !== s.marks) {
          entries.push({ studentUserId: s.studentUserId, status: parsed.status, marks: parsed.marks });
        }
      }
      return { entries, invalid };
    },
    [maxMarks],
  );

  const { entries: dirtyEntries, invalid } = useMemo(() => evaluate(values), [evaluate, values, detail]);

  const setCell = useCallback((studentUserId: string, text: string) => {
    setValues((v) => ({ ...v, [studentUserId]: text }));
  }, []);

  const setMany = useCallback((updates: Record<string, string>) => {
    setValues((v) => ({ ...v, ...updates }));
  }, []);

  const reset = useCallback(() => {
    if (latest.current) setValues(Object.fromEntries(latest.current.students.map((s) => [s.studentUserId, cellText(s)])));
  }, []);

  return { values, setCell, setMany, reset, dirtyEntries, invalid };
}
