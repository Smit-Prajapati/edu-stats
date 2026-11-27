import { useQuery } from '@tanstack/react-query';
import { schoolApi } from '@/services/school/schoolApi';
import { teacherKeys } from '@/services/school/schoolKeys';

/** Active teachers (id + name) for pickers and for "add a teacher first" prerequisites. */
export function useTeacherOptions() {
  const query = useQuery({
    queryKey: teacherKeys.detail('options'),
    queryFn: ({ signal }) => schoolApi.teacherOptions(signal),
  });
  return { teachers: query.data ?? [], isLoading: query.isLoading };
}
