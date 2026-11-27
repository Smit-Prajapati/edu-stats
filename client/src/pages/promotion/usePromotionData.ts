import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { promotionApi, promotionKeys } from '@/services/promotion/promotionApi';
import { useAuthStore } from '@/store/authStore';

export function usePromotionOverview() {
  return useQuery({ queryKey: promotionKeys.detail('overview'), queryFn: ({ signal }) => promotionApi.overview(signal) });
}

export function usePromotionClasses() {
  return useQuery({ queryKey: promotionKeys.list(), queryFn: ({ signal }) => promotionApi.classes(signal) });
}

/** The students of one class; loads only while its dialog is open. */
export function usePromotionStudents(classId: string | null) {
  return useQuery({
    queryKey: promotionKeys.detail(`students:${classId}`),
    queryFn: ({ signal }) => promotionApi.students(classId!, signal),
    enabled: classId !== null,
  });
}

/**
 * Runs the promotion. The whole school changes year, so every cached list is dropped, and the year shown in the top
 * bar follows the new one.
 */
export function useRunPromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: promotionApi.run,
    meta: { silent: true }, // the confirm dialog shows the error inline
    onSuccess: (result) => {
      useAuthStore.setState((s) => (s.user ? { user: { ...s.user, academicYear: result.year.name } } : {}));
      void qc.invalidateQueries();
    },
  });
}
