import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import { ArrowDown, ChevronsUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';
import { Button } from '../Button/Button';
import { EmptyState } from '../EmptyState/EmptyState';
import { Row, Stack } from '../Layout/Layout';
import { SearchInput } from '../SearchInput/SearchInput';
import { Skeleton } from '../Skeleton/Skeleton';

export interface DataColumn<T> {
  /** Stable id. Also the sort key sent to the server when `sortable`. */
  id: string;
  header: string;
  /** Renders the cell. */
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  /** CSS width such as "8rem". Without it the column shares the remaining space. */
  width?: string;
  align?: 'left' | 'right';
  /** Hides the column below this screen size (keeps phones readable). */
  hideBelow?: 'sm' | 'md' | 'lg';
  /** A column filter shown next to the header text (e.g. a `CheckboxFilter`). Its icon is always visible. */
  filter?: ReactNode;
}

export interface DataTableSort {
  id: string;
  order: 'asc' | 'desc';
}

/** Rows need a string `id`. */
export interface DataTableProps<T extends { id: string }> {
  columns: DataColumn<T>[];
  rows: T[];
  /** Shows skeleton rows instead of the rows: on first load and on every page, sort, filter or search change. */
  loading?: boolean;
  /** Show a retry state instead of the table. */
  error?: boolean;
  onRetry?: () => void;

  /**
   * Server-side pagination: the table never slices `rows` itself. Leave all of these out to show every row
   * with no footer (short, complete lists such as a class's marks sheet).
   */
  total?: number;
  page?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;

  /** Server-side sorting. Omit to make the table unsortable. */
  sort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort) => void;

  /** Global search box above the table. */
  search?: { value: string; onChange: (value: string) => void; placeholder?: string; label: string };
  /** Anything extra above the table: filter chips, selects... (the "filter" slot). */
  filters?: ReactNode;
  /** Right side of the toolbar, e.g. an "Add" button. */
  actions?: ReactNode;
  /** Makes whole rows clickable (also keep a real link in a cell for keyboard users). */
  onRowClick?: (row: T) => void;
  /** Shown when there are no rows. */
  empty: ReactNode;
  /** Accessible name of the table. */
  label: string;
  /** Highlights the whole row while something inside it has keyboard focus (editable sheets). */
  highlightOnFocus?: boolean;
  /** Gives the rows it returns true for a soft tint (e.g. "your own" rows among everyone's). */
  rowHighlight?: (row: T) => boolean;
  /** Drawn inside another card: no shadow, rounded corners or outer spacing of its own. */
  embedded?: boolean;
}

const SKELETON_ROWS = 5;

const Surface = styled(Paper, { shouldForwardProp: transient })<{ $embedded: boolean }>(({ theme, $embedded }) => ({
  overflow: 'hidden',
  borderRadius: $embedded ? 0 : theme.app.radius.lg,
  boxShadow: $embedded ? 'none' : theme.app.shadows.card,
}));

const SearchSlot = styled(Box)({ flex: '1 1 16rem', minWidth: 0 });

const HeadCell = styled(TableCell, { shouldForwardProp: transient })<{ $width?: string; $hideBelow?: 'sm' | 'md' | 'lg' }>(
  ({ theme, $width, $hideBelow }) => ({
    width: $width,
    backgroundColor: theme.app.colors.surfaceAlt,
    color: theme.app.colors.textMuted,
    fontSize: theme.app.typography.fontSize.xs,
    fontWeight: theme.app.typography.fontWeight.semibold,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    ...($hideBelow && { [theme.breakpoints.down($hideBelow)]: { display: 'none' } }),
  }),
);

const BodyCell = styled(TableCell, { shouldForwardProp: transient })<{ $hideBelow?: 'sm' | 'md' | 'lg' }>(({ theme, $hideBelow }) => ({
  color: theme.app.colors.textPrimary,
  ...($hideBelow && { [theme.breakpoints.down($hideBelow)]: { display: 'none' } }),
}));

const BodyRow = styled(TableRow, { shouldForwardProp: transient })<{ $clickable: boolean; $focusHighlight: boolean; $tinted: boolean }>(
  ({ theme, $clickable, $focusHighlight, $tinted }) => ({
    cursor: $clickable ? 'pointer' : 'default',
    ...($tinted && { backgroundColor: theme.app.colors.primarySoft }),
    transition: theme.transitions.create('background-color', { duration: 120 }),
    '&:last-child td': { borderBottom: 0 },
    ...($focusHighlight && { '&:focus-within': { backgroundColor: theme.app.colors.primarySoft } }),
  }),
);

/**
 * Sortable header: the column that is sorted shows its single direction arrow; every other sortable
 * column shows the neutral up/down pair, so it is clear it can be sorted. Always visible, not on hover.
 */
const SortLabel = styled(TableSortLabel)(({ theme }) => ({
  color: theme.app.colors.textMuted,
  '& .MuiTableSortLabel-icon': { opacity: 0.55, width: 16, height: 16 },
  '&.Mui-active .MuiTableSortLabel-icon': { opacity: 1, color: theme.app.colors.textStrong },
}));

const Footer = styled(Box)(({ theme }) => ({
  borderTop: `1px solid ${theme.app.colors.border}`,
}));

