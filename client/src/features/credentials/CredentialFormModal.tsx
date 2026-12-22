import { useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea } from '@/components/ui/Field';
import { Toggle } from '@/components/ui/Misc';
import { useSaveCredential } from '@/api/credentials';
import { apiError } from '@/api/client';
import type { Credential, User } from '@/types';

interface Props {
  onClose: () => void;
  editing?: Credential | null;
  /** Admin only: who can be made a manager. Telecallers can't change managers. */
  people?: User[];
  isAdmin: boolean;
}

/** Add / edit a platform login. Mount it only while open so the fields start from `editing`. */
export function CredentialFormModal({ onClose, editing, people = [], isAdmin }: Props) {
  const save = useSaveCredential();
  const isEdit = Boolean(editing);

  const [platform, setPlatform] = useState(editing?.platform ?? '');
  const [url, setUrl] = useState(editing?.url ?? '');
  const [username, setUsername] = useState(editing?.username ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [googleSignIn, setGoogleSignIn] = useState(editing?.googleSignIn ?? false);
  const [passwordSignIn, setPasswordSignIn] = useState(editing?.passwordSignIn ?? true);
  // Without Google, a password login is the only way in — so it's always on.
  const hasPasswordLogin = !googleSignIn || passwordSignIn;
  const googleOnly = !hasPasswordLogin;
  const [managers, setManagers] = useState<string[]>(editing?.managers.map((m) => m._id) ?? []);

  const toggleManager = (id: string) =>
    setManagers((cur) => (cur.includes(id) ? cur.filter((m) => m !== id) : [...cur, id]));

  async function handleSubmit() {
    if (!platform.trim()) return toast.error('Enter the platform name');
    try {
      await save.mutateAsync({
        id: editing?._id,
        platform,
        url,
        username,
        notes,
        googleSignIn,
        passwordSignIn: hasPasswordLogin,
        // Blank on edit = keep the stored password. Google-only sends none (the server drops it).
        ...(password && hasPasswordLogin ? { password } : {}),
        ...(isAdmin ? { managers } : {}),
      });
      toast.success(isEdit ? 'Login updated' : 'Login saved');
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Edit ${editing!.platform}` : 'Add login'}
      footer={
        <div className="flex gap-2 [&>*]:flex-1 sm:justify-end sm:[&>*]:flex-none">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={save.isPending}>
            {isEdit ? 'Save changes' : 'Save login'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div>
          <Label htmlFor="cred-platform">Platform</Label>
          <Input
            id="cred-platform"
            autoFocus
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="e.g. LinkedIn, Apollo, Gmail"
          />
        </div>
        <div>
          <Label htmlFor="cred-url">Login page URL</Label>
          <Input id="cred-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Optional" />
        </div>
        <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Sign in with Google</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                The account can be opened with a Google account.
              </p>
            </div>
            <Toggle checked={googleSignIn} onChange={setGoogleSignIn} label="Sign in with Google available" />
          </div>
          {googleSignIn && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Also has a password login
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Turn off if the only way in is Google — no password is stored then.
                </p>
              </div>
              <Toggle
                checked={passwordSignIn}
                onChange={setPasswordSignIn}
                label="Password login available"
              />
            </div>
          )}
        </div>
        <div>
          <Label htmlFor="cred-user">{googleOnly ? 'Google account' : 'Username / email'}</Label>
          <Input
            id="cred-user"
            autoComplete="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={googleOnly ? 'name@gmail.com' : ''}
          />
        </div>
        {hasPasswordLogin && (
          <div>
            <Label htmlFor="cred-pass">Password</Label>
            <div className="relative">
              <Input
                id="cred-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEdit && editing!.hasPassword ? 'Leave blank to keep the current password' : ''}
                className="pr-11"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="tap absolute right-1 top-1/2 flex -translate-y-1/2 items-center justify-center rounded p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        )}
        {googleOnly && isEdit && editing!.hasPassword && (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Saving removes the password stored for this login.
          </p>
        )}

        {isAdmin && (
          <div>
            <Label>Managed by</Label>
            {people.length ? (
              <div className="max-h-44 space-y-0.5 overflow-y-auto rounded-lg border border-slate-200 p-1.5 dark:border-slate-700">
                {people.map((p) => (
                  <label
                    key={p._id}
                    className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 md:min-h-0 md:py-1.5"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-brand-600"
                      checked={managers.includes(p._id)}
                      onChange={() => toggleManager(p._id)}
                    />
                    <span className="truncate">{p.name}</span>
                    <span className="ml-auto truncate text-xs text-slate-400">{p.email}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">No users in this workspace yet.</p>
            )}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Managers can see and update this login. Admins can always see every login.
            </p>
          </div>
        )}

        <div>
          <Label htmlFor="cred-notes">Notes</Label>
          <Textarea
            id="cred-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="2FA phone, recovery email, plan, renewal date…"
          />
        </div>
      </div>
    </Modal>
  );
}
