import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
} from 'lucide-react';
import { fetchCredentialPassword, useCredentials, useDeleteCredential, useRefreshCredentials } from '@/api/credentials';
import { useTelecallers } from '@/api/users';
import { apiError } from '@/api/client';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/Button';
import { EmptyState, Spinner } from '@/components/ui/Misc';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import { CredentialFormModal } from '@/features/credentials/CredentialFormModal';
import type { Credential, CredentialActivity } from '@/types';

/** A revealed password hides itself again after this long. */
const REVEAL_MS = 30_000;

const ACTION_LABEL: Record<CredentialActivity['action'], string> = {
  created: 'added this login',
  updated: 'edited the details',
  password_changed: 'changed the password',
  revealed: 'viewed the password',
};

/** Small monochrome "G" — enough to recognise Google without shipping its logo. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" fill="currentColor">
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.5-1.68 4.4-5.35 4.4a5.9 5.9 0 0 1 0-11.8c1.84 0 3.07.78 3.77 1.45l2.57-2.48A9.3 9.3 0 0 0 12 2.7a9.3 9.3 0 1 0 0 18.6c5.37 0 8.93-3.77 8.93-9.09 0-.61-.07-1.08-.16-1.55z" />
    </svg>
  );
}

function withScheme(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    toast.error('Copy failed — your browser blocked clipboard access');
  }
}

function CredentialCard({ cred, isAdmin, onEdit }: { cred: Credential; isAdmin: boolean; onEdit: () => void }) {
  const del = useDeleteCredential();
  const refresh = useRefreshCredentials();
  const [password, setPassword] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showLog, setShowLog] = useState(false);

  // Don't leave a password on screen.
  useEffect(() => {
    if (password === null) return;
    const t = window.setTimeout(() => setPassword(null), REVEAL_MS);
    return () => window.clearTimeout(t);
  }, [password]);

  async function getPassword(): Promise<string | null> {
    setLoading(true);
    try {
      const pw = await fetchCredentialPassword(cred._id);
      refresh(); // the reveal was logged
      return pw;
    } catch (err) {
      toast.error(apiError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function toggleReveal() {
    if (password !== null) return setPassword(null);
    const pw = await getPassword();
    if (pw !== null) setPassword(pw);
  }

  async function copyPassword() {
    const pw = password ?? (await getPassword());
    if (pw) copy(pw, 'Password');
  }

  function remove() {
    if (!confirm(`Delete the ${cred.platform} login? The saved password is lost for good.`)) return;
    del.mutate(cred._id, { onError: (err) => toast.error(apiError(err)) });
  }

  const iconBtn =
    'tap flex items-center justify-center rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200';

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-2">
        <span className="rounded-lg bg-brand-50 p-2 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
          <KeyRound size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-slate-800 dark:text-slate-100">{cred.platform}</h3>
          {cred.googleSignIn && (
            <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
              <GoogleMark />
              {cred.passwordSignIn ? 'Google or password' : 'Google sign-in only'}
            </span>
          )}
          {cred.url && (
            <a
              href={withScheme(cred.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1 truncate text-xs text-brand-600 hover:underline dark:text-brand-400"
            >
              <span className="truncate">{cred.url.replace(/^https?:\/\//i, '')}</span>
              <ExternalLink size={11} className="shrink-0" />
            </a>
          )}
        </div>
        <button aria-label={`Edit ${cred.platform}`} className={iconBtn} onClick={onEdit}>
          <Pencil size={15} />
        </button>
        {isAdmin && (
          <button aria-label={`Delete ${cred.platform}`} className={`${iconBtn} hover:text-rose-600`} onClick={remove}>
            <Trash2 size={15} />
          </button>
        )}
      </div>

      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex items-center gap-2">
          <dt className="w-20 shrink-0 text-xs text-slate-500 dark:text-slate-400">
            {cred.passwordSignIn ? 'Username' : 'Google'}
          </dt>
          <dd className="min-w-0 flex-1 truncate font-mono text-slate-800 dark:text-slate-100">
            {cred.username || <span className="font-sans text-slate-400">—</span>}
          </dd>
          {cred.username && (
            <button aria-label="Copy username" className={iconBtn} onClick={() => copy(cred.username, 'Username')}>
              <Copy size={14} />
            </button>
          )}
        </div>
        {cred.passwordSignIn && (
          <div className="flex items-center gap-2">
            <dt className="w-20 shrink-0 text-xs text-slate-500 dark:text-slate-400">Password</dt>
            <dd className="min-w-0 flex-1 truncate font-mono text-slate-800 dark:text-slate-100">
              {!cred.hasPassword ? (
                <span className="font-sans text-slate-400">Not set</span>
              ) : password !== null ? (
                password
              ) : (
                '••••••••••'
              )}
            </dd>
            {cred.hasPassword && (
              <>
                <button
                  aria-label={password !== null ? 'Hide password' : 'Show password'}
                  className={iconBtn}
                  disabled={loading}
                  onClick={toggleReveal}
                >
                  {password !== null ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button aria-label="Copy password" className={iconBtn} disabled={loading} onClick={copyPassword}>
                  <Copy size={14} />
                </button>
              </>
            )}
          </div>
        )}
      </dl>

      {cred.notes && (
        <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          {cred.notes}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-slate-500 dark:text-slate-400">Managed by</span>
        {cred.managers.length ? (
          cred.managers.map((m) => (
            <span
              key={m._id}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <UserRound size={11} />
              {m.name}
            </span>
          ))
        ) : (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            Nobody assigned
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="truncate">
          {cred.passwordUpdatedAt
            ? `Password changed ${fmtRelative(cred.passwordUpdatedAt)}`
            : `Added ${fmtRelative(cred.createdAt)}`}
        </span>
        {cred.activity.length > 0 && (
          <button
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded px-1 hover:text-slate-700 dark:hover:text-slate-200 md:min-h-0"
            onClick={() => setShowLog((s) => !s)}
            aria-expanded={showLog}
          >
            <History size={13} />
            {showLog ? 'Hide activity' : 'Activity'}
          </button>
        )}
      </div>

      {showLog && (
        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
          {cred.activity.map((a, i) => (
            <li key={i} className="flex gap-2 text-slate-600 dark:text-slate-300">
              <span className="w-32 shrink-0 tabular-nums text-slate-400">{fmtDateTime(a.at)}</span>
              <span className="min-w-0">
                <span className="font-medium">{a.byName || 'Someone'}</span> {ACTION_LABEL[a.action]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CredentialsPage() {
  const isAdmin = useAuthStore((s) => s.user?.role) === 'superadmin';
  const [term, setTerm] = useState('');
  const search = useDebouncedValue(term, 300);
  const [manager, setManager] = useState('');
  const [form, setForm] = useState<{ editing: Credential | null } | null>(null);

  const { data, isLoading } = useCredentials({ search, manager: isAdmin ? manager : '', limit: 200 });
  const { data: people } = useTelecallers({ limit: 200 }, { enabled: isAdmin });
  const creds = data?.data ?? [];
  const filtered = Boolean(search || manager);

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-[1.75rem]">Logins</h1>
          <p className="hidden text-sm text-slate-500 dark:text-slate-400 sm:block">
            {isAdmin
              ? 'Every platform account the team uses, who manages it, and who has viewed the password.'
              : 'Platform accounts you manage.'}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setForm({ editing: null })}>
            <Plus size={16} /> Add login
          </Button>
        )}
      </div>

      <div className="space-y-2 md:flex md:items-center md:gap-2 md:space-y-0">
        <div className="relative md:flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={15}
            aria-hidden
          />
          <input
            aria-label="Search logins"
            type="search"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-brand-500/25 md:min-h-0"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search platform, username, notes…"
          />
        </div>
        {isAdmin && (
          <select
            aria-label="Filter by manager"
            className="min-h-11 w-full truncate rounded-lg border border-slate-300 bg-white py-2 pl-2 pr-7 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 md:min-h-0 md:w-48 md:pr-2"
            value={manager}
            onChange={(e) => setManager(e.target.value)}
          >
            <option value="">Any manager</option>
            <option value="none">Nobody assigned</option>
            {people?.data.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {isLoading && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <Spinner />
        </div>
      ) : !creds.length ? (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <EmptyState
            title={filtered ? 'Nothing matches that' : 'No logins yet'}
            hint={
              filtered
                ? 'Try clearing the search or filter.'
                : isAdmin
                  ? 'Add the platform accounts your team uses and pick who manages each one.'
                  : 'Logins your admin assigns to you will show up here.'
            }
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {creds.map((c) => (
            <CredentialCard key={c._id} cred={c} isAdmin={isAdmin} onEdit={() => setForm({ editing: c })} />
          ))}
        </div>
      )}

      {form && (
        <CredentialFormModal
          editing={form.editing}
          people={people?.data ?? []}
          isAdmin={isAdmin}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
