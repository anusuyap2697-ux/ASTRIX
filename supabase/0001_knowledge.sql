-- Apply only to the dedicated SEVA AI Supabase project after authorization.
begin;
create extension if not exists vector with schema extensions;
create table public.seva_faq (
 topic text primary key check (topic in ('KB-01','KB-02')),
 title text not null check (char_length(title) between 1 and 160),
 answer text not null check (char_length(answer) between 1 and 1200),
 embedding extensions.vector(1536) not null,
 approved boolean not null default false
);
alter table public.seva_faq enable row level security;
revoke all on public.seva_faq from public, anon, authenticated;
grant select,insert,update on public.seva_faq to service_role;
create function public.seva_match_faq(requested_topic text, query_embedding extensions.vector(1536))
returns table (topic text, title text, answer text, similarity double precision)
language sql stable security invoker set search_path = ''
as $$
 select f.topic, f.title, f.answer,
  1 - (f.embedding operator(extensions.<=>) query_embedding) as similarity
 from public.seva_faq as f
 where f.approved and f.topic = requested_topic and (f.embedding operator(extensions.<=>) query_embedding) <= 0.28
 order by similarity desc limit 1;
$$;
revoke execute on function public.seva_match_faq(text, extensions.vector) from public,anon,authenticated;
grant execute on function public.seva_match_faq(text, extensions.vector) to service_role;
commit;
