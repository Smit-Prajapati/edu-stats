import Box from '@mui/material/Box';
import { Check, ChevronRight } from 'lucide-react';
import { Card, IconDisc, List, ListRow, Row, Text } from '@/components/common';
import { styled } from '@/styles/styled';
import type { SchoolSummary } from '@/types/domain';

const Head = styled(Box)(({ theme }) => ({
  padding: `${theme.app.spacing[5]} ${theme.app.spacing[5]} ${theme.app.spacing[3]}`,
}));

interface Props {
  counts: SchoolSummary['counts'];
}

/** First-run guidance. Disappears once the school's basic structure exists. */
export function SetupChecklist({ counts }: Props) {
  const steps = [
    { label: 'Add teachers', hint: 'Every class needs a class teacher', to: '/teachers', done: counts.teachers > 0 },
    { label: 'Create classes', hint: 'Grades and sections for this academic year', to: '/classes', done: counts.classes > 0 },
    { label: 'Add subjects', hint: 'What your school teaches, then assign them to classes', to: '/subjects', done: counts.subjects > 0 },
    { label: 'Add students', hint: 'Enrol students into their classes', to: '/students', done: counts.students > 0 },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;

  return (
    <Card padded={false}>
      <Head>
        <Row justify="between">
          <Text variant="heading">Get started</Text>
          <Text variant="small" tone="muted">
            {doneCount} of {steps.length} done
          </Text>
        </Row>
      </Head>
      <List>
        {steps.map((step) => (
          <ListRow
            key={step.to}
            to={step.to}
            leading={<IconDisc size="sm" tone={step.done ? 'filled' : 'outline'}>{step.done && <Check size={14} aria-hidden />}</IconDisc>}
            title={step.label}
            subtitle={step.hint}
            trailing={<ChevronRight size={18} aria-hidden />}
          />
        ))}
      </List>
    </Card>
  );
}
