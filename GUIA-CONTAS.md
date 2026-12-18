# Painel de métricas — como ligar (passo a passo)

Pasta: `C:\canais\breu-dos-casos\metricas`

O fluxo: a cada 15 min, o robô no GitHub lê as redes e grava no banco Supabase. O site na Vercel mostra os números e se atualiza sozinho.

**O que vai para a nuvem:**
- **GitHub:** só o código, num repositório público.
- **Supabase:** os números e os tokens das redes. Os tokens ficam numa tabela que só o robô lê.
- **Vercel:** o site. Para ver os números é preciso entrar com o seu e-mail.
- **Anthropic:** nada.

**Regras:**
- Senha, código e CAPTCHA são sempre com você.
- Chave secreta e token **nunca** vão no chat. Eles vão no arquivo `.env`, que só existe no seu PC, ou nos Secrets do GitHub.

---

## 1. Supabase (banco) — ~10 min
1. Entre em supabase.com e crie a conta.
2. Crie o projeto:
   - **New project** → nome `breu-metricas`
   - Region **South America (São Paulo)**
   - Database password: clique em *Generate* e guarde no seu gerenciador de senhas.
3. Rode o script do banco:
   - **SQL Editor** → **New query**.
   - Cole o conteúdo de `supabase\schema.sql` e clique em **Run**. Deve aparecer "Success".
4. Feche o cadastro para estranhos:
   - **Authentication → Sign In / Providers**: deixe **Email** ligado e **desligue "Allow new users to sign up"**.
   - **Authentication → Users → Invite user**: convide o seu e-mail. Só você vai entrar.
5. Copie as chaves em **Project Settings → API Keys**:
   - **Project URL** e **Publishable key**: cole no arquivo `site\config.js`. Essa chave é pública por natureza.
   - **Secret key**: copie `.env.exemplo` para `.env` e cole em `SUPABASE_SERVICE_KEY=`. A `SUPABASE_URL` também vai no `.env`.

## 2. GitHub (robô) — ~5 min
1. Crie a conta em github.com, se ainda não tiver.
2. Crie um repositório novo:
   - **New repository** → nome `breu-metricas`
   - **Public**: em repositório público o robô roda de graça a cada 15 min.
   - Não marque README.
