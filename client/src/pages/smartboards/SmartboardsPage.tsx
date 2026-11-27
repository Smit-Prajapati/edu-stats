import { KeyRound, Pencil, Plus, Power, RotateCcw, Tv } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  CheckboxFilter,
  ConfirmModal,
  CredentialsModal,
  DataTable,
  EmptyState,
  IconButton,
  IconCell,
  PageHeader,
  RowActions,
  RowMenu,
  Stack,
  StatusBadge,
  Text,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { PersonCredentialsModal } from '@/components/people/PersonCredentialsModal';
import { SmartboardModal } from '@/components/smartboards/SmartboardModal';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { IssuedCredentials, SmartboardItem } from '@/types/domain';
import { SHOW_LABELS } from '@/utils/board';
import { useResetSmartboardPassword, useSmartboardActive, useSmartboardsPageData } from './useSmartboardsPageData';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const BOARD_LOGIN_HINT = "Sign in with these on the smartboard's browser, on the normal sign-in page.";

const formatDateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const classesText = (b: SmartboardItem) => (b.allClasses ? 'Whole school' : b.classes.map((c) => c.name).join(', '));

/** Classroom smartboards: each one signs in with its own login and shows only the classes chosen here. */
export default function SmartboardsPage() {
  const table = useTableState({ sort: { id: 'name', order: 'asc' } });
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const [editing, setEditing] = useState<SmartboardItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<{ id: string; name: string } | null>(null);
  const [deactivating, setDeactivating] = useState<SmartboardItem | null>(null);
  const [resetting, setResetting] = useState<SmartboardItem | null>(null);
  const [newLogin, setNewLogin] = useState<{ name: string; credentials: IssuedCredentials } | null>(null);

  const { boards, total, isLoading, error, refetch } = useSmartboardsPageData(table, statusFilter.param);
  const setActive = useSmartboardActive();
  const resetPassword = useResetSmartboardPassword();

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={() => setAdding(true)}>
      Add smartboard
    </Button>
  );

  const columns: DataColumn<SmartboardItem>[] = [
    { id: 'name', header: 'Board', sortable: true, cell: (b) => <IconCell icon={<Tv size={18} />} title={b.name} /> },
    { id: 'username', header: 'Username', sortable: true, hideBelow: 'sm', cell: (b) => b.username },
    {
      id: 'classes',
      header: 'Shows',
      hideBelow: 'md',
      cell: (b) => (
        <Stack gap={0}>
          <Text variant="small" truncate>
            {classesText(b)}
          </Text>
          <Text variant="caption" tone="muted">
            {SHOW_LABELS[b.show]} · {b.slideSeconds}s per slide
          </Text>
        </Stack>
      ),
    },
    {
      id: 'lastLoginAt',
      header: 'Last sign-in',
      sortable: true,
      hideBelow: 'lg',
      cell: (b) => (b.lastLoginAt ? formatDateTime(b.lastLoginAt) : 'Never'),
    },
    {
      id: 'status',
      header: 'Status',
      width: '9rem',
      filter: <CheckboxFilter {...statusFilter.bind('Status')} />,
      cell: (b) => <StatusBadge status={b.status} />,
    },
    {
      id: 'actions',
      header: '',
      width: '7rem',
      align: 'right',
      cell: (b) => {
        const inactive = b.status !== 'active';
        return (
          <RowActions>
            {!inactive && (
              <IconButton aria-label={`View login details for ${b.name}`} title="View login details" onClick={() => setViewing({ id: b.id, name: b.name })}>
                <KeyRound size={16} />
              </IconButton>
            )}
            <RowMenu
              label={`Actions for ${b.name}`}
              items={[
                ...(inactive ? [] : [{ label: 'Edit', icon: <Pencil size={16} />, onSelect: () => setEditing(b) }]),
                ...(inactive ? [] : [{ label: 'Reset password…', icon: <KeyRound size={16} />, onSelect: () => setResetting(b) }]),
                inactive
                  ? {
                      label: 'Reactivate',
                      icon: <RotateCcw size={16} />,
                      onSelect: () =>
                        setActive.mutate(
                          { id: b.id, active: true },
                          {
                            onSuccess: () => notificationService.show('success', `${b.name} is active again.`),
                            onError: (e) => notificationService.error(normalizeError(e)),
                          },
                        ),
                    }
                  : { label: 'Deactivate…', icon: <Power size={16} />, onSelect: () => setDeactivating(b) },
              ]}
            />
          </RowActions>
        );
      },
    },
  ];

  const filtered = table.search.trim() !== '' || statusFilter.isFiltered;

  return (
    <Stack gap={5}>
      <PageHeader title="Smartboards" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Smartboards' }]} action={addButton} />

      <DataTable
        label="Smartboards"
        columns={columns}
        rows={boards}
        loading={isLoading}
        error={Boolean(error)}
        onRetry={() => void refetch()}
        total={total}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.setSort}
        search={{ label: 'Search smartboards', placeholder: 'Search by name or username', value: table.search, onChange: table.setSearch }}
        empty={
          <EmptyState
            title={filtered ? 'No smartboards match' : 'No smartboards yet'}
            description={
              filtered
                ? 'Try a different search or filter.'
                : 'Add one for a classroom: it gets its own login, shows the classes you choose, and can be switched off at any time.'
            }
            action={filtered ? undefined : addButton}
          />
        }
      />

      <SmartboardModal open={adding} onClose={() => setAdding(false)} />
      <SmartboardModal open={editing !== null} board={editing} onClose={() => setEditing(null)} />
      <PersonCredentialsModal kind="smartboards" description={BOARD_LOGIN_HINT} person={viewing} onClose={() => setViewing(null)} />

      <ConfirmModal
        open={deactivating !== null}
        title="Deactivate this smartboard?"
        message={`${deactivating?.name ?? 'The board'} is signed out straight away and cannot sign in again until you reactivate it.`}
        confirmLabel="Deactivate"
        danger
        loading={setActive.isPending}
        error={setActive.error ? normalizeError(setActive.error).message : undefined}
        onConfirm={() =>
          deactivating &&
          setActive.mutate(
            { id: deactivating.id, active: false },
            {
              onSuccess: () => {
                notificationService.show('success', `${deactivating.name} is switched off.`);
                setDeactivating(null);
              },
            },
          )
        }
        onClose={() => {
          setActive.reset();
          setDeactivating(null);
        }}
      />

      <ConfirmModal
        open={resetting !== null}
        title="Reset the password?"
        message={`${resetting?.name ?? 'The board'} is signed out and needs the new password to sign in again. The old one stops working.`}
        confirmLabel="Reset password"
        loading={resetPassword.isPending}
        error={resetPassword.error ? normalizeError(resetPassword.error).message : undefined}
        onConfirm={() =>
          resetting &&
          resetPassword.mutate(resetting.id, {
            onSuccess: (credentials) => {
              setNewLogin({ name: resetting.name, credentials });
              setResetting(null);
            },
          })
        }
        onClose={() => {
          resetPassword.reset();
          setResetting(null);
        }}
      />
      <CredentialsModal
        open={newLogin !== null}
        credentials={newLogin?.credentials ?? null}
        name={newLogin?.name ?? ''}
        description={`New login. ${BOARD_LOGIN_HINT}`}
        onClose={() => setNewLogin(null)}
      />
    </Stack>
  );
}