/** `component` is not part of a styled TablePagination's typings. */
const asDiv = { component: 'div' } as object;

/**
 * Pagination row. From `sm` up it is MUI's single line. On a phone that line is wider than the screen (and
 * scrolls sideways), so it becomes two columns instead:
 *   Rows per page | [10]
 *   1–10 of 36    |  « ‹ › »
 */
const Pager = styled(TablePagination)(({ theme }) => ({
  overflow: 'hidden',
  [theme.breakpoints.down('sm')]: {
    '& .MuiTablePagination-toolbar': {
      display: 'grid',
      gridTemplateColumns: 'auto 1fr',
      alignItems: 'center',
      columnGap: theme.app.spacing[3],
      rowGap: theme.app.spacing[1],
      padding: `${theme.app.spacing[2]} ${theme.app.spacing[4]}`,
      minHeight: 0,
    },
    '& .MuiTablePagination-spacer': { display: 'none' },
    '& .MuiTablePagination-selectLabel': { gridColumn: 1, gridRow: 1, margin: 0 },
    '& .MuiTablePagination-input': { gridColumn: 2, gridRow: 1, justifySelf: 'start', margin: 0 },
    '& .MuiTablePagination-displayedRows': { gridColumn: 1, gridRow: 2, margin: 0 },
    '& .MuiTablePagination-actions': { gridColumn: 2, gridRow: 2, justifySelf: 'end', margin: 0 },
  },
}));

/**
 * The app's one table (Material UI Table): server-side pagination with rows-per-page, server-side sorting,
 * a global search box and a free "filters" slot. Pages describe `columns` and pass the query state;
 * the table holds none of it. Use `useTableState` for that state.
 */
export function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading = false,
  error = false,
  onRetry,
  total = 0,
  page = 1,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  search,
  filters,
  actions,
  onRowClick,
  empty,
  label,
  embedded = false,
  highlightOnFocus = false,
  rowHighlight,
}: DataTableProps<T>) {
  const sortBy = (id: string) =>
    onSortChange?.({ id, order: sort?.id === id && sort.order === 'asc' ? 'desc' : 'asc' });

  return (
    <Stack gap={4}>
      {(search || filters || actions) && (
        <Row wrap>
          {search && (
            <SearchSlot>
              <SearchInput
                aria-label={search.label}
                placeholder={search.placeholder ?? 'Search'}
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
              />
            </SearchSlot>
          )}
          {filters}
          {actions}
        </Row>
      )}

      <Surface $embedded={embedded}>
        {error ? (
          <EmptyState
            title="Could not load the list"
            description="Please check your connection and try again."
            action={onRetry && <Button size="sm" onClick={onRetry}>Retry</Button>}
          />
        ) : (
          <>
            <TableContainer>
              <Table aria-label={label} aria-busy={loading}>
                <TableHead>
                  <TableRow>
                    {columns.map((c) => (
                      <HeadCell
                        key={c.id}
                        align={c.align}
                        $width={c.width}
                        $hideBelow={c.hideBelow}
                        sortDirection={sort?.id === c.id ? sort.order : false}
                      >
                        <Row gap={1} justify={c.align === 'right' ? 'end' : 'start'}>
                          {c.sortable && onSortChange ? (
                            <SortLabel
                              active={sort?.id === c.id}
                              direction={sort?.id === c.id ? sort.order : 'asc'}
                              IconComponent={sort?.id === c.id ? ArrowDown : ChevronsUpDown}
                              onClick={() => sortBy(c.id)}
                            >
                              {c.header}
                            </SortLabel>
                          ) : (
                            c.header
                          )}
                          {c.filter}
                        </Row>
                      </HeadCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    Array.from({ length: SKELETON_ROWS }, (_, i) => (
                      <TableRow key={i}>
                        {columns.map((c) => (
                          <BodyCell key={c.id} $hideBelow={c.hideBelow}>
                            <Skeleton height="1.25rem" />
                          </BodyCell>
                        ))}
                      </TableRow>
                    ))
                  ) : rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={columns.length}>{empty}</TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => (
                      <BodyRow key={row.id} hover={Boolean(onRowClick)} $clickable={Boolean(onRowClick)} $focusHighlight={highlightOnFocus} $tinted={Boolean(rowHighlight?.(row))} onClick={onRowClick && (() => onRowClick(row))}>
                        {columns.map((c) => (
                          <BodyCell key={c.id} align={c.align} $hideBelow={c.hideBelow}>
                            {c.cell(row)}
                          </BodyCell>
                        ))}
                      </BodyRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {!loading && onPageChange && onPageSizeChange && total > 0 && (
              <Footer>
              <Pager
                {...asDiv}
                count={total}
                page={page - 1}
                rowsPerPage={pageSize}
                rowsPerPageOptions={pageSizeOptions}
                onPageChange={(_, next) => onPageChange?.(next + 1)}
                onRowsPerPageChange={(e) => onPageSizeChange?.(Number(e.target.value))}
                labelRowsPerPage="Rows per page"
                labelDisplayedRows={({ from, to, count }) => `${from}–${to} of ${count}`}
                showFirstButton
                showLastButton
              />
              </Footer>
            )}
          </>
        )}
      </Surface>
    </Stack>
  );
}
