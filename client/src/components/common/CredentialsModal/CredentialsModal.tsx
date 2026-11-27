import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { IssuedCredentials } from '@/types/domain';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { Stack } from '../Layout/Layout';
import { Modal } from '../Modal/Modal';
import { Skeleton } from '../Skeleton/Skeleton';
import { Text } from '../Text/Text';

interface CredentialsModalProps {
  /** null = nothing to show yet (loading, or closed). */
  credentials: IssuedCredentials | null;
  name: string;
  /** Replaces the sentence above the details (e.g. for a smartboard, which is not a person). */
  description?: string;
  open: boolean;
  loading?: boolean;
  onClose: () => void;
}

/** Shows a person's login details, with a copy button. Used right after creating an account and for lookups. */
export function CredentialsModal({ credentials, name, description, open, loading = false, onClose }: CredentialsModalProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!credentials?.password) return;
    try {
      await navigator.clipboard.writeText(`Username: ${credentials.username}\nPassword: ${credentials.password}`);
      setCopied(true);
    } catch {
      /* clipboard can be blocked; the details are on screen anyway */
    }
  };

  const close = () => {
    setCopied(false);
    onClose();
  };

  return (
    <Modal open={open} title={`Login details for ${name}`} onClose={close}>
      <Stack gap={4}>
        <Text variant="small" tone="secondary">
          {description ?? `Share these with ${name}. They sign in with the username and password below.`}
        </Text>
        <Card soft>
          <Stack gap={3}>
            <Stack gap={0}>
              <Text variant="caption" tone="muted">
                Username
              </Text>
              {loading ? <Skeleton width="10rem" height="1.25rem" /> : <Text mono weight="semibold" tone="strong">{credentials?.username}</Text>}
            </Stack>
            <Stack gap={0}>
              <Text variant="caption" tone="muted">
                Password
              </Text>
              {loading ? (
                <Skeleton width="8rem" height="1.25rem" />
              ) : credentials?.password ? (
                <Text mono weight="semibold" tone="strong">{credentials.password}</Text>
              ) : (
                <Text tone="muted">
                  The password is not stored for this account (it was created before password viewing existed, or the encryption key changed). Password reset is not built yet.
                </Text>
              )}
            </Stack>
          </Stack>
        </Card>
        {credentials?.password && (
          <Button fullWidth variant="secondary" startIcon={copied ? <Check size={18} /> : <Copy size={18} />} onClick={copy}>
            {copied ? 'Copied' : 'Copy details'}
          </Button>
        )}
        <Button fullWidth onClick={close}>
          Done
        </Button>
      </Stack>
    </Modal>
  );
}
