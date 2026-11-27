import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret } from '../../common/utils/secretBox';
import { pickUsername } from './credential.service';

const none = new Set<string>();

describe('pickUsername', () => {
  it('names a smartboard after its board name with the board letter: b.class6a.0001', () => {
    expect(pickUsername('b', 'Class 6A', '', '0001', new Set())).toBe('b.class6a.0001');
    expect(pickUsername('b', 'Class 6A', '', '0001', new Set(['b.class6a.0001']))).toBe('b.class6a2.0001');
  });

  it('uses role letter + first name + first letter of surname + school unit number', () => {
    expect(pickUsername('t', 'Rahul', 'Verma', '0001', none)).toBe('t.rahulv.0001');
    expect(pickUsername('s', 'Rahul', 'Verma', '0001', none)).toBe('s.rahulv.0001');
  });

  it('keeps teachers and students apart even for the same name', () => {
    const taken = new Set(['t.rahulv.0001']);
    expect(pickUsername('s', 'Rahul', 'Verma', '0001', taken)).toBe('s.rahulv.0001');
  });

  it('uses two, then three surname letters when the name is taken', () => {
    const one = new Set(['t.rahulv.0001']);
    expect(pickUsername('t', 'Rahul', 'Verma', '0001', one)).toBe('t.rahulve.0001');
    const two = new Set(['t.rahulv.0001', 't.rahulve.0001']);
    expect(pickUsername('t', 'Rahul', 'Verma', '0001', two)).toBe('t.rahulver.0001');
  });

  it('adds a number only when the whole surname is used and still identical', () => {
    const taken = new Set(['t.rahulv.0001', 't.rahulve.0001', 't.rahulver.0001', 't.rahulverm.0001', 't.rahulverma.0001']);
    expect(pickUsername('t', 'Rahul', 'Verma', '0001', taken)).toBe('t.rahulverma2.0001');
    taken.add('t.rahulverma2.0001');
    expect(pickUsername('t', 'Rahul', 'Verma', '0001', taken)).toBe('t.rahulverma3.0001');
  });

  it('strips accents and spaces, and never returns an empty name part', () => {
    expect(pickUsername('t', 'Zoë Ann', 'Édouard', '0007', none)).toBe('t.zoeanne.0007');
    expect(pickUsername('s', 'શિલ્પા', 'પ્રજાપતિ', '0002', none)).toBe('s.user.0002');
  });
});

describe('secretBox', () => {
  it('round-trips a secret and uses a fresh IV every time', () => {
    const a = encryptSecret('Abc12345xy');
    expect(a).not.toContain('Abc12345xy');
    expect(decryptSecret(a)).toBe('Abc12345xy');
    expect(encryptSecret('Abc12345xy')).not.toBe(a);
  });

  it('returns null for tampered or malformed values', () => {
    const [iv, tag, data] = encryptSecret('secret').split('.');
    expect(decryptSecret(`${iv}.${tag}.${data!.slice(0, -2)}AA`)).toBeNull();
    expect(decryptSecret('garbage')).toBeNull();
  });
});
