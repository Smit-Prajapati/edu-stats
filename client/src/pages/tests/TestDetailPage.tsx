import Box from '@mui/material/Box';
import { CheckCircle2, Pencil, Save, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useBlocker, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  Form,
  FormError,
  Input,
  Modal,
  PageHeader,
  Row,
  Skeleton,
  Stack,
  Text,
  UnsavedChangesModal,
} from '@/components/common';
import { EditTestModal } from '@/components/tests/EditTestModal';
import { MarksGrid } from '@/components/tests/MarksGrid';
import { TestStatsPanel } from '@/components/tests/TestStatsPanel';
import { TestStatusBadge } from '@/components/tests/TestStatusBadge';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import { styled } from '@/styles/styled';
import { useMarksEditor, useTestDetail } from './useTestDetail';

const Bar = styled(Box)(({ theme }) => ({
  padding: `${theme.app.spacing[4]} ${theme.app.spacing[5]}`,
  borderBottom: `1px solid ${theme.app.colors.border}`,
}));

const Banner = styled(Bar)(({ theme }) => ({
  backgroundColor: theme.app.colors.primarySoft,
}));

const Spacer = styled(Box)({ flex: 1 });

const ReasonField = styled(Box)({ flex: 1, minWidth: '14rem' });

const Note = styled(Box)(({ theme }) => ({
  padding: `${theme.app.spacing[3]} ${theme.app.spacing[5]}`,
}));

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

