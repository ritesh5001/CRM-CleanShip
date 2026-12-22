import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import { removeListItem, restoreSnapshots } from '@/lib/queryPatch';
import type { Credential, Paginated } from '@/types';

export interface CredentialQuery {
  search?: string;
  /** A user id, or 'none' for logins nobody manages. */
  manager?: string;
  page?: number;
  limit?: number;
}

export interface CredentialPayload {
  platform: string;
  url?: string;
  username?: string;
  /** Blank on edit keeps the stored password. */
  password?: string;
  clearPassword?: boolean;
  googleSignIn?: boolean;
  passwordSignIn?: boolean;
  notes?: string;
  managers?: string[];
}

export function useCredentials(params: CredentialQuery = {}) {
  return useQuery({
    queryKey: ['credentials', params],
    queryFn: async () => (await api.get<{ success: boolean } & Paginated<Credential>>('/credentials', { params })).data,
  });
}

/** Fetches the password on demand — the server logs every reveal against the user. */
export async function fetchCredentialPassword(id: string): Promise<string> {
  return (await api.get<{ password: string }>(`/credentials/${id}/password`)).data.password;
}

export function useSaveCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: CredentialPayload & { id?: string }) =>
      id
        ? (await api.put<{ credential: Credential }>(`/credentials/${id}`, payload)).data.credential
        : (await api.post<{ credential: Credential }>('/credentials', payload)).data.credential,
    onSettled: () => qc.invalidateQueries({ queryKey: ['credentials'] }),
  });
}

export function useDeleteCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/credentials/${id}`)).data,
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['credentials'] });
      return { snapshots: removeListItem<Credential>(qc, ['credentials'], id) };
    },
    onError: (_e, _v, ctx) => restoreSnapshots(qc, ctx?.snapshots),
    onSettled: () => qc.invalidateQueries({ queryKey: ['credentials'] }),
  });
}

/** After a reveal the activity trail changed — refresh it quietly. */
export function useRefreshCredentials() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['credentials'] });
}
