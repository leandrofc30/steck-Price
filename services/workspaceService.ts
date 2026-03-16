import { supabase } from './supabase';
import type { Workspace, Department, WorkspaceMember } from '../types';

const STORAGE_KEY = 'steck_current_workspace_id';

/** Lista workspaces em que o usuário é membro */
export async function getMyWorkspaces(): Promise<Workspace[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: members, error: memError } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id);

  if (memError || !members?.length) return [];

  const ids = members.map((m) => m.workspace_id);
  const { data: workspaces, error } = await supabase
    .from('workspaces')
    .select('*')
    .in('id', ids)
    .order('name');

  if (error) return [];
  return (workspaces ?? []) as Workspace[];
}

/** Lista membros do usuário (com role) para escolher workspace ativo */
export async function getMyWorkspaceMemberships(): Promise<WorkspaceMember[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('user_id', user.id);

  if (error) return [];
  return (data ?? []) as WorkspaceMember[];
}

/** Departamentos de um workspace */
export async function getDepartmentsByWorkspace(workspaceId: string): Promise<Department[]> {
  const { data, error } = await supabase
    .from('departments')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('name');

  if (error) return [];
  return (data ?? []) as Department[];
}

/** Persiste o workspace ativo no localStorage */
export function setCurrentWorkspaceId(workspaceId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, workspaceId);
  } catch {
    // ignore
  }
}

/** Lê o workspace ativo do localStorage */
export function getCurrentWorkspaceId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
