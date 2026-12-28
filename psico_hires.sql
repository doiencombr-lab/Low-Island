-- Rode uma vez no SQL Editor do Supabase.
-- Permite que quem abriu a ficha de Hires LEIA os dados de Psico & sobrevivência.
create or replace function public.ler_psico(p_code text)
returns jsonb language sql security definer set search_path = public as $$
  select data::jsonb from public.privado
  where id = 1
    and encode(sha256(convert_to(upper(trim(p_code)), 'UTF8')), 'hex') = '2817f5fc0983f4c3c71a7164bde46492ca158ee4d718a0816e24e0c4d9a34a14';
$$;
revoke all on function public.ler_psico(text) from public, anon;
grant execute on function public.ler_psico(text) to authenticated;
