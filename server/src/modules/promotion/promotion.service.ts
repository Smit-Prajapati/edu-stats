import { Types } from 'mongoose';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { isDuplicateKeyError, parseObjectId } from '../../common/utils/mongo';
import { AcademicYearModel, makeCurrent, resolveYear } from '../academic-years';
import { recordAudit } from '../audit';
import { ClassModel, ClassSubjectModel, listClasses } from '../classes';
import { EnrollmentModel } from '../enrollments';
import { PointTransactionModel } from '../points';
import { deactivateStudent } from '../students';
import { UserModel } from '../users';
import { suggestClassName, suggestNextYear } from './promotion.names';
import { planPromotion } from './promotion.plan';
import type { PromotionInput } from './promotion.validator';

const toYearDto = (y: { id: string; name: string; startsOn: Date; endsOn: Date }) => ({
  id: y.id,
  name: y.name,
  startsOn: y.startsOn,
  endsOn: y.endsOn,
});

/** The current year, what the next one would be called, and whether it already exists. */
export async function promotionOverview(schoolId: string) {
  const from = await resolveYear(schoolId);
  const suggested = suggestNextYear(from);
  const [existing, students] = await Promise.all([
    AcademicYearModel.findOne({ schoolId, name: suggested.name, _id: { $ne: from._id } }),
    EnrollmentModel.countDocuments({ schoolId, academicYearId: from._id, endedAt: null }),
  ]);
  return {
    fromYear: toYearDto({ id: from.id as string, name: from.name, startsOn: from.startsOn, endsOn: from.endsOn }),
    suggestedYear: suggested,
    /** The suggested year was already created earlier: promoting would reuse it. */
    nextYearExists: Boolean(existing),
    studentCount: students,
  };
}

/** The classes of the current year with a suggested name in the next one. */
export async function promotionClasses(schoolId: string) {
  const classes = await listClasses(schoolId);
  return classes.map((c) => ({ ...c, suggestedName: suggestClassName(c.name) }));
}

