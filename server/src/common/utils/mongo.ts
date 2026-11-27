import { Types } from 'mongoose';
import { AppError } from '../errors/AppError';

export function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000;
}

/** Throws 404 for malformed ids so callers never hit a CastError (which would be a 500). */
export function parseObjectId(value: unknown, what = 'Resource'): Types.ObjectId {
  if (typeof value !== 'string' || !Types.ObjectId.isValid(value) || String(new Types.ObjectId(value)) !== value) {
    throw AppError.notFound(`${what} not found.`);
  }
  return new Types.ObjectId(value);
}

export const objectIdString = /^[a-f\d]{24}$/i;
