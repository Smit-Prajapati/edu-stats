import { ArrowRight, Check } from 'lucide-react';
import { AppLink } from '../AppLink/AppLink';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { Row, Stack } from '../Layout/Layout';
import { Modal } from '../Modal/Modal';
import { Text } from '../Text/Text';

export interface PrerequisiteStep {
  label: string;
  done: boolean;
  /** Where to go to complete it. */
  to: string;
}

interface PrerequisiteModalProps {
  open: boolean;
  title: string;
  steps: PrerequisiteStep[];
  onClose: () => void;
}

/** "Do this first": shows what is still missing before an action can be taken, in order. */
export function PrerequisiteModal({ open, title, steps, onClose }: PrerequisiteModalProps) {
  const nextIndex = steps.findIndex((s) => !s.done);
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <Stack gap={4}>
        <Text variant="small" tone="secondary">
          Please complete these steps first, in this order.
        </Text>
        <Stack gap={2}>
          {steps.map((step, i) => (
            <Card key={step.label} soft={!step.done} padded={false}>
              <Row>
                <Stack gap={0} grow>
                  <Row>
                    <Avatar name={step.done ? '✓' : String(i + 1)} size={28} />
                    <Text weight="medium" tone={step.done ? 'muted' : 'strong'}>
                      {step.label}
                    </Text>
                  </Row>
                </Stack>
                {step.done && <Check size={16} aria-label="Done" />}
                {i === nextIndex && (
                  <AppLink to={step.to} onClick={onClose} emphasis>
                    Start <ArrowRight size={14} aria-hidden />
                  </AppLink>
                )}
              </Row>
            </Card>
          ))}
        </Stack>
        <Button fullWidth variant="secondary" onClick={onClose}>
          Close
        </Button>
      </Stack>
    </Modal>
  );
}
