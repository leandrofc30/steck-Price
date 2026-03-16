-- ============================================
-- Anexos de tarefa: aprovação e versionamento
-- Execute no SQL Editor do Supabase
-- ============================================

-- Colunas em task_attachments
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'task_attachments' AND column_name = 'approval_status') THEN
    ALTER TABLE public.task_attachments ADD COLUMN approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'task_attachments' AND column_name = 'version_number') THEN
    ALTER TABLE public.task_attachments ADD COLUMN version_number INTEGER DEFAULT 1;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'task_attachments' AND column_name = 'parent_id') THEN
    ALTER TABLE public.task_attachments ADD COLUMN parent_id UUID REFERENCES public.task_attachments(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'task_attachments' AND column_name = 'is_latest') THEN
    ALTER TABLE public.task_attachments ADD COLUMN is_latest BOOLEAN DEFAULT true;
  END IF;
END $$;

-- Atualizar registros existentes
UPDATE public.task_attachments SET approval_status = 'approved' WHERE approval_status IS NULL;
UPDATE public.task_attachments SET version_number = 1 WHERE version_number IS NULL;
UPDATE public.task_attachments SET is_latest = true WHERE is_latest IS NULL;