export default function TestDetailPage() {
  const { id = '' } = useParams();
  const { detail, isLoading, error, refetch, publish, save } =useTestDetail(id);

  const published = detail?.test.status === 'published';
  const [correcting, setCorrecting] = useState(false);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);

  const editable = Boolean(detail?.canManage) && (!published || correcting);
  const editor = useMarksEditor(detail);
  const unsaved = editable && editor.dirtyEntries.length > 0;

  // Nothing is saved while typing any more, so warn before a refresh or tab close would throw edits away.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  // Leaving for another page inside the app: ask whether to save, discard or stay.
  const blocker = useBlocker(unsaved);

  if (isLoading) {
    return (
      <Stack gap={5}>
        <Skeleton width="14rem" height="2rem" />
        <Skeleton height="6rem" />
        <Skeleton height="18rem" />
      </Stack>
    );
  }
  if (error || !detail) {
    return (
      <EmptyState
        title="Could not load this test"
        description="It may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => void refetch()}>Retry</Button>}
      />
    );
  }

  const { test } = detail;
  const saveFailed = save.isError && !published;
  const typeText = test.type === 'custom' ? test.typeLabel : test.type;
  const dirtyCount = editor.dirtyEntries.length;

  const saveStatus = saveFailed
    ? 'Could not save. Please try again.'
    : editor.invalid.size > 0
      ? 'Some marks are not valid'
      : dirtyCount > 0
        ? `${dirtyCount} unsaved ${dirtyCount === 1 ? 'change' : 'changes'}`
        : 'All changes saved';
  const allSaved = !saveFailed && dirtyCount === 0;

  const saveMarks = () =>
    save.mutate(
      { entries: editor.dirtyEntries },
      { onSuccess: () => notificationService.show('success', 'Marks saved.') },
    );

  const saveCorrection = () =>
    save.mutate(
      { entries: editor.dirtyEntries, reason },
      {
        onSuccess: () => {
          setCorrecting(false);
          setReason('');
          notificationService.show('success', 'Correction saved and recorded in the activity log.');
        },
      },
    );

  const cancelCorrection = () => {
    editor.reset();
    save.reset();
    setCorrecting(false);
    setReason('');
  };

  const closeConfirm = () => {
    setConfirming(false);
    publish.reset();
  };

  return (
    <Stack gap={5}>
      <PageHeader
        title={test.name}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Tests', to: '/tests' }, { label: test.name }]}
        action={
          <Row gap={2}>
            <TestStatusBadge test={test} />
            {detail.canManage && !published && (
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil size={14} aria-hidden /> Edit test
              </Button>
            )}
          </Row>
        }
      />
      {detail.canManage && !published && <EditTestModal open={editing} testId={test.id} onClose={() => setEditing(false)} />}
      <Text variant="small" tone="muted">
        {`${test.className} · ${test.subjectName} · ${formatDate(test.date)} · ${typeText} · out of ${test.maxMarks}`}
      </Text>

      <TestStatsPanel detail={detail} />

      <Card padded={false}>
        {detail.canManage && (
          <Bar>
            <Row wrap>
              {!published && (
                <>
                  <Row gap={1}>
                    <Box role="status">
                      <Text variant="small" tone={saveFailed ? 'danger' : 'muted'} component="span">
                        {saveStatus}
                      </Text>
                    </Box>
                    {allSaved && <CheckCircle2 size={14} aria-hidden />}
                  </Row>
                  <Spacer />
                  <Button
                    size="sm"
                    variant="secondary"
                    startIcon={<Save size={16} />}
                    loading={save.isPending}
                    disabled={dirtyCount === 0 || editor.invalid.size > 0}
                    onClick={saveMarks}
                  >
                    Save
                  </Button>
                  <Button size="sm" startIcon={<Send size={16} />} disabled={dirtyCount > 0 || save.isPending} onClick={() => setConfirming(true)}>
                    Publish results
                  </Button>
                </>
              )}
              {published && !correcting && (
                <>
                  <Text variant="small" tone="muted">
                    Published {test.publishedAt ? formatDate(test.publishedAt) : ''}
                  </Text>
                  <Spacer />
                  <Button size="sm" variant="secondary" onClick={() => setCorrecting(true)}>
                    Correct marks
                  </Button>
                </>
              )}
            </Row>
          </Bar>
        )}

        {published && correcting && (
          <Banner>
            <Row wrap align="end">
              <ReasonField>
                <Input label="Reason for the correction" value={reason} onChange={(e) => setReason(e.target.value)} />
              </ReasonField>
              <Button
                size="sm"
                loading={save.isPending}
                disabled={reason.trim().length < 3 || editor.dirtyEntries.length === 0 || editor.invalid.size > 0}
                onClick={saveCorrection}
              >
                Save correction ({editor.dirtyEntries.length})
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelCorrection}>
                Cancel
              </Button>
            </Row>
          </Banner>
        )}
        {published && correcting && save.error && (
          <Note>
            <Box role="alert">
              <Text variant="caption" tone="danger">
                {normalizeError(save.error).message}
              </Text>
            </Box>
          </Note>
        )}

        <MarksGrid
          students={detail.students}
          maxMarks={test.maxMarks}
          values={editor.values}
          invalid={editor.invalid}
          editable={editable}
          onChange={editor.setCell}
          onChangeMany={editor.setMany}
        />
        {editable && (
          <Note>
            <Text variant="caption" tone="muted">
              Type marks, <Text variant="caption" tone="muted" weight="bold" component="span">A</Text> for absent or{' '}
              <Text variant="caption" tone="muted" weight="bold" component="span">NE</Text> for not evaluated. Press Enter to go to
              the next student, or paste a column from Excel. Press Save to store your changes; ranks and statistics above update after saving.
            </Text>
          </Note>
        )}
      </Card>

      <Modal open={confirming} title="Publish results?" onClose={closeConfirm}>
        <Form
          onSubmit={(e) => {
            e.preventDefault();
            publish.mutate(undefined, { onSuccess: () => setConfirming(false) });
          }}
        >
          <Text>
            Results will be final and visible according to school settings. Changing marks afterwards needs a reason and is
            recorded in the activity log.
          </Text>
          {publish.error && <FormError>{normalizeError(publish.error).message}</FormError>}
          <Button type="submit" fullWidth loading={publish.isPending}>
            Publish
          </Button>
          <Button type="button" fullWidth variant="secondary" onClick={closeConfirm}>
            Not yet
          </Button>
        </Form>
      </Modal>

      <UnsavedChangesModal
        open={blocker.state === 'blocked'}
        count={editor.dirtyEntries.length}
        // a published test's corrections need a reason, so they are saved from the correction form, not here
        canSave={!published && editor.invalid.size === 0}
        saving={save.isPending}
        error={save.error ? normalizeError(save.error).message : undefined}
        onSave={() => save.mutate({ entries: editor.dirtyEntries }, { onSuccess: () => blocker.state === 'blocked' && blocker.proceed() })}
        onDiscard={() => blocker.state === 'blocked' && blocker.proceed()}
        onStay={() => blocker.state === 'blocked' && blocker.reset()}
      />
    </Stack>
  );
}
