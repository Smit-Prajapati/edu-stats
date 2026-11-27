import { useQuery } from '@tanstack/react-query';
import { CredentialsModal } from '@/components/common';
import { schoolApi, type PersonKind } from '@/services/school/schoolApi';
import { credentialKeys } from '@/services/school/schoolKeys';

interface Props {
  kind: PersonKind | 'smartboards';
  /** Replaces the sentence above the details (smartboards are not people). */
  description?: string;
  /** null = closed. */
  person: { id: string; name: string } | null;
  onClose: () => void;
}

/** Looks up (view-only) the login details of one teacher or student when opened. */
export function PersonCredentialsModal({ kind, description, person, onClose }: Props) {
  const query = useQuery({
    queryKey: credentialKeys.detail(`${kind}:${person?.id}`),
    queryFn: ({ signal }) => schoolApi.credentials(kind, person!.id, signal),
    enabled: person !== null,
    staleTime: 0,
    gcTime: 0, // never keep passwords cached after the dialog closes
  });

  return (
    <CredentialsModal
      open={person !== null}
      name={person?.name ?? ''}
      description={description}
      loading={query.isLoading}
      credentials={query.data ?? null}
      onClose={onClose}
    />
  );
}