3. O Claude faz o `git init` e o commit. No primeiro `git push` abre uma janela de login do GitHub: entre você.
4. Cadastre os segredos em **Settings → Secrets and variables → Actions → New repository secret**:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`, com a mesma secret key do `.env`.
5. Em **Actions**, se aparecer, clique em *I understand… enable*.

## 3. Vercel (site) — ~3 min
1. O Claude publica a pasta `site` com `vercel deploy --prod`, na mesma conta do seu portfólio.
2. No Supabase, em **Authentication → URL Configuration**:
   - Em **Site URL**, coloque o endereço do site.
   - Adicione o mesmo endereço em **Redirect URLs**.
3. Coloque o endereço também no `.env`, em `SITE_URL=`.
4. Abra o site e digite o seu e-mail. Chega um link de acesso. Abra o link **no mesmo aparelho**.

## 4. Cadastrar os vídeos (Claude roda)
Este comando lê as pastas `videos\NNN-*`, com o roteiro e os links, e importa os números que já foram anotados à mão:
```powershell
C:\canais\.venv\Scripts\python.exe C:\canais\breu-dos-casos\metricas\coletor\sincronizar_videos.py
```
Rode de novo sempre que houver vídeo novo. O robô também descobre os posts sozinho pela legenda.

## 5. YouTube — ~15 min
1. Em console.cloud.google.com, crie o projeto **Breu Metricas**.
2. Em **APIs e serviços → Biblioteca**, ative a **YouTube Data API v3** e a **YouTube Analytics API**.
3. Configure a **Tela de consentimento OAuth**:
   - Tipo **Externo**, nome "Breu Metricas", com o seu e-mail.
   - Em **Branding**, preencha a página inicial (o endereço do site) e a política de privacidade (`/privacidade.html` do site). Sem isso o Google não deixa publicar.
   - Depois clique em **Publicar app** (status "Em produção"). Se o app ficar em "Teste", o acesso vence a cada 7 dias.
4. Crie a credencial em **Credenciais → Criar credenciais → ID do cliente OAuth**:
   - Tipo **App para computador**.
   - Copie o ID e a chave secreta para o `.env` (`GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`).
5. Rode o comando abaixo:
   ```powershell
   C:\canais\.venv\Scripts\python.exe C:\canais\breu-dos-casos\metricas\coletor\autorizar_youtube.py
   ```
   O navegador abre. Escolha a conta do canal **Breu dos Casos**.
   - Se o Google avisar "app não verificado": clique em *Avançado → Acessar*. O app é seu e só lê.
   - Depois clique em **Permitir**.

## 6. Instagram — ~15 min
Situação em 18/12/2026: o app "Breu Metricas" já existe na Meta. Falta o portfólio, que a Meta não deixa criar com uma conta do Facebook recém-criada.
1. Em developers.facebook.com, abra **Meus apps → Breu Metricas → Casos de uso → Personalizar → Configuração da API com login unificado**.
2. Crie o **portfólio empresarial** "Breu dos Casos" e ligue ao app. Se pedir CNPJ, documento ou cartão, pare.
3. Em **Configure your app**, crie uma configuração:
   - Adicione a permissão **instagram_manage_insights** (sem ela não vêm visualizações nem retenção).
   - Tire as de anúncios e de publicar, se a Meta deixar. A de mensagens é obrigatória pela Meta; o robô não usa.
4. Em **Gerar tokens de acesso**, adicione o @breu.dos.casos e aceite o convite no Instagram (Configurações → Apps e sites → Convites para testar). Depois clique em **Gerar token** e copie.
5. Rode o comando abaixo. Com `--copiado`, ele lê o token que você acabou de copiar e limpa a área de transferência.
   ```powershell
   C:\canais\.venv\Scripts\python.exe C:\canais\breu-dos-casos\metricas\coletor\autorizar_instagram.py --copiado
   ```
   Se o token tiver vencimento, o robô avisa 10 dias antes; aí é só repetir os passos 4 e 5.

## 7. TikTok — quando quiser (a aprovação leva alguns dias)
1. Em developers.tiktok.com, vá em **Manage apps → Connect an app**.
2. Adicione **Login Kit** com os escopos `user.info.basic`, `user.info.stats` e `video.list`.
3. Em **Redirect URI**, coloque `SITE_URL/tiktok.html` (por exemplo, `https://breu-metricas.vercel.app/tiktok.html`).
4. Para testar na hora, use o modo **Sandbox** e adicione @breu.dos.casos como *target user*.
5. Coloque `TIKTOK_CLIENT_KEY` e `TIKTOK_CLIENT_SECRET` no `.env` e rode o comando abaixo. Copie o código que a página mostrar e cole no terminal.
   ```powershell
   C:\canais\.venv\Scripts\python.exe C:\canais\breu-dos-casos\metricas\coletor\autorizar_tiktok.py
   ```
6. Até lá, digite os números do TikTok no próprio painel, em **✍ Lançar números à mão**.

## 8. Conferir
1. No GitHub, vá em **Actions → coletar-metricas → Run workflow**. Em ~1 min o site mostra **"Última coleta: dd/mm hh:mm"**.
2. Depois disso, ele roda sozinho a cada 15 min, mesmo com o PC desligado.
3. Se der erro numa rede, aparece uma linha vermelha no topo do site e o GitHub manda um e-mail.

## Problemas comuns
| Sinal | O que fazer |
|---|---|
| "YouTube: ERRO … invalid_grant" | O app do Google ficou em "Teste": publique o app e rode `autorizar_youtube.py` de novo. |
| "Instagram: ERRO … token" | Gere um token novo no painel da Meta e rode `autorizar_instagram.py`. |
| "Última coleta" parada há horas | Veja em GitHub → Actions se o workflow foi desativado (60 dias sem commit). O robô faz um commit automático a cada ~50 dias para evitar isso. |
| A retenção do YouTube não aparece | É normal nas primeiras 24–48 h: o YouTube só entrega a curva depois. |
