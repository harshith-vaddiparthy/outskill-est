CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  studio_name text NOT NULL DEFAULT 'My Studio',
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Studios read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Studios create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Studios update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  website text NOT NULL DEFAULT '',
  industry text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','past')),
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX clients_user_id_idx ON public.clients (user_id, created_at DESC);

CREATE TABLE public.contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contacts_user_id_idx ON public.contacts (user_id);
CREATE INDEX contacts_client_id_idx ON public.contacts (client_id);

CREATE TABLE public.deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title text NOT NULL,
  value numeric(12,2) NOT NULL DEFAULT 0 CHECK (value >= 0),
  stage text NOT NULL DEFAULT 'new' CHECK (stage IN ('new','contacted','proposal','won','lost')),
  expected_close_date date,
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX deals_user_id_idx ON public.deals (user_id, created_at DESC);
CREATE INDEX deals_client_id_idx ON public.deals (client_id);

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','in_review','done')),
  start_date date,
  deadline date,
  budget numeric(12,2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX projects_user_id_idx ON public.projects (user_id, created_at DESC);
CREATE INDEX projects_client_id_idx ON public.projects (client_id);

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  number text NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  issue_date date NOT NULL DEFAULT current_date,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid')),
  paid_at date,
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX invoices_user_id_idx ON public.invoices (user_id, issue_date DESC);
CREATE INDEX invoices_client_id_idx ON public.invoices (client_id);
CREATE INDEX invoices_project_id_idx ON public.invoices (project_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.clients, public.contacts, public.deals, public.projects, public.invoices TO authenticated;
GRANT ALL ON public.clients, public.contacts, public.deals, public.projects, public.invoices TO service_role;

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Studios manage own clients" ON public.clients FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Studios manage own contacts" ON public.contacts FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id));
CREATE POLICY "Studios manage own deals" ON public.deals FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id));
CREATE POLICY "Studios manage own projects" ON public.projects FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id));
CREATE POLICY "Studios manage own invoices" ON public.invoices FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id)
    AND (project_id IS NULL OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id))
  );

CREATE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, studio_name)
  VALUES (NEW.id, COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'studio_name'), ''), 'My Studio'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE FUNCTION public.dashboard_stats(p_today date) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'active_clients', (SELECT count(*) FROM clients WHERE status = 'active'),
    'open_deals_count', (SELECT count(*) FROM deals WHERE stage IN ('new','contacted','proposal')),
    'open_deals_value', (SELECT COALESCE(sum(value), 0) FROM deals WHERE stage IN ('new','contacted','proposal')),
    'projects_in_progress', (SELECT count(*) FROM projects WHERE status = 'in_progress'),
    'unpaid_total', (SELECT COALESCE(sum(amount), 0) FROM invoices WHERE status = 'sent'),
    'overdue_count', (SELECT count(*) FROM invoices WHERE status = 'sent' AND due_date < p_today),
    'monthly', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'invoiced', inv, 'paid', pd) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT m::date AS m,
          (SELECT COALESCE(sum(amount), 0) FROM invoices i WHERE i.status <> 'draft' AND date_trunc('month', i.issue_date) = m) AS inv,
          (SELECT COALESCE(sum(amount), 0) FROM invoices i WHERE i.status = 'paid' AND date_trunc('month', COALESCE(i.paid_at, i.issue_date)) = m) AS pd
        FROM generate_series(date_trunc('month', p_today) - interval '5 months', date_trunc('month', p_today), interval '1 month') AS m
      ) s
    )
  );
$$;
REVOKE EXECUTE ON FUNCTION public.dashboard_stats(date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.dashboard_stats(date) TO authenticated, service_role;