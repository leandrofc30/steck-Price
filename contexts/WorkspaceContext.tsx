import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getMyWorkspaces,
  getDepartmentsByWorkspace,
  setCurrentWorkspaceId,
  getCurrentWorkspaceId,
} from '../services/workspaceService';
import type { Workspace, Department } from '../types';

interface WorkspaceContextType {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  departments: Department[];
  setCurrentWorkspace: (workspace: Workspace) => void;
  loading: boolean;
  refetch: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType>({
  workspaces: [],
  currentWorkspace: null,
  departments: [],
  setCurrentWorkspace: () => {},
  loading: true,
  refetch: async () => {},
});

export const WorkspaceProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspaceState] = useState<Workspace | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWorkspaces = useCallback(async () => {
    const list = await getMyWorkspaces();
    setWorkspaces(list);
    const savedId = getCurrentWorkspaceId();
    const chosen = list.find((w) => w.id === savedId) ?? list[0] ?? null;
    setCurrentWorkspaceState(chosen);
    if (chosen && chosen.id !== savedId) {
      setCurrentWorkspaceId(chosen.id);
    }
    return list;
  }, []);

  const loadDepartments = useCallback(async (workspaceId: string | null) => {
    if (!workspaceId) {
      setDepartments([]);
      return;
    }
    const deps = await getDepartmentsByWorkspace(workspaceId);
    setDepartments(deps);
  }, []);

  const refetch = useCallback(async () => {
    setLoading(true);
    await fetchWorkspaces();
    setLoading(false);
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (!user) {
      setWorkspaces([]);
      setCurrentWorkspaceState(null);
      setDepartments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchWorkspaces().then((list) => {
      const chosen = list.find((w) => w.id === getCurrentWorkspaceId()) ?? list[0] ?? null;
      setCurrentWorkspaceState(chosen);
      if (chosen) setCurrentWorkspaceId(chosen.id);
      return loadDepartments(chosen?.id ?? null);
    }).finally(() => setLoading(false));
  }, [user?.id, fetchWorkspaces, loadDepartments]);

  useEffect(() => {
    if (!currentWorkspace?.id) {
      setDepartments([]);
      return;
    }
    loadDepartments(currentWorkspace.id);
  }, [currentWorkspace?.id, loadDepartments]);

  const setCurrentWorkspace = useCallback((workspace: Workspace) => {
    setCurrentWorkspaceId(workspace.id);
    setCurrentWorkspaceState(workspace);
    loadDepartments(workspace.id);
  }, [loadDepartments]);

  const value: WorkspaceContextType = {
    workspaces,
    currentWorkspace,
    departments,
    setCurrentWorkspace,
    loading,
    refetch,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => useContext(WorkspaceContext);
