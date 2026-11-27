import { useState } from 'react';

interface FilterOption {
  value: string;
  label: string;
}

/**
 * State for a `CheckboxFilter` column filter. Nothing is ticked by default, and nothing ticked means "show all".
 * - `bind(label)` returns the props for `<CheckboxFilter {...filter.bind('Status')} />`.
 * - `param` is what to send to the API: the applied ticks, or undefined while nothing is filtered.
 * - `afterChange` runs after Apply / Clear, typically `table.resetPage`.
 */
export function useCheckboxFilter(options: FilterOption[], afterChange?: () => void) {
  const [picked, setPicked] = useState<string[]>([]);
  const isFiltered = picked.length > 0;

  const apply = (next: string[]) => {
    // Everything ticked is the same as nothing ticked: show all.
    const normalised = next.length === options.length ? [] : next;
    // Nothing really changed: keep the state as it is, so no request is sent and the page stays where it is.
    const unchanged = normalised.length === picked.length && normalised.every((v) => picked.includes(v));
    if (unchanged) return;
    setPicked(normalised);
    afterChange?.();
  };
  const clear = () => apply([]);

  return {
    selected: picked,
    isFiltered,
    /** Applied values to send to the API, or undefined when nothing is filtered. */
    param: isFiltered ? picked : undefined,
    /** Row test for client-side lists: true when nothing is filtered or the value is ticked. */
    matches: (value: string) => !isFiltered || picked.includes(value),
    /** Props for the column's `CheckboxFilter`. */
    bind: (label: string) => ({ label, options, selected: picked, onApply: apply, onClear: clear }),
  };
}
