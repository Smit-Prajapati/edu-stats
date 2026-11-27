/**
 * Fills the database with a complete demo school so every screen has something to show.
 *
 *   npm run seed:demo                    shows what it would do and which database it would write to (nothing written)
 *   npm run seed:demo -- --yes           creates the demo school
 *   npm run seed:demo -- --yes --reset   deletes the demo school and everything in it first, then recreates it
 *
 * It only ever touches the school with the slug "demo-school" (your real schools are never changed),
 * but it WRITES to whatever database MONGODB_URI points at, so check the name it prints first.
 * Passwords for the generated teachers and students are random and printed once at the end.
 */
import mongoose from 'mongoose';
import { Role } from '../common/constants/roles';
import { connectDatabase, disconnectDatabase } from '../database/connect';
import { createAcademicYear } from '../modules/academic-years';
import { SessionModel } from '../modules/auth/session.model';
import { ClassModel, ClassSubjectModel } from '../modules/classes/internal';
import { createManagedAccount } from '../modules/credentials';
import { EnrollmentModel } from '../modules/enrollments';
import { RewardModel } from '../modules/rewards';
import { SchoolModel } from '../modules/schools';
import { createSmartboard } from '../modules/smartboards';
import { nextSchoolCode } from '../modules/schools/schoolCode';
import { SubjectModel } from '../modules/subjects';
import { ResultModel, TestModel } from '../modules/tests';
import { UserModel, createUser } from '../modules/users';

const DEMO_SLUG = 'demo-school';
const PRINCIPAL_EMAIL = 'principal@demo.school';
const PRINCIPAL_PASSWORD = process.env.DEMO_PRINCIPAL_PASSWORD ?? 'DemoPrincipal@1234';

const args = new Set(process.argv.slice(2));
const confirmed = args.has('--yes');
const reset = args.has('--reset');

// Repeatable "random" so two runs build the same school.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = rng(20261118);
const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

const TEACHERS = [
  ['Rahul', 'Verma'],
  ['Anita', 'Sharma'],
  ['Meera', 'Iyer'],
  ['Sunil', 'Rao'],
  ['Kavita', 'Desai'],
] as const;
const SUBJECTS = [
  ['Mathematics', 'MATH'],
  ['Science', 'SCI'],
  ['English', 'ENG'],
  ['Social Studies', 'SST'],
  ['Hindi', 'HIN'],
] as const;
const CLASS_NAMES = ['Standard 8-A', 'Standard 9-A', 'Standard 10-A'] as const;
const FIRST = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sana', 'Tara', 'Vihaan', 'Isha', 'Neel', 'Om', 'Pia', 'Arjun', 'Riya', 'Yash', 'Zoya', 'Krish', 'Naina'];
const LAST = ['Patel', 'Mehta', 'Singh', 'Nair', 'Das', 'Khan', 'Joshi', 'Shah', 'Rao', 'Jain', 'Gupta', 'Kapoor', 'Reddy', 'Bose'];
const STUDENTS_PER_CLASS = 12;

async function removeDemoSchool() {
  const school = await SchoolModel.findOne({ slug: DEMO_SLUG });
  if (!school) return false;
  const userIds = (await UserModel.find({ schoolId: school._id }).select('_id').lean()).map((u) => u._id);
  await SessionModel.deleteMany({ userId: { $in: userIds } });
  for (const model of Object.values(mongoose.models)) {
    if (model.schema.path('schoolId')) await model.deleteMany({ schoolId: school._id });
  }
  await SchoolModel.deleteOne({ _id: school._id });
  return true;
}

