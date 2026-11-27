import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { pointsApi, pointsKeys, type AwardInput } from '@/services/points/pointsApi';
import type { LeaderboardBoard, LeaderboardPeriod, PointSettings } from '@/types/domain';

interface LeaderboardFilters {
  board: LeaderboardBoard;
  period: LeaderboardPeriod;
  /** undefined = every class; an empty list = nothing selected (no request, empty result). */
  classIds?: string[];
}

/** The top 10 for a board and period. `classes` is what the caller may filter by (stable between renders). */
export function useLeaderboard({ board, period, classIds }: LeaderboardFilters) {
  const filters = { board, period, classIds: classIds?.join(',') };
  const nothing = classIds?.length === 0;
  const query = useQuery({
    queryKey: pointsKeys.list(filters),
    queryFn: ({ signal }) => pointsApi.leaderboard(filters, signal),
    enabled: !nothing,
  });
  // The rows show a skeleton while a new board / period / filter loads, but the class filter keeps its options.
  const lastClasses = useRef<typeof query.data extends infer D ? (D extends { classes: infer C } ? C : never) : never>([] as never);
  if (query.data) lastClasses.current = query.data.classes;
  const classes = useMemo(() => lastClasses.current, [query.data]);
  return {
    rows: nothing ? [] : (query.data?.data ?? []),
    classes,
    isLoading: !nothing && query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useAwardableStudents(enabled: boolean) {
  const query = useQuery({
    queryKey: pointsKeys.detail('awardable'),
    queryFn: ({ signal }) => pointsApi.awardableStudents(signal),
    enabled,
  });
  return { students: query.data ?? [], isLoading: query.isLoading };
}

export function useAwardPoints() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AwardInput) => pointsApi.award(input),
    meta: { silent: true }, // the dialog shows the error inline
    // leaderboards and every student's history change
    onSuccess: () => qc.invalidateQueries({ queryKey: pointsKeys.all }),
  });
}

/** One student's ledger and achievements. Loads only while its dialog is open. */
export function useStudentPoints(id: string | null) {
  return useQuery({
    queryKey: pointsKeys.detail(`student:${id}`),
    queryFn: ({ signal }) => pointsApi.studentPoints(id!, signal),
    enabled: id !== null,
  });
}

export function usePointSettings() {
  return useQuery({
    queryKey: pointsKeys.detail('settings'),
    queryFn: ({ signal }) => pointsApi.settings(signal),
  });
}

export function useSavePointSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PointSettings) => pointsApi.saveSettings(input),
    meta: { silent: true }, // the form shows the error inline
    onSuccess: (saved) => qc.setQueryData(pointsKeys.detail('settings'), saved),
  });
}

export function useAchievements() {
  return useQuery({
    queryKey: pointsKeys.detail('achievements'),
    queryFn: ({ signal }) => pointsApi.achievements(signal),
  });
}
