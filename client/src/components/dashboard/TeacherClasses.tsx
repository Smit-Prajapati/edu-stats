import Paper from '@mui/material/Paper';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, UserRound, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Columns, EmptyState, Row, Skeleton, Stack, Text } from '@/components/common';
import { teachingKeys, testsApi } from '@/services/tests/testsApi';
import { styled, transient } from '@/styles/styled';

const Tile = styled(Paper, { shouldForwardProp: transient })<{ $variant: number }>(({ theme, $variant }) => {
  const color = theme.app.variants[$variant % theme.app.variants.length]!;
  return {
    padding: theme.app.spacing[5],
    backgroundColor: color.bg,
    color: color.ink,
    borderRadius: theme.app.radius.lg,
    boxShadow: 'none',
    textDecoration: 'none',
    display: 'block',
    transition: `transform ${theme.app.transitions.base}`,
    '&:hover': { transform: 'translateY(-2px)' },
  };
});

/** The class the teacher leads: outlined in the brand colour on a soft wash, so it stands apart from the pastel tiles. */
const LeadTile = styled(Paper)(({ theme }) => ({
  padding: theme.app.spacing[5],
  backgroundColor: theme.app.colors.primarySoft,
  color: theme.app.colors.textStrong,
  border: `2px solid ${theme.app.colors.primary}`,
  borderRadius: theme.app.radius.lg,
  boxShadow: 'none',
  textDecoration: 'none',
  display: 'block',
  transition: `transform ${theme.app.transitions.base}`,
  '&:hover': { transform: 'translateY(-2px)' },
}));

const LeadMark = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.app.spacing[2],
  alignSelf: 'flex-start',
  padding: `${theme.app.spacing[1]} ${theme.app.spacing[3]}`,
  borderRadius: theme.app.radius.sm,
  backgroundColor: theme.app.colors.primary,
  color: theme.app.colors.onPrimary,
  fontSize: theme.app.typography.fontSize.xs,
  fontWeight: theme.app.typography.fontWeight.semibold,
}));

const asLink = (to: string) => ({ component: Link, to }) as object;

/** The signed-in teacher's own classes and the subjects they teach in each. Nothing about other classes. */
export function TeacherClasses() {
  const query = useQuery({
    queryKey: teachingKeys.list(),
    queryFn: ({ signal }) => testsApi.teachingClasses(signal),
  });
  const classes = query.data ?? [];

  if (query.isLoading) {
    return (
      <Columns xs={1} sm={2} lg={3}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height="9rem" />
        ))}
      </Columns>
    );
  }
  if (query.error) {
    return (
      <Card>
        <EmptyState
          title="Could not load your classes"
          description="Please check your connection and try again."
          action={<Button size="sm" onClick={() => void query.refetch()}>Retry</Button>}
        />
      </Card>
    );
  }
  if (classes.length === 0) {
    return (
      <Card>
        <EmptyState
          title="No classes assigned yet"
          description="Your principal will assign you as a class teacher or to subjects. They will appear here."
        />
      </Card>
    );
  }

  // The classes the teacher leads come first, in their own style; the others follow in the pastel tiles.
  const led = classes.filter((c) => c.isClassTeacher);
  const taught = classes.filter((c) => !c.isClassTeacher);

  return (
    <Columns xs={1} sm={2} lg={3}>
      {led.map((c) => (
        <LeadTile key={c.id} {...asLink(`/classes/${c.id}`)} aria-label={`Open ${c.name}, the class you lead`}>
          <Stack gap={3}>
            <LeadMark>
              <UserRound size={14} aria-hidden /> Class teacher
            </LeadMark>
            <Text variant="heading" tone="strong" weight="bold">
              {c.name}
            </Text>
            <Row gap={2}>
              <Users size={16} aria-hidden />
              <Text variant="small" tone="inherit" weight="medium">
                {c.studentCount} {c.studentCount === 1 ? 'student' : 'students'}
              </Text>
            </Row>
            {c.subjects.length > 0 && (
              <Row gap={2} wrap>
                {c.subjects.map((s) => (
                  <Badge key={s.id}>{s.name}</Badge>
                ))}
              </Row>
            )}
            <Row gap={2}>
              <Text variant="small" tone="inherit" weight="medium">
                Open class
              </Text>
              <ArrowRight size={16} aria-hidden />
            </Row>
          </Stack>
        </LeadTile>
      ))}
      {taught.map((c, i) => (
        <Tile key={c.id} $variant={i} {...asLink(`/classes/${c.id}`)} aria-label={`Open ${c.name}`}>
          <Stack gap={3}>
            <Text variant="heading" tone="inherit" weight="bold">
              {c.name}
            </Text>
            <Row gap={2}>
              <Users size={16} aria-hidden />
              <Text variant="small" tone="inherit" weight="medium">
                {c.studentCount} {c.studentCount === 1 ? 'student' : 'students'}
              </Text>
            </Row>
            {c.subjects.length > 0 && (
              <Row gap={2} wrap>
                {c.subjects.map((s) => (
                  <Badge key={s.id}>{s.name}</Badge>
                ))}
              </Row>
            )}
          </Stack>
        </Tile>
      ))}
    </Columns>
  );
}