async function main() {
  await connectDatabase();
  const dbName = mongoose.connection.name;
  console.log(`Database: ${dbName}`);

  if (!confirmed) {
    console.log(
      `\nDry run. This would create the school "${DEMO_SLUG}" with ${TEACHERS.length} teachers, ${SUBJECTS.length} subjects, ` +
        `${CLASS_NAMES.length} classes, ${CLASS_NAMES.length * STUDENTS_PER_CLASS} students and their tests and marks in "${dbName}".\n` +
        'Run again with --yes to do it (add --reset to replace an existing demo school).',
    );
    return;
  }

  if (await SchoolModel.exists({ slug: DEMO_SLUG })) {
    if (!reset) {
      console.log('The demo school already exists. Nothing changed. Use --reset to delete it and create it again.');
      return;
    }
    await removeDemoSchool();
    console.log('Old demo school removed.');
  }

  // School, principal, academic year
  const school = await SchoolModel.create({ name: 'Greenfield Demo School', slug: DEMO_SLUG, code: await nextSchoolCode(), status: 'active' });
  const schoolId = school._id;
  const year = await createAcademicYear(schoolId, { name: '2026-27', startsOn: new Date('2026-04-01'), endsOn: new Date('2027-03-31') });
  const principal = await createUser({
    schoolId,
    role: Role.Principal,
    name: 'Shilpa Demo',
    firstName: 'Shilpa',
    lastName: 'Demo',
    email: PRINCIPAL_EMAIL,
    password: PRINCIPAL_PASSWORD,
  });

  // Teachers
  const teachers = [];
  const logins: string[] = [];
  for (const [firstName, lastName] of TEACHERS) {
    const { user, credentials } = await createManagedAccount({ schoolId: String(schoolId), role: Role.Teacher, firstName, lastName });
    teachers.push(user);
    logins.push(`  teacher  ${credentials.username.padEnd(22)} ${credentials.password}   ${user.name}`);
  }

  // A smartboard that shows every class (it signs in with the generated login printed below)
  const board = await createSmartboard(String(schoolId), principal.id as string, {
    name: 'Demo board',
    classIds: [],
    show: 'both',
    slideSeconds: 15,
  });
  logins.push(`  board    ${board.credentials.username.padEnd(22)} ${board.credentials.password}   ${board.smartboard.name} (all classes)`);

  // Three rewards students can redeem (one needs approval, one has limited stock)
  await RewardModel.insertMany([
    { schoolId, name: 'Homework pass', description: 'Skip one homework assignment.', cost: 40, stock: null, requiresApproval: true },
    { schoolId, name: 'Pick a seat for a week', description: 'Choose where you sit for one week.', cost: 25, stock: null, requiresApproval: false },
    { schoolId, name: 'Class library book', description: 'Borrow a book from the school library.', cost: 60, stock: 5, requiresApproval: true },
  ]);

  // Subjects
  const subjects = await SubjectModel.insertMany(SUBJECTS.map(([name, code]) => ({ schoolId, name, code })));

  // Classes (each led by a different teacher) and the subjects they teach, with a teacher per subject
  const classes = [];
  const assignments: { classId: mongoose.Types.ObjectId; subjectId: mongoose.Types.ObjectId; teacherId: mongoose.Types.ObjectId }[] = [];
  for (const [i, name] of CLASS_NAMES.entries()) {
    const cls = await ClassModel.create({ schoolId, academicYearId: year.id, name, classTeacherId: teachers[i]!._id });
    classes.push(cls);
    // four subjects per class, teachers rotated so each teacher teaches in several classes
    for (let s = 0; s < 4; s++) {
      assignments.push({ classId: cls._id, subjectId: subjects[(i + s) % subjects.length]!._id, teacherId: teachers[(i + s) % teachers.length]!._id });
    }
  }
  await ClassSubjectModel.insertMany(assignments.map((a) => ({ schoolId, academicYearId: year.id, ...a })));

  // Students, enrolled with roll numbers
  const studentsByClass = new Map<string, mongoose.Types.ObjectId[]>();
  let studentSample = 0;
  for (const cls of classes) {
    const ids: mongoose.Types.ObjectId[] = [];
    for (let n = 1; n <= STUDENTS_PER_CLASS; n++) {
      const firstName = FIRST[between(0, FIRST.length - 1)]!;
      const lastName = LAST[between(0, LAST.length - 1)]!;
      const { user, credentials } = await createManagedAccount({ schoolId: String(schoolId), role: Role.Student, firstName, lastName });
      await EnrollmentModel.create({ schoolId, studentUserId: user._id, academicYearId: year.id, classId: cls._id, rollNumber: String(n) });
      ids.push(user._id);
      if (n === 1 && studentSample < 3) {
        studentSample++;
        logins.push(`  student  ${credentials.username.padEnd(22)} ${credentials.password}   ${user.name} (${cls.name})`);
      }
    }
    studentsByClass.set(String(cls._id), ids);
  }

  // Tests: per class and subject one published unit test (all marks in) and one draft quiz (about 60% entered)
  const day = 24 * 60 * 60 * 1000;
  let testCount = 0;
  for (const a of assignments) {
    const students = studentsByClass.get(String(a.classId))!;
    for (const kind of ['published', 'draft'] as const) {
      const published = kind === 'published';
      const maxMarks = published ? 50 : 20;
      const test = await TestModel.create({
        schoolId,
        academicYearId: year.id,
        classId: a.classId,
        subjectId: a.subjectId,
        teacherId: a.teacherId,
        name: published ? 'Unit 1 test' : 'Weekly quiz',
        type: published ? 'unit' : 'weekly',
        date: new Date(Date.now() - (published ? 40 : 4) * day),
        maxMarks,
        status: kind,
        publishedAt: published ? new Date(Date.now() - 38 * day) : null,
      });
      testCount++;
      const entered = published ? students : students.slice(0, Math.round(students.length * 0.6));
      await ResultModel.insertMany(
        entered.map((studentUserId) => {
          const roll = random();
          if (roll < 0.07) return { schoolId, testId: test._id, studentUserId, status: 'absent', marks: null, enteredBy: a.teacherId };
          if (roll < 0.09) return { schoolId, testId: test._id, studentUserId, status: 'not_evaluated', marks: null, enteredBy: a.teacherId };
          const marks = Math.round(maxMarks * (0.35 + random() * 0.63) * 2) / 2; // 35%-98%, in halves
          return { schoolId, testId: test._id, studentUserId, status: 'present', marks, enteredBy: a.teacherId };
        }),
      );
    }
  }

  console.log(`\nDemo school created in "${dbName}": ${teachers.length} teachers, ${subjects.length} subjects, ${classes.length} classes, ${classes.length * STUDENTS_PER_CLASS} students, ${testCount} tests, 1 smartboard and 3 rewards.\n`);
  console.log('Sign in with (shown once, write them down):');
  console.log(`  principal ${PRINCIPAL_EMAIL.padEnd(22)} ${PRINCIPAL_PASSWORD}`);
  console.log(logins.join('\n'));
  console.log('\nThe board signs in on the normal login page and opens the board screen; its login can be viewed again under Smartboards.');
  console.log('The other students are visible to the principal under Students > login details.');
  console.log('The demo school is already active, so no super admin approval is needed.');
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
