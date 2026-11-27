import { AppLink, EmptyState } from '@/components/common';

export default function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you are looking for does not exist."
      action={<AppLink to="/">Go to dashboard</AppLink>}
    />
  );
}
