import { Schema, model, type InferSchemaType } from 'mongoose';
import { GENDERS } from '../../common/constants/gender';
import { ALL_ROLES, SCHOOL_ROLES } from '../../common/constants/roles';

export const USER_STATUSES = ['invited', 'active', 'inactive'] as const;

const userSchema = new Schema(
  {
    /** Tenant key. null only for platform-level users (super admin). */
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      default: null,
      validate: {
        validator(this: { role: string }, value: unknown) {
          return !(SCHOOL_ROLES as string[]).includes(this.role) || value != null;
        },
        message: 'schoolId is required for school roles.',
      },
    },
    /** Principals / admins sign in with an email. Teachers and students normally have none. */
    email: { type: String, trim: true, lowercase: true },
    /** Generated for teachers and students, e.g. "rahulv.0001". Globally unique. */
    username: { type: String, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    /** Display name, derived from the parts below (kept for sorting/searching). */
    name: { type: String, required: true, trim: true },
    firstName: { type: String, trim: true, default: '' },
    middleName: { type: String, trim: true, default: '' },
    lastName: { type: String, trim: true, default: '' },
    /** Optional. null = not set. Never shown on smartboards or used to rank anyone. */
    gender: { type: String, enum: GENDERS, default: null },
    role: { type: String, enum: ALL_ROLES, required: true },
    /** Extra permissions on top of the role defaults (see common/constants/permissions.ts). */
    permissions: { type: [String], default: [] },
    status: { type: String, enum: USER_STATUSES, default: 'active', required: true },
    emailVerifiedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    /**
     * CURRENT password, AES-encrypted, so a principal can look it up for people who forget it.
     * Only for generated (teacher/student) accounts; re-encrypted whenever the user changes their password.
     */
    passwordEnc: { type: String, select: false, default: null },
    /**
     * Students only: the Cloudinary id of their photo. Never sent to a client: DTOs carry a built `photoUrl` instead.
     * null = no photo (the app shows initials).
     */
    photoPublicId: { type: String, default: null },
  },
  { timestamps: true },
);

userSchema.pre('validate', function () {
  if (!this.email && !this.username) this.invalidate('username', 'An email or a username is required.');
});

// Unique only where present: many users legitimately have no email (or no username).
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });
userSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: 'string' } } });
userSchema.index({ schoolId: 1, role: 1 });

export type UserDoc = InferSchemaType<typeof userSchema>;
export const UserModel = model('User', userSchema);
