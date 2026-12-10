-- Staged setup for a new private, append-only namespace.
-- Review and test in a separate Supabase project before applying to production.
-- Does not alter the existing second_brain_sync table or audio bucket.
begin;
create table public.synapse_audio_revisions (
  user_id uuid not null references auth.users(id),
  bubble_id text not null check (bubble_id ~ '^(centre|node:[A-Za-z0-9_-]{1,120})$'),
  revision integer not null check (revision > 0),
  profile jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id,bubble_id,revision),
  check (jsonb_typeof(profile) = 'object' and profile ? 'mode' and profile ? 'volume'
    and profile->>'mode' in ('auto','off','file')
    and jsonb_typeof(profile->'volume') = 'number'
    and (profile->>'volume')::numeric between 0 and 1
    and (profile->>'mode' <> 'file' or (
      profile ?& array['sha256','size','name','mime']
      and jsonb_typeof(profile->'size') = 'number'
      and (profile->>'size')::numeric between 1 and 31457280
      and profile->>'sha256' ~ '^[0-9a-f]{64}$'
      and length(profile->>'name') between 1 and 255
      and profile->>'mime' ~ '^(audio/[A-Za-z0-9.+_-]+|application/octet-stream)$'
    )))
);
alter table public.synapse_audio_revisions enable row level security;
revoke all on public.synapse_audio_revisions from public, anon, authenticated;
grant select, insert on public.synapse_audio_revisions to authenticated;
create policy synapse_revision_read_own on public.synapse_audio_revisions
  for select to authenticated
  using (user_id = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
create policy synapse_revision_append_own on public.synapse_audio_revisions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
insert into storage.buckets (id,name,public,file_size_limit)
values ('synapse-private-audio-v1','synapse-private-audio-v1',false,31457280);
create policy synapse_blob_read_own on storage.objects
  for select to authenticated
  using (bucket_id = 'synapse-private-audio-v1'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and array_length(storage.foldername(name),1) = 1
    and storage.filename(name) ~ '^[0-9a-f]{64}$'
    and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
create policy synapse_blob_append_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'synapse-private-audio-v1'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and array_length(storage.foldername(name),1) = 1
    and storage.filename(name) ~ '^[0-9a-f]{64}$'
    and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
commit;
