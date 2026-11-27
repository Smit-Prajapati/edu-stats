export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

export interface SchoolSummary {
  schoolName: string;
  academicYear: { id: string; name: string } | null;
  counts: { students: number; teachers: number; classes: number; subjects: number };
}

export interface ClassItem {
  id: string;
  name: string;
  academicYearId: string;
  classTeacher: { id: string; name: string };
  studentCount: number;
}

export interface ClassSubjectItem {
  id: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
}

export interface SubjectItem {
  id: string;
  name: string;
  code: string;
}

export interface TeacherItem {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  /** Optional: null = not set. */
  gender?: 'male' | 'female' | 'other' | null;
  username: string;
  status: string;
}

/** What would change if a teacher left (shown before deactivating or deleting). */
export interface TeacherImpact {
  isActive: boolean;
  classTeacherOf: { classId: string; className: string }[];
  subjects: { assignmentId: string; className: string; subjectName: string }[];
  draftTests: number;
  canDelete: boolean;
}

export interface StudentImpact {
  isActive: boolean;
  canDelete: boolean;
}

export interface TeacherOption {
  id: string;
  name: string;
}

export interface StudentItem {
  id: string;
  name: string;
  firstName: string;
  middleName: string;
  lastName: string;
  /** Optional: null = not set. */
  gender?: 'male' | 'female' | 'other' | null;
  username: string;
  rollNumber: string;
  classId: string | null;
  className: string | null;
  status: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl?: string | null;
}

/** Current login details. `password` is null only if it cannot be read back. */
export interface IssuedCredentials {
  username: string;
  password: string | null;
}

// ── Tests & marks ───────────────────────────────────────────────────────────

export type TestType = 'weekly' | 'unit' | 'monthly' | 'midterm' | 'final' | 'custom';
export type TestStatus = 'draft' | 'published';
/** The Tests list's status filter: `pending` = marks pending, a draft whose date has passed (a display state). */
export type TestFilterStatus = TestStatus | 'pending';

/** Tests waiting for marks: a teacher's own, or the whole school's with a per-teacher breakdown. */
export interface MarksPendingSummary {
  total: number;
  teachers: { teacherId: string; name: string; count: number }[];
}
export type EntryStatus = 'present' | 'absent' | 'not_evaluated';

export interface TestListItem {
  id: string;
  name: string;
  type: TestType;
  typeLabel: string;
  date: string;
  maxMarks: number;
  status: TestStatus;
  classId: string;
  className: string;
  subjectName: string;
  teacherName: string;
  /** The signed-in person may edit this test, enter its marks and publish it (its own teacher, or a principal). */
  canManage: boolean;
}

export interface TestOption {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherName: string;
}

export interface StudentMark {
  studentUserId: string;
  name: string;
  rollNumber: string;
  /** null = nothing entered yet. */
  status: EntryStatus | null;
  marks: number | null;
  percentage: number | null;
  rank: number | null;
}

export interface TestStats {
  scored: number;
  absent: number;
  notEvaluated: number;
  pending: number;
  average: number | null;
  averagePercentage: number | null;
  highest: number | null;
  lowest: number | null;
  distribution: { label: string; count: number }[];
}

export interface TestDetail {
  test: TestListItem & { description: string; instructions: string; publishedAt: string | null };
  canManage: boolean;
  students: StudentMark[];
  stats: TestStats;
}

export interface MarkEntry {
  studentUserId: string;
  status: EntryStatus | null;
  marks: number | null;
}

export interface TeachingClass {
  id: string;
  name: string;
  isClassTeacher: boolean;
  studentCount: number;
  subjects: { id: string; name: string }[];
}

/** A student as a teacher sees them in their own class: name, roll number and photo only. */
export interface TeachingStudent {
  id: string;
  name: string;
  rollNumber: string;
  photoUrl: string | null;
}

export interface AuditItem {
  id: string;
  action: string;
  summary: string;
  reason: string;
  actorName: string;
  createdAt: string;
}

// ── Points, leaderboards, achievements (Phase 3) ────────────────────────────

export interface PointSettings {
  participation: { enabled: boolean; points: number };
  bands: { enabled: boolean; tiers: { minPercent: number; points: number }[] };
  rankBonus: { enabled: boolean; tiers: { rank: number; points: number }[] };
  improvement: { enabled: boolean; minGain: number; points: number };
}

export type LeaderboardBoard = 'overall' | 'improvement';
export type LeaderboardPeriod = 'all' | 'month' | 'week';

export interface LeaderboardRow {
  rank: number;
  studentUserId: string;
  name: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
  classId: string;
  className: string;
  points: number;
}

export interface Leaderboard {
  data: LeaderboardRow[];
  classes: { id: string; name: string }[];
}

export interface AwardableStudent {
  id: string;
  name: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
  classId: string | null;
  className: string | null;
}

export type PointTransactionKind = 'auto' | 'correction' | 'manual' | 'redemption' | 'refund' | 'carry_over';

export interface PointTransaction {
  id: string;
  points: number;
  kind: PointTransactionKind;
  label: string;
  reason: string;
  testName: string | null;
  createdAt: string;
}

export interface EarnedAchievement {
  key: string;
  title: string;
  description: string;
  awardedAt: string;
}

export interface StudentPoints {
  student: { id: string; name: string; className: string | null };
  total: number;
  transactions: PointTransaction[];
  achievements: EarnedAchievement[];
}

