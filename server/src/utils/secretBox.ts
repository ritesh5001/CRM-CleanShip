import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Symmetric encryption for secrets stored in the database (platform logins).
 * AES-256-GCM, serialised as `v1:<iv>:<tag>:<ciphertext>` (base64 parts), so a
 * leaked database dump does not leak the passwords with it.
 *
 * The key comes from CREDENTIALS_KEY; without it we derive one from JWT_SECRET so
 * the feature works out of the box. Set CREDENTIALS_KEY in production and never
 * change it afterwards — rotating the key (or JWT_SECRET when it is the fallback)
 * makes every stored password unreadable.
 */
const key = createHash('sha256')
  .update(`cleanship-credentials:${env.credentialsKey}`)
  .digest();

export function encryptSecret(plain: string): string {
  if (!plain) return '';
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), enc.toString('base64')].join(':');
}

export function decryptSecret(stored: string): string {
  if (!stored) return '';
  const [version, iv, tag, data] = stored.split(':');
  if (version !== 'v1' || !iv || !tag || data === undefined) throw new Error('Unrecognised secret format');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}
