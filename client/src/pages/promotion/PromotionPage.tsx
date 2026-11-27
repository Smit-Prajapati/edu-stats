import { ArrowRight, School } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PromotionExceptionsModal } from '@/components/promotion/PromotionExceptionsModal';
import {
  Button,
  Columns,
  ConfirmModal,
  DataTable,
  EmptyState,
  IconCell,
  Input,
  Modal,
  PageHeader,
  Section,
  Select,
  Skeleton,
  Stack,
  Switch,
  Text,
  type DataColumn,
} from '@/components/common';
import { useTeacherOptions } from '@/hooks/useTeacherOptions';
import { normalizeError } from '@/services/api/apiError';
import type { PromotionClass, PromotionInput, PromotionOutcome, PromotionResult } from '@/types/domain';
import { usePromotionClasses, usePromotionOverview, useRunPromotion } from './usePromotionData';

/** What the principal changed for one class; anything not changed follows the suggestion. */
interface RowEdit {
  toName?: string;
  final?: boolean;
  teacherId?: string;
}

const day = (iso: string) => iso.slice(0, 10);

/**
 * Year-end promotion on one page: name the new year, say where each class goes (and who leads it), mark the few
 * students who repeat or leave, then confirm. The old year is kept as history; the new one becomes current.
 */
