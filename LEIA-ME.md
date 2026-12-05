# Oficina de Palavras: comentários e Fale conosco no Vercel

O site continua estático, mas agora tem funções no Vercel (pasta `api/`) que gravam em um banco **Postgres**.
Site e API ficam no mesmo endereço, então não precisa configurar CORS.

- **Comentários** (`comentarios.html`): o comentário é **publicado na hora**. Links são bloqueados (anti-spam) e cada visitante pode enviar até 5 por hora.
- **Fale conosco** (página inicial): as mensagens ficam salvas no banco.
- **Moderação** (`/admin.html`): página com senha para **ocultar** (tira do site, mas guarda), **publicar de novo** ou **excluir** comentários e para ler as mensagens.

## Passo a passo (uma vez só)

1. **Banco de dados.** No Vercel, abra o projeto → aba **Storage** → **Create Database** → escolha **Neon (Postgres)** (tem plano gratuito) → conecte ao projeto.
   Isso cria sozinho a variável `DATABASE_URL`.
   *Prefere o Supabase?* Crie o projeto lá, copie a "Connection string" (modo *Transaction pooler*) e cadastre no Vercel uma variável chamada `DATABASE_URL`.
2. **Senha da moderação.** Em **Settings → Environment Variables**, crie `ADMIN_TOKEN` com uma senha longa e difícil (mínimo 12 caracteres).
3. **Publicar de novo.** Suba esta pasta inteira (com `api/`, `lib/`, `package.json` e `vercel.json`) e faça um **Redeploy**. As variáveis só valem depois de um novo deploy.
4. **Pronto.** As tabelas são criadas automaticamente no primeiro acesso.
   Para moderar, abra `https://SEU-SITE.vercel.app/admin.html` e digite o `ADMIN_TOKEN`.

> A pasta que você envia ao Vercel precisa ser a raiz do projeto, aquela onde estão `index.html`, `api/` e `package.json`.

## Voltar a exigir aprovação

Se um dia quiser que os comentários só apareçam depois de aprovados, crie no Vercel a variável
`APROVACAO_MANUAL` com o valor `sim` e faça um Redeploy. Eles passam a cair na aba **Pendentes** do `/admin.html`.
Para voltar a publicar na hora, apague a variável (e novo Redeploy).

## Teste rápido

Abra `https://SEU-SITE.vercel.app/api/comentarios`. Deve aparecer `[]` (lista vazia). Se aparecer
"Banco de dados não configurado", falta a variável `DATABASE_URL` ou o redeploy.

## Cuidados

- O Vercel já usa HTTPS, o que protege a senha da moderação.
- Os formulários coletam nome e e-mail: informe isso na política de privacidade da escola (LGPD).
- Com a publicação direta, olhe o `/admin.html` de vez em quando e oculte/exclua o que for impróprio ou trouxer dados pessoais de crianças.
- Cada visitante pode enviar até 5 vezes por hora, e há um campo-isca contra robôs. O IP é guardado apenas como código embaralhado (hash), por 24 horas.
- Em computador local, `vercel dev` roda site e funções juntos (precisa de um `.env` com `DATABASE_URL` e `ADMIN_TOKEN`).
