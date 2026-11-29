-- ============================================================================
-- Mural: fotos de perfil apagadas junto com a conta
-- Rode este arquivo inteiro no SQL Editor do Supabase (New query → colar → Run).
-- Pode rodar mais de uma vez sem problema.
-- ============================================================================

-- 1) Cada pessoa pode ver (listar) só a própria pasta de fotos de perfil.
--    O app usa isso para apagar a foto antiga quando a pessoa troca a foto
--    e para apagar tudo quando ela apaga a conta.
drop policy if exists "listar a propria pasta de avatares" on storage.objects;
create policy "listar a propria pasta de avatares" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2) Limpeza diária (23:59): agora também apaga as fotos de perfil
--    das contas que ficaram 30 dias sem entrar.
create or replace function public.limpeza_diaria()
returns void
language plpgsql security definer set search_path = public
as $$
declare
  endereco text;
  chave text;
  arquivos jsonb;
begin
  delete from public.reports;
  delete from public.posts;

  select decrypted_secret into endereco from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'service_role_key';

  if endereco is not null and chave is not null then
    -- Fotos do Mural
    perform net.http_post(
      url := rtrim(endereco, '/') || '/storage/v1/bucket/fotos/empty',
      headers := jsonb_build_object('Authorization', 'Bearer ' || chave, 'apikey', chave, 'Content-Type', 'application/json'),
      body := '{}'::jsonb
    );

    -- Fotos de perfil das contas que serão apagadas
    select jsonb_agg(o.name) into arquivos
      from storage.objects o
     where o.bucket_id = 'avatares'
       and (storage.foldername(o.name))[1] in (
         select u.id::text from auth.users u
          where coalesce(u.last_sign_in_at, u.created_at) < now() - interval '30 days'
       );

    if arquivos is not null then
      perform net.http_delete(
        url := rtrim(endereco, '/') || '/storage/v1/object/avatares',
        headers := jsonb_build_object('Authorization', 'Bearer ' || chave, 'apikey', chave, 'Content-Type', 'application/json'),
        body := jsonb_build_object('prefixes', arquivos)
      );
    end if;
  end if;

  -- Contas sem entrar há 30 dias são apagadas (guardamos o mínimo possível)
  delete from auth.users where coalesce(last_sign_in_at, created_at) < now() - interval '30 days';
end;
$$;
revoke all on function public.limpeza_diaria() from anon, authenticated;