export default function PromotionPage() {
  const navigate = useNavigate();
  const overview = usePromotionOverview();
  const classes = usePromotionClasses();
  const { teachers } = useTeacherOptions();
  const run = useRunPromotion();

  const [year, setYear] = useState<{ name?: string; startsOn?: string; endsOn?: string }>({});
  const [edits, setEdits] = useState<Record<string, RowEdit>>({});
  const [exceptions, setExceptions] = useState<Record<string, Record<string, PromotionOutcome>>>({});
  const [copySubjects, setCopySubjects] = useState(true);
  const [carryOverPoints, setCarryOverPoints] = useState(true);
  const [picking, setPicking] = useState<PromotionClass | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<PromotionResult | null>(null);

  const suggested = overview.data?.suggestedYear;
  const nextYear = {
    name: year.name ?? suggested?.name ?? '',
    startsOn: year.startsOn ?? (suggested ? day(suggested.startsOn) : ''),
    endsOn: year.endsOn ?? (suggested ? day(suggested.endsOn) : ''),
  };

  const rows = classes.data ?? [];
  const rowOf = (c: PromotionClass) => ({
    toName: edits[c.id]?.toName ?? c.suggestedName,
    final: edits[c.id]?.final ?? false,
    teacherId: edits[c.id]?.teacherId ?? c.classTeacher.id,
  });
  const edit = (id: string, patch: RowEdit) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...patch } }));

  const teacherOptions = useMemo(() => teachers.map((t) => ({ value: t.id, label: t.name })), [teachers]);

  // What will happen, for the confirm dialog.
  const totals = rows.reduce(
    (sum, c) => {
      const chosen = Object.values(exceptions[c.id] ?? {});
      const repeat = chosen.filter((o) => o === 'repeat').length;
      const leaveChosen = chosen.filter((o) => o === 'leave').length;
      const leave = rowOf(c).final ? c.studentCount - repeat : leaveChosen;
      return { repeat: sum.repeat + repeat, leave: sum.leave + leave, promote: sum.promote + c.studentCount - repeat - leave };
    },
    { repeat: 0, leave: 0, promote: 0 },
  );

  const problem = (() => {
    if (!nextYear.name.trim()) return 'Enter the name of the new year.';
    if (!nextYear.startsOn || !nextYear.endsOn || nextYear.endsOn <= nextYear.startsOn) return 'The new year must end after it starts.';
    for (const c of rows) {
      const r = rowOf(c);
      if (!r.final && !r.toName.trim()) return `Enter the new name of ${c.name}.`;
      if (!r.teacherId) return `Choose a class teacher for ${c.name}.`;
    }
    return null;
  })();

  const submit = () => {
    const input: PromotionInput = {
      nextYear: { ...nextYear, name: nextYear.name.trim() },
      classes: rows.map((c) => {
        const r = rowOf(c);
        return { fromClassId: c.id, toName: r.final ? null : r.toName.trim(), classTeacherId: r.teacherId };
      }),
      exceptions: Object.values(exceptions).flatMap((byStudent) =>
        Object.entries(byStudent).map(([studentUserId, outcome]) => ({ studentUserId, outcome })),
      ),
      copySubjects,
      carryOverPoints,
    };
    run.mutate(input, {
      onSuccess: (result) => {
        setConfirming(false);
        setDone(result);
      },
    });
  };

  const columns: DataColumn<PromotionClass>[] = [
    {
      id: 'class',
      header: 'Class now',
      width: '14rem',
      cell: (c) => <IconCell icon={<School size={18} />} title={c.name} subtitle={`${c.studentCount} ${c.studentCount === 1 ? 'student' : 'students'}`} />,
    },
    {
      id: 'to',
      header: 'Next year',
      cell: (c) => {
        const r = rowOf(c);
        return (
          <Stack gap={1}>
            <Input
              label="New class name"
              value={r.final ? '' : r.toName}
              disabled={r.final}
              placeholder={r.final ? 'Students leave' : ''}
              onChange={(e) => edit(c.id, { toName: e.target.value })}
            />
            <Switch label="Final class (students leave)" checked={r.final} onChange={(final) => edit(c.id, { final })} />
          </Stack>
        );
      },
    },
    {
      id: 'teacher',
      header: 'Class teacher',
      width: '16rem',
      hideBelow: 'md',
      cell: (c) => <Select label="Class teacher" options={teacherOptions} value={rowOf(c).teacherId} onChange={(teacherId) => edit(c.id, { teacherId })} />,
    },
    {
      id: 'exceptions',
      header: 'Exceptions',
      width: '12rem',
      align: 'right',
      cell: (c) => {
        const count = Object.keys(exceptions[c.id] ?? {}).length;
        return (
          <Button size="sm" variant="secondary" onClick={() => setPicking(c)} disabled={c.studentCount === 0}>
            {count ? `${count} chosen` : 'Choose students'}
          </Button>
        );
      },
    },
  ];

  const loading = overview.isLoading || classes.isLoading;

  return (
    <Stack gap={6}>
      <PageHeader title="Year-end promotion" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Year-end' }]} />
      <Text variant="small" tone="muted">
        {overview.data
          ? `Moves ${overview.data.studentCount} students from ${overview.data.fromYear.name} into the next academic year. The old year is kept as history.`
          : 'Moves your students into the next academic year. The old year is kept as history.'}
      </Text>

      <Section title="New academic year">
        {loading ? (
          <Skeleton height="3.5rem" />
        ) : (
          <Columns xs={1} md={3} gap={3}>
            <Input
              label="Name"
              value={nextYear.name}
              onChange={(e) => setYear((y) => ({ ...y, name: e.target.value }))}
              hint={overview.data?.nextYearExists ? 'This year already exists and will be used.' : undefined}
            />
            <Input label="Starts on" type="date" value={nextYear.startsOn} onChange={(e) => setYear((y) => ({ ...y, startsOn: e.target.value }))} />
            <Input label="Ends on" type="date" value={nextYear.endsOn} onChange={(e) => setYear((y) => ({ ...y, endsOn: e.target.value }))} />
          </Columns>
        )}
      </Section>

      <Section title="Where each class goes">
        <DataTable
          label="Classes and where they move to"
          columns={columns}
          rows={rows}
          loading={classes.isLoading}
          error={Boolean(classes.error && !classes.data)}
          onRetry={() => void classes.refetch()}
          empty={<EmptyState title="No classes yet" description="Add classes and students before the year can end." />}
        />
      </Section>

      <Section title="Options">
        <Stack gap={1}>
          <Switch label="Start the new classes with the same subjects and teachers" checked={copySubjects} onChange={setCopySubjects} />
          <Switch label="Carry unspent points over (the leaderboard still starts from zero)" checked={carryOverPoints} onChange={setCarryOverPoints} />
        </Stack>
      </Section>

      <Stack gap={2}>
        {problem && rows.length > 0 && (
          <Text variant="small" tone="muted">
            {problem}
          </Text>
        )}
        <div>
          <Button endIcon={<ArrowRight size={16} />} disabled={loading || rows.length === 0 || Boolean(problem)} onClick={() => setConfirming(true)}>
            Review and promote
          </Button>
        </div>
      </Stack>

      <PromotionExceptionsModal
        cls={picking}
        final={picking ? rowOf(picking).final : false}
        value={picking ? (exceptions[picking.id] ?? {}) : {}}
        onChange={(next) => picking && setExceptions((e) => ({ ...e, [picking.id]: next }))}
        onClose={() => setPicking(null)}
      />

      <ConfirmModal
        open={confirming}
        title={`Start ${nextYear.name}?`}
        confirmLabel="Promote students"
        message={
          <>
            {totals.promote} move up, {totals.repeat} repeat their class and {totals.leave} leave the school (their accounts are deactivated).{' '}
            {nextYear.name} becomes the current year and the old year stays as history. This cannot be undone from here.
          </>
        }
        loading={run.isPending}
        error={run.error ? normalizeError(run.error).message : undefined}
        onConfirm={submit}
        onClose={() => {
          setConfirming(false);
          run.reset();
        }}
      />

      <Modal open={done !== null} title="New year started" onClose={() => navigate('/')}>
        {done && (
          <Stack gap={4}>
            <Text variant="small" tone="secondary">
              {done.year.name} is now the current year: {done.promoted} students moved up, {done.repeated} repeat and {done.left} left the school.
              {done.alreadyPlaced > 0 && ` ${done.alreadyPlaced} already had a place and were left as they were.`}
              {done.classesCreated > 0 && ` ${done.classesCreated} classes were created${done.subjectsCopied > 0 ? ` with ${done.subjectsCopied} subjects` : ''}.`}
              {done.subjectsSkipped > 0 && ` ${done.subjectsSkipped} subjects were left out because their teacher is no longer active: add them in the class.`}
              {done.pointsCarried > 0 && ` Unspent points carried over for ${done.pointsCarried} students.`}
            </Text>
            <div>
              <Button onClick={() => navigate('/classes')}>Open classes</Button>
            </div>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
