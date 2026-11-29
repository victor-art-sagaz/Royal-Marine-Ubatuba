-- ============================================================================
-- Mural: e-mail de denúncia saindo pelo domínio da Royal Marine (Resend)
--
-- Rode SÓ DEPOIS que o domínio avisos.royalmarineubatuba.com.br aparecer como
-- "Verified" no painel do Resend. Antes disso, o Resend recusa o envio.
--
-- Passo A (uma vez só): guardar a chave do Resend no cofre (Vault) do Supabase.
--   Em um New query separado, rode a linha abaixo trocando COLE_A_CHAVE_AQUI
--   pela chave que começa com re_ (não mande a chave para ninguém):
--
--   select vault.create_secret('COLE_A_CHAVE_AQUI', 'resend_key');
--
--   Se aparecer erro dizendo que 'resend_key' já existe, use esta no lugar:
--   select vault.update_secret((select id from vault.secrets where name = 'resend_key'), 'COLE_A_CHAVE_AQUI');
--
-- Passo B: rode este arquivo inteiro (New query → colar → Run).
-- ============================================================================

create or replace function public.avisar_equipe(post uuid)
returns void
language plpgsql security definer set search_path = public, auth, vault, net
as $$
declare
  chave text;
  destinos text[];
  p record;
  corpo text;
begin
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'resend_key';
  if chave is null then
    return;
  end if;

  select array_agg(a.email) into destinos from public.admins a;
  if destinos is null then
    return;
  end if;

  select po.nickname, po.place, po.caption, po.created_at,
         u.email as email_conta, pf.telefone, pf.tipo_embarcacao, pf.nome_embarcacao
    into p
    from public.posts po
    left join auth.users u on u.id = po.user_id
    left join public.perfis pf on pf.user_id = po.user_id
   where po.id = post;

  corpo := format(
    E'Uma publicacao recebeu 3 denuncias e foi escondida do feed.\n\nAutor: %s\nE-mail da conta: %s\nTelefone: %s\nEmbarcacao: %s (%s)\nLocal: %s\nLegenda: %s\nPublicada em: %s\nID: %s\n\nRevise na aba Mural do app: restaure ou apague a publicacao.',
    coalesce(p.nickname, '-'),
    coalesce(p.email_conta, '-'),
    coalesce(p.telefone, '-'),
    coalesce(p.nome_embarcacao, '-'),
    coalesce(p.tipo_embarcacao, '-'),
    coalesce(p.place, '-'),
    coalesce(p.caption, '-'),
    to_char(p.created_at at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
    post
  );

  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || chave, 'Content-Type', 'application/json'),
    body := jsonb_build_object(
      'from', 'Royal Marine <mural@avisos.royalmarineubatuba.com.br>',
      'to', to_jsonb(destinos),
      'subject', 'Denuncia no Mural: publicacao escondida',
      'text', corpo
    )
  );
end;
$$;
revoke all on function public.avisar_equipe(uuid) from anon, authenticated;
