CREATE TABLE public.indexnow_urls (
  url text PRIMARY KEY,
  kind text NOT NULL DEFAULT 'page',
  content_hash text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_submitted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.indexnow_urls TO authenticated;
GRANT ALL ON public.indexnow_urls TO service_role;
ALTER TABLE public.indexnow_urls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read indexnow urls" ON public.indexnow_urls
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.indexnow_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  trigger text NOT NULL DEFAULT 'schedule',
  mode text NOT NULL DEFAULT 'diff',
  dry_run boolean NOT NULL DEFAULT false,
  success boolean NOT NULL DEFAULT false,
  added integer NOT NULL DEFAULT 0,
  updated integer NOT NULL DEFAULT 0,
  removed integer NOT NULL DEFAULT 0,
  unchanged integer NOT NULL DEFAULT 0,
  urls_count integer NOT NULL DEFAULT 0,
  urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  http_status integer,
  attempts integer NOT NULL DEFAULT 0,
  error text
);
CREATE INDEX indexnow_submissions_created_at_idx ON public.indexnow_submissions (created_at DESC);
GRANT SELECT ON public.indexnow_submissions TO authenticated;
GRANT ALL ON public.indexnow_submissions TO service_role;
ALTER TABLE public.indexnow_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read indexnow submissions" ON public.indexnow_submissions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));