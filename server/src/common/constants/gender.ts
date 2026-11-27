/** Optional on every person. Not set (null) is allowed and is the default for older accounts. */
export const GENDERS = ['male', 'female', 'other'] as const;
export type Gender = (typeof GENDERS)[number];

/** What a list filter may ask for: a gender, or "unspecified" for people without one. */
export const GENDER_FILTERS = [...GENDERS, 'unspecified'] as const;
export type GenderFilter = (typeof GENDER_FILTERS)[number];
