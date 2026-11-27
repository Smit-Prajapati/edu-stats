import { useState } from 'react';
import type { DataTableSort } from '@/components/common';

/**
 * Query state for a DataTable: page, rows per page, global search and sort.
 * Anything that changes the result set sends the table back to page 1.
 */
export function useTableState(initial: { pageSize?: number; sort?: DataTableSort | null } = {}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initial.pageSize ?? 10);
  const [search, setSearchState] = useState('');
  const [sort, setSortState] = useState<DataTableSort | null>(initial.sort ?? null);

  return {
    page,
    pageSize,
    search,
    sort,
    setPage,
    setPageSize: (size: number) => {
      setPageSizeState(size);
      setPage(1);
    },
    setSearch: (value: string) => {
      setSearchState(value);
      setPage(1);
    },
    setSort: (next: DataTableSort) => {
      setSortState(next);
      setPage(1);
    },
    /** For filters that live outside the table (status, class...). */
    resetPage: () => setPage(1),
  };
}

export type TableState = ReturnType<typeof useTableState>;