export interface AchievementInfo {
  key: string;
  title: string;
  description: string;
  awardedCount: number;
}

// ── Smartboards (Phase 4) ───────────────────────────────────────────────────

export type BoardShow = 'combined' | 'perClass' | 'both';

/** A smartboard as the principal manages it. */
export interface SmartboardItem {
  id: string;
  name: string;
  username: string;
  status: 'active' | 'inactive' | 'invited';
  classIds: string[];
  classes: { id: string; name: string }[];
  /** True when no classes were chosen: the board shows the whole school. */
  allClasses: boolean;
  show: BoardShow;
  slideSeconds: number;
  lastLoginAt: string | null;
}

export interface SmartboardInput {
  name: string;
  /** Empty = the whole school. */
  classIds: string[];
  show: BoardShow;
  slideSeconds: number;
}

/** What the board screen itself reads (never marks, never a bottom ranking). */
export interface BoardConfig {
  name: string;
  schoolName: string;
  show: BoardShow;
  slideSeconds: number;
  allClasses: boolean;
  classes: { id: string; name: string }[];
}

export interface BoardRow {
  rank: number;
  name: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
  className: string;
  points: number;
}

/** A subject that has a slide on the board (it has points). */
export interface BoardSubject {
  id: string;
  name: string;
}

/** One line of the "Everyone" slide: who and which class, never points, rank or marks. */
export interface BoardStudent {
  name: string;
  className: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
}

export interface BoardAchievement {
  name: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
  className: string;
  title: string;
  description: string;
  awardedAt: string;
}

// ── Student home and rewards (Phase 5) ──────────────────────────────────────

/** The cards on a student home page. `rank` is null whenever it should not be shown (never a low place). */
export interface StudentSummary {
  name: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
  className: string;
  inClass: boolean;
  /** Points the student can spend. */
  balance: number;
  /** Points earned this year (spending does not lower it). */
  earned: number;
  rank: number | null;
  achievementsEarned: number;
  achievementsTotal: number;
}

export interface StudentBoardRow {
  rank: number;
  name: string;
  /** The photo's address at a suitable size, or null (initials are shown instead). */
  photoUrl: string | null;
  points: number;
  isMe: boolean;
}

export interface StudentAchievement {
  key: string;
  title: string;
  description: string;
  earned: boolean;
  awardedAt: string | null;
}

export interface StudentResult {
  id: string;
  name: string;
  subjectName: string;
  date: string;
  maxMarks: number;
  status: 'present' | 'absent' | 'not_evaluated';
  marks: number | null;
  percentage: number | null;
  /** Only when it is a place worth showing (top 10 and top half). */
  rank: number | null;
}

/** A test the student's class has held whose results are not published yet (never any marks). */
export interface AwaitingTest {
  id: string;
  name: string;
  subjectName: string;
  type: TestType;
  typeLabel: string;
  date: string;
}

/** A test coming up for the student's class (never any marks). */
export interface UpcomingTest {
  id: string;
  name: string;
  subjectName: string;
  type: TestType;
  typeLabel: string;
  date: string;
  maxMarks: number;
  description: string;
  instructions: string;
}

export type RedemptionStatus = 'requested' | 'approved' | 'rejected' | 'fulfilled' | 'cancelled';

/** A reward as a student sees it. */
export interface StudentReward {
  id: string;
  name: string;
  description: string;
  cost: number;
  /** null = unlimited. */
  stock: number | null;
  soldOut: boolean;
  requiresApproval: boolean;
}

export interface Redemption {
  id: string;
  rewardName: string;
  cost: number;
  requiresApproval: boolean;
  status: RedemptionStatus;
  reason: string;
  createdAt: string;
  decidedAt: string | null;
}

/** A redemption in the staff queue. */
export interface StaffRedemption extends Redemption {
  studentName: string;
  studentPhotoUrl: string | null;
  className: string;
  decidedByName: string;
}

/** A reward as the principal manages it. */
export interface RewardItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  /** null = unlimited. */
  stock: number | null;
  requiresApproval: boolean;
  active: boolean;
}

export interface RewardInput {
  name: string;
  description: string;
  cost: number;
  /** null = unlimited. */
  stock: number | null;
  requiresApproval: boolean;
}

// ── Year-end promotion ──────────────────────────────────────────────────────

export interface PromotionOverview {
  fromYear: { id: string; name: string; startsOn: string; endsOn: string };
  suggestedYear: { name: string; startsOn: string; endsOn: string };
  nextYearExists: boolean;
  studentCount: number;
}

export interface PromotionClass extends ClassItem {
  /** The class name with its number raised by one ("Grade 8-B" → "Grade 9-B"). */
  suggestedName: string;
}

export interface PromotionStudent {
  id: string;
  name: string;
  rollNumber: string;
}

export type PromotionOutcome = 'repeat' | 'leave';

export interface PromotionInput {
  nextYear: { name: string; startsOn: string; endsOn: string };
  classes: { fromClassId: string; toName: string | null; classTeacherId?: string }[];
  exceptions: { studentUserId: string; outcome: PromotionOutcome }[];
  copySubjects: boolean;
  carryOverPoints: boolean;
}

export interface PromotionResult {
  year: { id: string; name: string; startsOn: string; endsOn: string };
  classesCreated: number;
  promoted: number;
  repeated: number;
  left: number;
  placed: number;
  alreadyPlaced: number;
  subjectsCopied: number;
  subjectsSkipped: number;
  pointsCarried: number;
}
