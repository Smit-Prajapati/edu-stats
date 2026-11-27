import TextField from '@mui/material/TextField';
import { useMemo, useRef, useState, type ClipboardEvent, type FocusEvent, type KeyboardEvent } from 'react';
import { Badge, DataTable, EmptyState, Text, type DataColumn, type DataTableSort } from '@/components/common';
import { styled } from '@/styles/styled';
import type { StudentMark } from '@/types/domain';
import { parsePastedColumn } from '@/utils/marksInput';

interface MarksGridProps {
  students: StudentMark[];
  maxMarks: number;
  values: Record<string, string>;
  invalid: Set<string>;
  editable: boolean;
  onChange: (studentUserId: string, text: string) => void;
  onChangeMany: (updates: Record<string, string>) => void;
}

type Row = StudentMark & { id: string; index: number };

const Cell = styled(TextField)(({ theme }) => ({
  width: '6rem',
  '& .MuiOutlinedInput-input': {
    padding: '8px 10px',
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
  },
  '& .MuiOutlinedInput-root.Mui-disabled': { backgroundColor: 'transparent' },
  '& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
  '& .MuiOutlinedInput-root.Mui-disabled input': { WebkitTextFillColor: theme.app.colors.textStrong },
}));

const dash = (
  <Text tone="faint" component="span">
    –
  </Text>
);

/**
 * Spreadsheet-style marks entry on the shared DataTable. Type marks, "A" (absent) or "NE" (not evaluated).
 * Enter / ↓ / ↑ move between rows, Tab moves on, and a column copied from Excel can be pasted into any cell.
 * Nothing is sent to the server from here: the page saves when the user presses Save.
 */
export function MarksGrid({ students, maxMarks, values, invalid, editable, onChange, onChangeMany }: MarksGridProps) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  // Rows are listed by roll number (1, 2, ... 10) unless another column is sorted. Moving with Enter / arrows
  // and pasting a column both follow the order on screen.
  const [sort, setSort] = useState<DataTableSort>({ id: 'roll', order: 'asc' });
  const rows: Row[] = useMemo(() => {
    const byName = (a: StudentMark, b: StudentMark) => a.name.localeCompare(b.name);
    const byRoll = (a: StudentMark, b: StudentMark) => {
      if (!a.rollNumber !== !b.rollNumber) return a.rollNumber ? -1 : 1; // students without a roll number go last
      return a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }) || byName(a, b);
    };
    const sorted = [...students].sort(sort.id === 'name' ? byName : byRoll);
    if (sort.order === 'desc') sorted.reverse();
    return sorted.map((s, index) => ({ ...s, id: s.studentUserId, index }));
  }, [students, sort]);
  const focusRow = (index: number) => inputs.current[index]?.focus();

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusRow(index + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusRow(index - 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>, index: number) => {
    const text = e.clipboardData.getData('text');
    if (!text.includes('\n') && !text.includes('\t')) return; // plain single value: let the input handle it
    e.preventDefault();
    const updates: Record<string, string> = {};
    parsePastedColumn(text).forEach((cell, offset) => {
      const student = rows[index + offset];
      if (student) updates[student.studentUserId] = cell;
    });
    onChangeMany(updates);
  };

  const columns: DataColumn<Row>[] = [
    { id: 'roll', header: 'Roll', width: '7rem', sortable: true, cell: (s) => s.rollNumber || dash },
    {
      id: 'name',
      header: 'Student',
      sortable: true,
      cell: (s) => (
        <Text weight="medium" tone="strong" component="span">
          {s.name}
        </Text>
      ),
    },
    {
      id: 'marks',
      header: `Marks / ${maxMarks}`,
      width: '9rem',
      align: 'right',
      cell: (s) => (
        <Cell
          value={values[s.studentUserId] ?? ''}
          disabled={!editable}
          error={invalid.has(s.studentUserId)}
          onChange={(e) => onChange(s.studentUserId, e.target.value)}
          inputRef={(el: HTMLInputElement | null) => {
            inputs.current[s.index] = el;
          }}
          slotProps={{
            htmlInput: {
              inputMode: 'decimal',
              autoComplete: 'off',
              'aria-label': `Marks for ${s.name}`,
              'aria-invalid': invalid.has(s.studentUserId),
              onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => onKeyDown(e, s.index),
              onPaste: (e: ClipboardEvent<HTMLInputElement>) => onPaste(e, s.index),
              onFocus: (e: FocusEvent<HTMLInputElement>) => e.target.select(),
            },
          }}
        />
      ),
    },
    { id: 'percentage', header: '%', width: '6rem', align: 'right', cell: (s) => (s.percentage === null ? dash : `${s.percentage}%`) },
    {
      id: 'rank',
      header: 'Rank',
      width: '6rem',
      align: 'right',
      cell: (s) => (s.rank === null ? dash : <Badge tone={s.rank <= 3 ? 'accent' : 'neutral'}>{s.rank}</Badge>),
    },
  ];

  return (
    <DataTable
      embedded
      label="Marks"
      columns={columns}
      rows={rows}
      sort={sort}
      onSortChange={setSort}
      highlightOnFocus
      empty={<EmptyState title="No students in this class yet" description="Add students to the class, then come back to enter marks." />}
    />
  );
}
