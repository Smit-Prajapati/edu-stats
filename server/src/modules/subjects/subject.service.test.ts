import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { ClassSubjectModel } from '../classes/class.model';
import { TestModel } from '../tests/test.model';
import { SubjectModel } from './subject.model';
import { deleteSubject, updateSubject } from './subject.service';

afterEach(() => vi.restoreAllMocks());

const SUBJECT_ID = '64b000000000000000000001';
const fakeSubject = () => ({ _id: SUBJECT_ID, id: SUBJECT_ID, name: 'Maths', code: 'MATH', save: vi.fn() });

describe('subjects: edit and delete', () => {
  it('looks subjects up inside the caller school only', async () => {
    const findOne = vi.spyOn(SubjectModel, 'findOne').mockResolvedValue(null as never);
    await expect(updateSubject('school-A', SUBJECT_ID, { name: 'Math' })).rejects.toMatchObject({ code: ErrorCode.NotFound });
    expect(findOne).toHaveBeenCalledWith(expect.objectContaining({ schoolId: 'school-A' }));
  });

  it('renames and clears the code when none is given', async () => {
    const subject = fakeSubject();
    vi.spyOn(SubjectModel, 'findOne').mockResolvedValue(subject as never);
    const out = await updateSubject('school-A', SUBJECT_ID, { name: 'Mathematics' });
    expect(out).toMatchObject({ name: 'Mathematics', code: '' });
    expect(subject.save).toHaveBeenCalled();
  });

  it('refuses to delete a subject that classes or tests still use', async () => {
    vi.spyOn(SubjectModel, 'findOne').mockResolvedValue(fakeSubject() as never);
    vi.spyOn(ClassSubjectModel, 'countDocuments').mockResolvedValue(2 as never);
    vi.spyOn(TestModel, 'countDocuments').mockResolvedValue(1 as never);
    const remove = vi.spyOn(SubjectModel, 'deleteOne');

    await expect(deleteSubject('school-A', 'actor', SUBJECT_ID)).rejects.toMatchObject({
      code: ErrorCode.Conflict,
      message: expect.stringContaining('2 classes and 1 test'),
    });
    expect(remove).not.toHaveBeenCalled();
  });
});
