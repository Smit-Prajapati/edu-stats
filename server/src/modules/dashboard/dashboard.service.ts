import { findCurrentYear } from '../academic-years';
import { countClassesInYear } from '../classes';
import { SchoolModel } from '../schools';
import { countStudents } from '../students';
import { countSubjects } from '../subjects';
import { countTeachers } from '../teachers';

/** School-level overview for principals/admins. Counts only; no individual student data. */
export async function getSchoolSummary(schoolId: string) {
  const [school, year, students, teachers, subjects] = await Promise.all([
    SchoolModel.findById(schoolId).select('name').lean(),
    findCurrentYear(schoolId),
    countStudents(schoolId),
    countTeachers(schoolId),
    countSubjects(schoolId),
  ]);
  const classes = year ? await countClassesInYear(schoolId, year._id) : 0;

  return {
    schoolName: school?.name ?? '',
    academicYear: year ? { id: year.id as string, name: year.name } : null,
    counts: { students, teachers, classes, subjects },
  };
}
