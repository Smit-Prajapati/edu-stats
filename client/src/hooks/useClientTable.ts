import { useMemo } from 'react';
import type { TableState } from './useTableState';

interface Options<T> {
  /** Keeps only the rows that pass (column filters). Runs before search and sort. */
  filter?: (row: T) => boolean;
  /** Text the global search looks in. Omit when the table has no search box. */
  searchText?: (row: T) => string;
  /** How to read each sortable column's value. */
  sortValue?: Record<string, (row: T) => string | number>;
}

/**
 * For lists the API returns in full (classes, subjects): applies the same search, sort and paging a
 * server-side table gets, in the browser. Pair with `useTableState` and `DataTable`.
 */
export function useClientTable<T>(all: T[], table: TableState, { filter, searchText, sortValue }: Options<T> = {}) {
  return useMemo(() => {
    const needle = table.search.trim().toLowerCase();
    let rows = filter ? all.filter(filter) : all;
    if (needle && searchText) rows = rows.filter((r) => searchText(r).toLowerCase().includes(needle));

    const read = table.sort ? sortValue?.[table.sort.id] : undefined;
    if (read && table.sort) {
      const dir = table.sort.order === 'desc' ? -1 : 1;
      rows = [...rows].sort((a, b) => {
        const x = read(a);
        const y = read(b);
        const cmp =
          typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
        return cmp * dir;
      });
    }

    const start = (table.page - 1) * table.pageSize;
    return { rows: rows.slice(start, start + table.pageSize), total: rows.length };
  }, [all, table.search, table.sort, table.page, table.pageSize, filter, searchText, sortValue]);
}