/** The students of one class this year, for choosing who repeats or leaves. */
export async function promotionClassStudents(schoolId: string, classId: string) {
  const year = await resolveYear(schoolId);
  const cls = await ClassModel.findOne({ _id: parseObjectId(classId, 'Class'), schoolId, academicYearId: year._id });
  if (!cls) throw AppError.notFound('Class not found.');
  const enrolments = await EnrollmentModel.find({ schoolId, academicYearId: year._id, classId: cls._id, endedAt: null }).select('studentUserId rollNumber');
  const users = await UserModel.find({ _id: { $in: enrolments.map((e) => e.studentUserId) }, schoolId }).select('name');
  const nameOf = new Map(users.map((u) => [u.id as string, u.name]));
  return enrolments
    .map((e) => ({ id: String(e.studentUserId), name: nameOf.get(String(e.studentUserId)) ?? '', rollNumber: e.rollNumber }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The next year: an existing one with this name is reused, otherwise it is created (not current yet). */
async function findOrCreateYear(schoolId: string, from: { _id: Types.ObjectId; startsOn: Date }, input: PromotionInput['nextYear']) {
  const existing = await AcademicYearModel.findOne({ schoolId, name: input.name });
  if (existing) {
    if (String(existing._id) === String(from._id)) throw AppError.validation('The new year needs a different name than the current one.');
    return existing;
  }
  if (input.startsOn <= from.startsOn) throw AppError.validation('The new year must start after the current one.');
  try {
    return await AcademicYearModel.create({ ...input, schoolId, isCurrent: false });
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('An academic year with this name already exists.');
    throw err;
  }
}

/**
 * Starts the next academic year. Everything is checked before anything is written, and every write is an upsert that
 * never overwrites, so a run that stopped half way can be repeated. The old year is untouched (classes, enrolments,
 * tests, points): it stays as history.
 */
export async function runPromotion(schoolId: string, actorId: string, input: PromotionInput) {
  const from = await resolveYear(schoolId);
  const classes = await ClassModel.find({ schoolId, academicYearId: from._id });
  const enrolments = await EnrollmentModel.find({ schoolId, academicYearId: from._id, endedAt: null }).select('studentUserId classId');

  // Every class that has students needs a decision; unknown classes are refused.
  const known = new Set(classes.map((c) => c.id as string));
  const mapped = new Set(input.classes.map((c) => c.fromClassId));
  if (input.classes.some((c) => !known.has(c.fromClassId))) throw AppError.validation('A class in the list is not part of the current year.');
  const withStudents = new Set(enrolments.map((e) => String(e.classId)));
  const missing = classes.filter((c) => withStudents.has(c.id as string) && !mapped.has(c.id as string));
  if (missing.length) throw AppError.validation(`Choose where ${missing.map((c) => c.name).join(', ')} moves to.`);

  const plan = planPromotion(
    classes.map((c) => ({ id: c.id as string, name: c.name, classTeacherId: String(c.classTeacherId) })),
    enrolments.map((e) => ({ studentId: String(e.studentUserId), classId: String(e.classId) })),
    input.classes,
    new Map(input.exceptions.map((e) => [e.studentUserId, e.outcome])),
  );

  // Every class of the new year needs an active class teacher.
  const teacherIds = [...new Set([...plan.targets.values()].map((t) => t.classTeacherId))];
  const teachers = await UserModel.find({ _id: { $in: teacherIds }, schoolId, role: Role.Teacher, status: 'active' }).select('_id');
  const activeTeachers = new Set(teachers.map((t) => String(t._id)));
  const noTeacher = [...plan.targets].filter(([, t]) => !activeTeachers.has(t.classTeacherId)).map(([name]) => name);
  if (noTeacher.length) throw AppError.validation(`Choose an active class teacher for ${noTeacher.join(', ')}.`);

  const to = await findOrCreateYear(schoolId, from, input.nextYear);

  // 1. Classes of the new year (existing ones keep their teacher).
  const targetClass = new Map<string, Types.ObjectId>();
  let classesCreated = 0;
  for (const [name, t] of plan.targets) {
    const found = await ClassModel.findOneAndUpdate(
      { schoolId, academicYearId: to._id, name },
      { $setOnInsert: { classTeacherId: parseObjectId(t.classTeacherId) } },
      { upsert: true, new: true, includeResultMetadata: true },
    );
    targetClass.set(name, found.value!._id);
    if (!found.lastErrorObject?.updatedExisting) classesCreated += 1;
  }

  // 2. Subjects and their teachers, only for classes that have none yet.
  let subjectsCopied = 0;
  let subjectsSkipped = 0;
  if (input.copySubjects) {
    for (const [name, t] of plan.targets) {
      const classId = targetClass.get(name)!;
      if (await ClassSubjectModel.exists({ classId })) continue;
      const rows = await ClassSubjectModel.find({ schoolId, classId: parseObjectId(t.copyFromClassId) });
      const ids = [...new Set(rows.map((r) => String(r.teacherId)))];
      const active = new Set((await UserModel.find({ _id: { $in: ids }, schoolId, role: Role.Teacher, status: 'active' }).select('_id')).map((u) => String(u._id)));
      for (const r of rows) {
        if (!active.has(String(r.teacherId))) {
          subjectsSkipped += 1;
          continue;
        }
        await ClassSubjectModel.updateOne(
          { classId, subjectId: r.subjectId },
          { $setOnInsert: { schoolId, academicYearId: to._id, teacherId: r.teacherId } },
          { upsert: true },
        );
        subjectsCopied += 1;
      }
    }
  }

  // 3. Enrolments. A student who already has a place in the new year (added since) is left exactly where they are.
  const staying = plan.moves.filter((m) => m.targetName !== null);
  let placed = 0;
  let alreadyPlaced = 0;
  if (staying.length) {
    const result = await EnrollmentModel.bulkWrite(
      staying.map((m) => ({
        updateOne: {
          filter: { schoolId, studentUserId: parseObjectId(m.studentId), academicYearId: to._id },
          update: { $setOnInsert: { classId: targetClass.get(m.targetName!)!, rollNumber: '', endedAt: null } },
          upsert: true,
        },
      })),
    );
    placed = result.upsertedCount;
    alreadyPlaced = result.matchedCount;
  }

  // 4. Unspent points (the reward balance) move across; leaderboards ignore this row kind so they start from zero.
  let pointsCarried = 0;
  if (input.carryOverPoints && staying.length) {
    const ids = staying.map((m) => parseObjectId(m.studentId));
    const [balances, done] = await Promise.all([
      PointTransactionModel.aggregate<{ _id: Types.ObjectId; total: number }>([
        { $match: { schoolId: new Types.ObjectId(schoolId), academicYearId: from._id, studentUserId: { $in: ids } } },
        { $group: { _id: '$studentUserId', total: { $sum: '$points' } } },
      ]),
      PointTransactionModel.find({ schoolId, academicYearId: to._id, kind: 'carry_over', studentUserId: { $in: ids } }).select('studentUserId'),
    ]);
    const already = new Set(done.map((d) => String(d.studentUserId)));
    const classOf = new Map(staying.map((m) => [m.studentId, targetClass.get(m.targetName!)!]));
    const rows = balances
      .filter((b) => b.total > 0 && !already.has(String(b._id)))
      .map((b) => ({
        schoolId,
        academicYearId: to._id,
        studentUserId: b._id,
        classId: classOf.get(String(b._id))!,
        ruleKey: 'carry_over',
        kind: 'carry_over',
        points: b.total,
        label: `Carried over from ${from.name}`,
        awardedBy: parseObjectId(actorId),
      }));
    if (rows.length) await PointTransactionModel.insertMany(rows);
    pointsCarried = rows.length;
  }

  // 5. Students who finish school are deactivated (sign-in blocked, history kept), like any student who leaves.
  const leavers = plan.moves.filter((m) => m.outcome === 'leave');
  for (const m of leavers) {
    await deactivateStudent(schoolId, actorId, m.studentId, { reason: 'left_school', note: `Left at the end of ${from.name}` });
  }

  // 6. The new year becomes the current one.
  await makeCurrent(schoolId, to.id as string);

  const repeated = plan.moves.filter((m) => m.outcome === 'repeat').length;
  const summary = {
    year: toYearDto({ id: to.id as string, name: to.name, startsOn: to.startsOn, endsOn: to.endsOn }),
    classesCreated,
    promoted: plan.moves.filter((m) => m.outcome === 'promote').length,
    repeated,
    left: leavers.length,
    placed,
    alreadyPlaced,
    subjectsCopied,
    subjectsSkipped,
    pointsCarried,
  };
  await recordAudit({
    schoolId,
    actorId,
    action: 'academic_year.promoted',
    targetType: 'academic_year',
    targetId: to._id,
    summary: `Promoted ${from.name} to ${to.name}: ${summary.promoted} moved up, ${repeated} repeating, ${leavers.length} left`,
    details: summary,
  });
  return summary;
}
