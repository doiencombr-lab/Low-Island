-- Rode uma vez no SQL Editor do Supabase.
-- Permite que quem tem o código da ficha altere SOMENTE
-- Itens, Espaços de itens restantes e Anotações.
create or replace function public.salvar_inventario(p_code text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  atual jsonb;
  novo jsonb;
  t record;
  n integer;
begin
  -- O próprio abrir_ficha valida o código.
  atual := public.abrir_ficha(p_code)::jsonb;
  if atual is null then return false; end if;

  novo := atual || jsonb_build_object(
    'itens',   left(coalesce(p_data->>'itens', ''), 5000),
    'espacos', left(coalesce(p_data->>'espacos', ''), 200),
    'notas',   left(coalesce(p_data->>'notas', ''), 10000));
  -- Fichas no formato antigo guardam os itens em "inv".
  if atual->>'v' is distinct from '2' then
    novo := novo || jsonb_build_object('inv', novo->>'itens');
  end if;

  -- Procura a tabela das fichas (nome com "ficha" e coluna "data").
  for t in
    select c.table_schema s, c.table_name tb, c.udt_name tipo
    from information_schema.columns c
    where c.column_name = 'data' and c.table_name ilike '%ficha%'
      and c.udt_name in ('json', 'jsonb', 'text')
  loop
    execute format('update %I.%I set data = $1::text::%s where data::jsonb = $2',
                   t.s, t.tb, t.tipo) using novo, atual;
    get diagnostics n = row_count;
    if n > 1 then raise exception 'Mais de uma ficha idêntica; nada foi salvo.'; end if;
    if n = 1 then return true; end if;
  end loop;

  raise exception 'Tabela das fichas não encontrada.';
end $$;
revoke all on function public.salvar_inventario(text, jsonb) from public, anon;
grant execute on function public.salvar_inventario(text, jsonb) to authenticated;
