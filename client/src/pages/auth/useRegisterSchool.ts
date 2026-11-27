import { useMutation } from '@tanstack/react-query';
import { schoolApi, type RegisterSchoolInput } from '@/services/school/schoolApi';

/** Submits a school registration. Success means "pending approval": there is no session to start. */
export function useRegisterSchool() {
  return useMutation({
    mutationFn: (input: RegisterSchoolInput) => schoolApi.register(input),
    meta: { silent: true }, // the form renders the error inline
  });
}
