import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { csvQuery, PERSON_STATUSES } from '../../common/utils/listFilters';
import { objectIdString, parseObjectId } from '../../common/utils/mongo';
import { paginationSchema, skipFor, sortQuery, type PageMeta } from '../../common/utils/pagination';
import { encryptSecret } from '../../common/utils/secretBox';
import { recordAudit } from '../audit';
import { revokeAllSessions } from '../auth';
import { ClassModel } from '../classes/internal';
import { createManagedAccount, viewCredentials } from '../credentials';
import { UserModel, generateTempPassword, hashPassword } from '../users';
import { uniqueIds } from './board.scope';
import { BOARD_SHOW, SmartboardModel } from './smartboard.model';

export const smartboardSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name for the board.').max(60),
  /** Empty = the whole school. */
  classIds: z.array(z.string().regex(objectIdString)).max(60).default([]).transform(uniqueIds),
  show: z.enum(BOARD_SHOW).default('both'),
  slideSeconds: z.number().int().min(5, 'At least 5 seconds.').max(120, 'At most 120 seconds.').default(15),
});
export type SmartboardInput = z.infer<typeof smartboardSchema>;

export const smartboardListQuery = paginationSchema.extend({
  /** Comma-separated: "active", "inactive" or both. Missing = every board. */
  status: csvQuery(z.enum(PERSON_STATUSES)),
  ...sortQuery(['name', 'username', 'status', 'lastLoginAt'] as const).shape,
});

interface BoardRow {
  id: string;
  name: string;
  classIds: unknown[];
  show: string;
  slideSeconds: number;
}
interface AccountRow {
  username?: string | null;
  status?: string | null;
  lastLoginAt?: Date | null;
}

function toDto(board: BoardRow, user: AccountRow | undefined, classNames: Map<string, string>) {
  const classIds = board.classIds.map(String);
  return {
    id: board.id,
    name: board.name,
    username: user?.username ?? '',
    status: user?.status ?? 'inactive',
    classIds,
    classes: classIds.map((id) => ({ id, name: classNames.get(id) ?? 'Removed class' })),
    allClasses: classIds.length === 0,
    show: board.show,
    slideSeconds: board.slideSeconds,
    lastLoginAt: user?.lastLoginAt ?? null,
  };
}

async function classNameMap(schoolId: string, ids: Iterable<string>) {
  const wanted = [...new Set(ids)];
  if (wanted.length === 0) return new Map<string, string>();
  const classes = await ClassModel.find({ schoolId, _id: { $in: wanted } }).select('name');
  return new Map(classes.map((c) => [c.id as string, c.name]));
}

/** Every chosen class must belong to this school: ids come from the request, so they are never trusted. */
async function assertClassesBelongToSchool(schoolId: string, classIds: string[]) {
  if (classIds.length === 0) return;
  const found = await ClassModel.countDocuments({ schoolId, _id: { $in: classIds } });
  if (found !== classIds.length) throw AppError.validation('One of the chosen classes was not found.');
}

async function loadBoard(schoolId: string, id: string) {
  const board = await SmartboardModel.findOne({ _id: parseObjectId(id, 'Smartboard'), schoolId });
  if (!board) throw AppError.notFound('Smartboard not found.');
  const user = await UserModel.findOne({ _id: board.userId, schoolId, role: Role.Display });
  if (!user) throw AppError.notFound('Smartboard not found.');
  return { board, user };
}

/** Boards are few per school (a handful), so they are joined to their accounts and sorted in memory. */
export async function listSmartboards(schoolId: string, query: z.infer<typeof smartboardListQuery>) {
  const { page, pageSize, search, status, sort, order } = query;
  const boards = await SmartboardModel.find({ schoolId }).limit(200);
  const users = await UserModel.find({ schoolId, role: Role.Display, _id: { $in: boards.map((b) => b.userId) } }).select(
    'username status lastLoginAt',
  );
  const userById = new Map(users.map((u) => [u.id as string, u]));
  const names = await classNameMap(schoolId, boards.flatMap((b) => b.classIds.map(String)));

  const needle = search?.toLowerCase();
  const rows = boards
    .map((b) => toDto(b, userById.get(String(b.userId)), names))
    .filter((r) => {
      if (needle && !`${r.name} ${r.username}`.toLowerCase().includes(needle)) return false;
      if (status?.length === 1) return status[0] === 'active' ? r.status === 'active' : r.status !== 'active';
      return true;
    });

  const key = sort ?? 'name';
  const dir = order === 'desc' ? -1 : 1;
  const sortValue = (r: (typeof rows)[number]) => {
    const v = r[key];
    return v instanceof Date ? v.getTime() : v === null ? 0 : v;
  };
  rows.sort((a, b) => {
    const x = sortValue(a);
    const y = sortValue(b);
    const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true });
    return cmp * dir || a.id.localeCompare(b.id);
  });

  const meta: PageMeta = { page, pageSize, total: rows.length };
  return { data: rows.slice(skipFor(page, pageSize), skipFor(page, pageSize) + pageSize), meta };
}

