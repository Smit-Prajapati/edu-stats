import { z } from 'zod';
import type { HydratedDocument } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { isDuplicateKeyError, parseObjectId } from '../../common/utils/mongo';
import { recordAudit } from '../audit/audit.service';
import { ClassSubjectModel } from '../classes/class.model';
import { TestModel } from '../tests/test.model';
import { SubjectModel, type SubjectDoc } from './subject.model';

export const subjectSchema = z.object({
  name: z.string().trim().min(1).max(60),
  code: z.string().trim().max(10).optional(),
});
export type SubjectInput = z.infer<typeof subjectSchema>;

const toDto = (s: HydratedDocument<SubjectDoc>) => ({ id: s.id as string, name: s.name, code: s.code });

export async function listSubjects(schoolId: string) {
  const subjects = await SubjectModel.find({ schoolId }).sort({ name: 1 });
  return subjects.map(toDto);
}

export async function createSubject(schoolId: string, input: SubjectInput) {
  try {
    return toDto(await SubjectModel.create({ schoolId, name: input.name, code: input.code ?? '' }));
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('A subject with this name already exists.');
    throw err;
  }
}

export function countSubjects(schoolId: string) {
  return SubjectModel.countDocuments({ schoolId });
}

async function loadSubject(schoolId: string, id: string) {
  const subject = await SubjectModel.findOne({ _id: parseObjectId(id, 'Subject'), schoolId });
  if (!subject) throw AppError.notFound('Subject not found.');
  return subject;
}

/** Rename a subject and/or change its code. Classes and tests refer to it by id, so they follow the new name. */
export async function updateSubject(schoolId: string, id: string, input: SubjectInput) {
  const subject = await loadSubject(schoolId, id);
  subject.name = input.name;
  subject.code = input.code ?? '';
  try {
    await subject.save();
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('A subject with this name already exists.');
    throw err;
  }
  return toDto(subject);
}

/** A subject can only be deleted while nothing uses it: no class teaches it and no test was made for it. */
export async function deleteSubject(schoolId: string, actorId: string, id: string) {
  const subject = await loadSubject(schoolId, id);
  const [inClasses, inTests] = await Promise.all([
    ClassSubjectModel.countDocuments({ schoolId, subjectId: subject._id }),
    TestModel.countDocuments({ schoolId, subjectId: subject._id }),
  ]);
  if (inClasses > 0 || inTests > 0) {
    const where = [inClasses > 0 && `${inClasses} ${inClasses === 1 ? 'class' : 'classes'}`, inTests > 0 && `${inTests} ${inTests === 1 ? 'test' : 'tests'}`]
      .filter(Boolean)
      .join(' and ');
    throw AppError.conflict(`${subject.name} is used by ${where}. Remove it from them first.`);
  }
  await SubjectModel.deleteOne({ _id: subject._id, schoolId });
  await recordAudit({
    schoolId,
    actorId,
    action: 'subject.deleted',
    targetType: 'subject',
    targetId: subject._id,
    summary: `Deleted subject ${subject.name}`,
  });
}
