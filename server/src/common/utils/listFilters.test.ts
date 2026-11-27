import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { csvQuery, PERSON_STATUSES, personStatusClause, genderClause } from './listFilters';

describe('personStatusClause', () => {
  it('does not restrict when nothing or everything is selected', () => {
    expect(personStatusClause(undefined)).toBeUndefined();
    expect(personStatusClause([])).toBeUndefined();
    expect(personStatusClause(['active', 'inactive'])).toBeUndefined();
  });

  it('maps a single choice; inactive means "not active"', () => {
    expect(personStatusClause(['active'])).toBe('active');
    expect(personStatusClause(['inactive'])).toEqual({ $ne: 'active' });
  });
});

describe('csvQuery', () => {
  const schema = csvQuery(z.enum(PERSON_STATUSES));

  it('splits and validates comma-separated lists', () => {
    expect(schema.parse('active,inactive')).toEqual(['active', 'inactive']);
    expect(schema.parse(' active ')).toEqual(['active']);
  });

  it('treats a missing or empty value as no filter and rejects unknown items', () => {
    expect(schema.parse(undefined)).toBeUndefined();
    expect(schema.parse('')).toBeUndefined();
    expect(() => schema.parse('active,deleted')).toThrow();
  });
});

describe('genderClause', () => {
  it('means no restriction when nothing, or everything, is chosen', () => {
    expect(genderClause(undefined)).toBeUndefined();
    expect(genderClause([])).toBeUndefined();
    expect(genderClause(['male', 'female', 'other', 'unspecified'])).toBeUndefined();
  });

  it('matches the chosen genders', () => {
    expect(genderClause(['female'])).toEqual({ $in: ['female'] });
    expect(genderClause(['male', 'other'])).toEqual({ $in: ['male', 'other'] });
  });

  it('matches people with no gender set (null or missing) for "unspecified"', () => {
    expect(genderClause(['unspecified'])).toEqual({ $in: [null] });
    expect(genderClause(['female', 'unspecified'])).toEqual({ $in: ['female', null] });
  });
});