/** Creates the board and its sign-in account. The password is returned here and can be viewed again later. */
export async function createSmartboard(schoolId: string, actorId: string, input: SmartboardInput) {
  await assertClassesBelongToSchool(schoolId, input.classIds);
  const { user, credentials } = await createManagedAccount({ schoolId, role: Role.Display, firstName: input.name, lastName: '' });
  let board;
  try {
    board = await SmartboardModel.create({
      schoolId,
      userId: user._id,
      name: input.name,
      classIds: input.classIds,
      show: input.show,
      slideSeconds: input.slideSeconds,
    });
  } catch (err) {
    await UserModel.deleteOne({ _id: user._id }); // never leave a sign-in without a board
    throw err;
  }
  await recordAudit({
    schoolId,
    actorId,
    action: 'smartboard.created',
    targetType: 'smartboard',
    targetId: board._id,
    summary: `Created smartboard ${input.name} (${credentials.username})`,
  });
  const names = await classNameMap(schoolId, input.classIds);
  return { smartboard: toDto(board, user, names), credentials };
}

export async function updateSmartboard(schoolId: string, actorId: string, id: string, input: SmartboardInput) {
  const { board, user } = await loadBoard(schoolId, id);
  if (user.status !== 'active') throw AppError.conflict('Reactivate this smartboard before editing it.');
  await assertClassesBelongToSchool(schoolId, input.classIds);
  board.name = input.name;
  board.set('classIds', input.classIds);
  board.show = input.show;
  board.slideSeconds = input.slideSeconds;
  await board.save();
  user.name = input.name;
  user.firstName = input.name;
  await user.save();
  await recordAudit({
    schoolId,
    actorId,
    action: 'smartboard.updated',
    targetType: 'smartboard',
    targetId: board._id,
    summary: `Edited smartboard ${board.name}`,
  });
  return toDto(board, user, await classNameMap(schoolId, input.classIds));
}

/** Blocks sign-in at once and signs the board out everywhere. */
export async function deactivateSmartboard(schoolId: string, actorId: string, id: string) {
  const { board, user } = await loadBoard(schoolId, id);
  if (user.status !== 'active') throw AppError.conflict('This smartboard is already inactive.');
  user.status = 'inactive';
  await user.save();
  await revokeAllSessions(user._id);
  await recordAudit({
    schoolId,
    actorId,
    action: 'smartboard.deactivated',
    targetType: 'smartboard',
    targetId: board._id,
    summary: `Deactivated smartboard ${board.name}`,
  });
  return { id: board.id as string, status: user.status };
}

export async function reactivateSmartboard(schoolId: string, actorId: string, id: string) {
  const { board, user } = await loadBoard(schoolId, id);
  user.status = 'active';
  await user.save();
  await recordAudit({
    schoolId,
    actorId,
    action: 'smartboard.reactivated',
    targetType: 'smartboard',
    targetId: board._id,
    summary: `Reactivated smartboard ${board.name}`,
  });
  return { id: board.id as string, status: user.status };
}

/** A new generated password; the board is signed out and must sign in again with it. */
export async function resetSmartboardPassword(schoolId: string, actorId: string, id: string) {
  const { board, user } = await loadBoard(schoolId, id);
  if (user.status !== 'active') throw AppError.conflict('Reactivate this smartboard first.');
  const password = generateTempPassword();
  await UserModel.updateOne({ _id: user._id }, { passwordHash: await hashPassword(password), passwordEnc: encryptSecret(password) });
  await revokeAllSessions(user._id);
  await recordAudit({
    schoolId,
    actorId,
    action: 'smartboard.password_reset',
    targetType: 'smartboard',
    targetId: board._id,
    summary: `Reset the password of smartboard ${board.name}`,
  });
  return { username: user.username ?? '', password };
}

export async function smartboardCredentials(schoolId: string, id: string) {
  const { user } = await loadBoard(schoolId, id);
  return viewCredentials(schoolId, String(user._id), [Role.Display]);
}
