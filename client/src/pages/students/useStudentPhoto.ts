import { useMutation, useQueryClient } from '@tanstack/react-query';
import { pointsKeys } from '@/services/points/pointsApi';
import { redemptionKeys } from '@/services/rewards/rewardsApi';
import { studentKeys } from '@/services/school/schoolKeys';
import { studentPhotoApi } from '@/services/school/studentPhotoApi';

/** Everything that shows a student's picture is read again after a change. */
function useRefreshPhotos() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: studentKeys.all });
    void qc.invalidateQueries({ queryKey: pointsKeys.all });
    void qc.invalidateQueries({ queryKey: redemptionKeys.all });
  };
}

interface UploadInput {
  studentId: string;
  blob: Blob;
  onProgress: (percent: number) => void;
}

/** Sign, upload to Cloudinary, save. The three steps run in order; any failure stops the rest and shows its message. */
export function useUploadStudentPhoto() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: async ({ studentId, blob, onProgress }: UploadInput) => {
      const signed = await studentPhotoApi.signature(studentId);
      await studentPhotoApi.upload(signed, blob, onProgress);
      return studentPhotoApi.save(studentId, signed.publicId);
    },
    meta: { silent: true }, // the dialog shows the message inline
    onSuccess: refresh,
  });
}

export function useRemoveStudentPhoto() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: (studentId: string) => studentPhotoApi.remove(studentId),
    meta: { silent: true },
    onSuccess: refresh,
  });
}
