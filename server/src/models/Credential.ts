import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';

export const CREDENTIAL_ACTIONS = ['created', 'updated', 'password_changed', 'revealed'] as const;

/**
 * A login for an outside platform (LinkedIn, Apollo, a mailbox…) that the team
 * shares. The password is stored encrypted (`utils/secretBox.ts`) and never
 * returned by list/get — only by the audited reveal endpoint. `managers` are the
 * people responsible for the account; telecallers only see the ones they manage.
 */
const activitySchema = new Schema(
  {
    action: { type: String, enum: CREDENTIAL_ACTIONS, required: true },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    byName: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const credentialSchema = new Schema(
  {
    platform: { type: String, required: true, trim: true },
    url: { type: String, trim: true, default: '' },
    username: { type: String, trim: true, default: '' },
    /** The account can be entered with "Sign in with Google". */
    googleSignIn: { type: Boolean, default: false },
    /**
     * The account also has a username + password login. Only ever false together
     * with `googleSignIn` — a Google-only account stores no password at all.
     */
    passwordSignIn: { type: Boolean, default: true },
    passwordEnc: { type: String, default: '', select: false },
    /** Kept in step with `passwordEnc` on save, so lists can say "set / not set" without loading it. */
    hasPassword: { type: Boolean, default: false },
    notes: { type: String, default: '' },
    managers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    passwordUpdatedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    /** Newest first, capped — who created, edited and viewed the password. */
    activity: { type: [activitySchema], default: [] },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
  },
  { timestamps: true }
);

credentialSchema.index({ workspace: 1, platform: 1 });
credentialSchema.index({ workspace: 1, managers: 1 });

credentialSchema.pre('save', function () {
  // Without Google there must be some way in, so the password login is implied.
  if (!this.googleSignIn) this.passwordSignIn = true;
  // A Google-only account has no password to keep.
  if (!this.passwordSignIn) this.passwordEnc = '';
  // Only trust the ciphertext when it was loaded (or just written) on this document.
  if (this.isNew || this.isModified('passwordEnc')) this.hasPassword = Boolean(this.passwordEnc);
});

credentialSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret: Record<string, unknown>) => {
    delete ret.passwordEnc;
    delete ret.__v;
    return ret;
  },
});

export type CredentialAttrs = InferSchemaType<typeof credentialSchema>;
export type CredentialDoc = HydratedDocument<CredentialAttrs>;

export const Credential = model('Credential', credentialSchema);
