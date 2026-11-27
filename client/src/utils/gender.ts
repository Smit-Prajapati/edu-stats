import type { SelectOption } from '@/components/common';

export type Gender = 'male' | 'female' | 'other';

/** The choices in forms. Leaving it empty means "not set". */
export const GENDER_OPTIONS: SelectOption[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

/** The choices in the list filter: the genders plus people with none set. */
export const GENDER_FILTER_OPTIONS = [...GENDER_OPTIONS, { value: 'unspecified', label: 'Not set' }];

const LABELS: Record<string, string> = { male: 'Male', female: 'Female', other: 'Other' };

/** "Male", "Female", "Other", or an en dash when not set. */
export const genderLabel = (gender?: string | null) => (gender ? (LABELS[gender] ?? '–') : '–');

/** A form value ('' = not set) as the API expects it (null clears it). */
export const genderForApi = (value?: string): Gender | null => (value ? (value as Gender) : null);
