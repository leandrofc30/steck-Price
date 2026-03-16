export enum Page {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  TASKS = 'TASKS',
  MASTER_DATA = 'MASTER_DATA',
  COMPETITORS = 'COMPETITORS',
  MARKET_LOGS = 'MARKET_LOGS',
  MARKET_REPORTS = 'MARKET_REPORTS',
  MARKET_CONFIG = 'MARKET_CONFIG',
  USERS = 'USERS',
  SETTINGS = 'SETTINGS',
  CREATE_TASK = 'CREATE_TASK',
  DRIVE = 'DRIVE',
  URL_SHORTENER = 'URL_SHORTENER',
}

export enum Role {
  SUPER_ADMIN = 'Super Admin',
  ADMIN = 'Admin',
  GESTOR = 'Gestor Steck',
  MEMBRO = 'Membro Steck',
  PARCEIRO = 'Parceiro Steck',
}

export interface RolePermissions {
  [Role.ADMIN]: Record<Page, boolean>;
  [Role.GESTOR]: Record<Page, boolean>;
  [Role.MEMBRO]: Record<Page, boolean>;
  [Role.PARCEIRO]: Record<Page, boolean>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  status: 'Ativo' | 'Inativo';
}

export interface Task {
  id: string;
  title: string;
  department: string;
  priority: 'Alta' | 'Média' | 'Baixa' | 'Crítica';
  status: 'Pendente' | 'Em Andamento' | 'Concluída';
  date: string;
  displayDate?: string;
  assignee: string[];
  observation?: string;
  progress: number;
  checklist: {
    completed: number;
    total: number;
  };
}

export interface Product {
  sku: string;
  name: string;
  price: number;
  category: string;
  status: 'Ativo' | 'Inativo';
  image: string;
  url: string;
  price_andra?: number;
  price_santil?: number;
  url_andra?: string;
  url_santil?: string;
  market_recommendation?: string;
  market_insight?: string;
}

export interface FileItem {
  id: string;
  name: string;
  type: 'pdf' | 'image' | 'xlsx' | 'doc' | 'video';
  size: string;
  date: string;
  category: string;
  subCategory?: string; // New field for better grouping
  url: string;
  thumbnail?: string;
  metadata?: string; // e.g. "1920x1080" for images or "12 pages" for PDFs
  storage_path?: string;
  parent_id?: string;
  version_number?: number;
  is_latest?: boolean;
  approval_status?: 'pending' | 'approved' | 'rejected';
  feedback?: string;
  approved_at?: string;
  scheduled_deletion_date?: string;
}

// Workspaces (multi-tenant: Steck, Schneider, etc.)
export type WorkspaceRole = 'admin' | 'member' | 'viewer';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  department_ids: string[];
  created_at: string;
  updated_at: string;
}