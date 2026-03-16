-- CRIAR TABELA task_notifications (SE NÃO EXISTIR)
-- Execute este script no SQL Editor do Supabase para corrigir o erro "net::ERR_ABORTED" se a tabela não existir

CREATE TABLE IF NOT EXISTS public.task_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'mention', 'assignment', 'status_change', 'comment', 'deadline'
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.task_notifications ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso (Cada usuário vê apenas as suas)
CREATE POLICY "task_notifications_select" ON public.task_notifications
    FOR SELECT TO authenticated
    USING (user_id = auth.uid());

CREATE POLICY "task_notifications_update" ON public.task_notifications
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid());

-- Permitir que o sistema (ou triggers) insira notificações
-- Como triggers rodam como SECURITY DEFINER ou superuser, ok.
-- Se for via client, precisamos de uma policy de insert, mas geralmente notificações são geradas pelo backend/trigger.
-- Para garantir:
CREATE POLICY "task_notifications_insert_self" ON public.task_notifications
    FOR INSERT TO authenticated
    WITH CHECK (true); -- Permitir criar, pois pode ser útil em alguns casos
