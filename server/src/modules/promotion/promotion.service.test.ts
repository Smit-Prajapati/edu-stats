import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { AcademicYearModel } from '../academic-years';
import { ClassModel } from '../classes';
import { EnrollmentModel } from '../enrollments';
import { UserModel } from '../users';
import { runPromotion } from './promotion.service';
import type { PromotionInput } from './promotion.validator';

vi.mock('../academic-years', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../academic-years')>()),
  resolveYear: vi.fn(async () => ({ _id: '64b0000000000000000000a0', name: '2025-26', startsOn: new Date('2025-06-01') })),
}));

const SCHOOL = '64b0000000000000000000d4';
const ACTOR = '64b0000000000000000000e0';
const C8 = '64b0000000000000000000c8';
const C9 = '64b0000000000000000000c9';
const T1 = '64b0000000000000000000f1';
const S1 = '64b0000000000000000000b1';

const year = { name: '2026-27', startsOn: new Date('2026-06-01'), endsOn: new Date('2027-03-31') };
const input = (over: Partial<PromotionInput> = {}): PromotionInput => ({
  nextYear: year,
  classes: [{ fromClassId: C8, toName: 'Grade 9' }],
  exceptions: [],
  copySubjects: true,
  carryOverPoints: true,
  ...over,
});

afterEach(() => vi.restoreAllMocks());

function wire({ teacherActive = true } = {}) {
  vi.spyOn(ClassModel, 'find').mockResolvedValue([
    { id: C8, _id: C8, name: 'Grade 8', classTeacherId: T1 },
    { id: C9, _id: C9, name: 'Grade 9', classTeacherId: T1 },
  ] as never);
  vi.spyOn(EnrollmentModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ studentUserId: S1, classId: C8 }, { studentUserId: S1, classId: C9 }]) } as never);
  vi.spyOn(UserModel, 'find').mockReturnValue({ select: () => Promise.resolve(teacherActive ? [{ _id: T1 }] : []) } as never);
  const write = vi.spyOn(AcademicYearModel, 'create').mockRejectedValue(new Error('must not be written'));
  vi.spyOn(AcademicYearModel, 'findOne').mockResolvedValue(null as never);
  return write;
}

describe('runPromotion: nothing is written when the plan is not valid', () => {
  it('refuses when a class that has students is not in the list', async () => {
    const write = wire();
    await expect(runPromotion(SCHOOL, ACTOR, input())).rejects.toMatchObject({ code: ErrorCode.Validation, message: expect.stringContaining('Grade 9') });
    expect(write).not.toHaveBeenCalled();
  });

  it('refuses a class that is not part of the current year', async () => {
    const write = wire();
    const stranger = '64b0000000000000000000aa';
    await expect(runPromotion(SCHOOL, ACTOR, input({ classes: [{ fromClassId: stranger, toName: 'X' }] }))).rejects.toMatchObject({ code: ErrorCode.Validation });
    expect(write).not.toHaveBeenCalled();
  });

  it('refuses a new class whose class teacher is not active', async () => {
    const write = wire({ teacherActive: false });
    const both = input({ classes: [{ fromClassId: C8, toName: 'Grade 9' }, { fromClassId: C9, toName: null }] });
    await expect(runPromotion(SCHOOL, ACTOR, both)).rejects.toMatchObject({ code: ErrorCode.Validation, message: expect.stringContaining('class teacher') });
    expect(write).not.toHaveBeenCalled();
  });
});
