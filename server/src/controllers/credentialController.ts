import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, paginated } from '../utils/pagination.js';
import { idOf } from '../utils/idOf.js';
import { decryptSecret, encryptSecret } from '../utils/secretBox.js';
import { Credential, type CredentialDoc } from '../models/Credential.js';
import { User } from '../models/User.js';

/** Keep the trail short enough to ride along with every list row. */
const ACTIVITY_LIMIT = 50;

const POPULATE = [
  { path: 'managers', select: 'name email' },
  { path: 'createdBy', select: 'name' },
  { path: 'updatedBy', select: 'name' },
];

type Action = 'created' | 'updated' | 'password_changed' | 'revealed';

function logActivity(doc: CredentialDoc, req: Request, action: Action) {
  doc.activity.unshift({ action, by: new Types.ObjectId(req.user!.id), byName: req.user!.name, at: new Date() });
  if (doc.activity.length > ACTIVITY_LIMIT) doc.activity.splice(ACTIVITY_LIMIT);
}

function credentialId(req: Request): string {
  if (!Types.ObjectId.isValid(req.params.id)) throw ApiError.notFound('Login not found');
  return req.params.id;
}

/** Managers must be telecallers of this workspace (the superadmin manages everything already). */
async function resolveManagers(ids: string[], workspaceId: string): Promise<Types.ObjectId[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.some((id) => !Types.ObjectId.isValid(id))) throw ApiError.badRequest('Invalid user id');
  if (!unique.length) return [];
  const users = await User.find({ _id: { $in: unique }, role: 'telecaller', workspace: workspaceId }).select('_id');
  if (users.length !== unique.length) throw ApiError.badRequest('One or more managers are not users of this workspace');
  return users.map((u) => u._id as Types.ObjectId);
}

/** Loads a login the caller may act on — telecallers only reach the ones they manage. */
async function findAccessible(req: Request, withPassword = false): Promise<CredentialDoc> {
  const query = Credential.findOne({ _id: credentialId(req), workspace: req.workspaceId });
  const doc = withPassword ? await query.select('+passwordEnc') : await query;
  if (!doc) throw ApiError.notFound('Login not found');
  if (req.user!.role === 'telecaller' && !doc.managers.some((m) => idOf(m) === req.user!.id)) {
    throw ApiError.forbidden('You do not manage this login');
  }
  return doc;
}

export const listCredentials = asyncHandler(async (req: Request, res: Response) => {
  const pg = getPagination(req.query);
  const filter: Record<string, unknown> = { workspace: req.workspaceId };

  if (req.user!.role === 'telecaller') filter.managers = req.user!.id;
  else if (typeof req.query.manager === 'string' && req.query.manager) {
    filter.managers = req.query.manager === 'none' ? { $size: 0 } : req.query.manager;
  }

  if (typeof req.query.search === 'string' && req.query.search) {
    const rx = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ platform: rx }, { username: rx }, { url: rx }, { notes: rx }];
  }

  const [rows, total] = await Promise.all([
    Credential.find(filter).sort({ platform: 1, createdAt: 1 }).skip(pg.skip).limit(pg.limit).populate(POPULATE),
    Credential.countDocuments(filter),
  ]);
  res.json({ success: true, ...paginated(rows, total, pg) });
});

export const createCredential = asyncHandler(async (req: Request, res: Response) => {
  const { managers, ...rest } = req.body;
  const password: string = rest.googleSignIn && !rest.passwordSignIn ? '' : req.body.password;
  delete rest.password;
  const doc = new Credential({
    ...rest,
    managers: await resolveManagers(managers, String(req.workspaceId)),
    passwordEnc: encryptSecret(password),
    passwordUpdatedAt: password ? new Date() : undefined,
    createdBy: req.user!.id,
    updatedBy: req.user!.id,
    workspace: req.workspaceId,
  });
  logActivity(doc, req, 'created');
  await doc.save();
  res.status(201).json({ success: true, credential: await doc.populate(POPULATE) });
});

export const updateCredential = asyncHandler(async (req: Request, res: Response) => {
  const doc = await findAccessible(req, true);
  const isAdmin = req.user!.role === 'superadmin';
  const { password, clearPassword, managers, ...rest } = req.body as Record<string, unknown>;

  // Who manages an account is the admin's call; managers can keep its details current.
  if (managers !== undefined) {
    if (!isAdmin) throw ApiError.forbidden('Only an admin can change who manages a login');
    doc.managers = await resolveManagers(managers as string[], String(req.workspaceId));
  }
  Object.entries(rest).forEach(([k, v]) => {
    if (v !== undefined) doc.set(k, v);
  });

  if (!doc.googleSignIn) doc.passwordSignIn = true;
  let passwordChanged = false;
  if (!doc.passwordSignIn) {
    // Switched to Google-only — drop any stored password.
    passwordChanged = Boolean(doc.passwordEnc);
    doc.passwordEnc = '';
  } else if (clearPassword) {
    passwordChanged = Boolean(doc.passwordEnc);
    doc.passwordEnc = '';
  } else if (typeof password === 'string' && password) {
    passwordChanged = true;
    doc.passwordEnc = encryptSecret(password);
  }
  if (passwordChanged) doc.passwordUpdatedAt = new Date();

  doc.updatedBy = new Types.ObjectId(req.user!.id);
  logActivity(doc, req, passwordChanged ? 'password_changed' : 'updated');
  await doc.save();
  res.json({ success: true, credential: await doc.populate(POPULATE) });
});

/** GET /credentials/:id/password — the only way the password leaves the server; every call is logged. */
export const revealPassword = asyncHandler(async (req: Request, res: Response) => {
  const doc = await findAccessible(req, true);
  if (!doc.passwordSignIn) throw ApiError.badRequest('This account signs in with Google only — it has no password');
  let password = '';
  try {
    password = decryptSecret(doc.passwordEnc ?? '');
  } catch {
    throw new ApiError(500, 'This password can no longer be decrypted — the encryption key has changed. Set it again.');
  }
  // Recorded without re-saving the whole doc, so a concurrent edit isn't overwritten.
  await Credential.updateOne(
    { _id: doc._id },
    {
      $push: {
        activity: {
          $each: [{ action: 'revealed', by: new Types.ObjectId(req.user!.id), byName: req.user!.name, at: new Date() }],
          $position: 0,
          $slice: ACTIVITY_LIMIT,
        },
      },
    }
  );
  res.json({ success: true, password });
});

export const deleteCredential = asyncHandler(async (req: Request, res: Response) => {
  const doc = await Credential.findOneAndDelete({ _id: credentialId(req), workspace: req.workspaceId });
  if (!doc) throw ApiError.notFound('Login not found');
  res.json({ success: true, message: 'Login deleted' });
});
