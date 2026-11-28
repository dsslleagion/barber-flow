# BarberFlow

Aplicação de agendamento para barbearia, feita com React, Vite e Supabase.

## Requisitos

- Node.js 20.19+ ou 22.12+
- npm
- Uma conta e um projeto Supabase
- Supabase CLI autenticado para aplicar as migrations

## Instalação

Clone o repositório e instale as dependências:

```powershell
git clone https://github.com/frabdiasquerino-bit/barber-flow.git
cd barber-flow
npm install
```

Se o repositório já estiver no computador, abra o terminal na pasta do projeto e execute `npm install`.

## Configuração do Supabase

### 1. Configurar as variáveis de ambiente

Copie o modelo e abra o arquivo local:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Preencha com a URL do projeto e uma chave pública (publishable ou anon), disponíveis nas configurações de API do Supabase:

```dotenv
VITE_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<CHAVE_PUBLICA>
```

Não use a chave `service_role` em variáveis `VITE_*` nem no frontend. Não compartilhe nem versione `.env.local`.

### 2. Aplicar o esquema do banco

Autentique o Supabase CLI e aplique as migrations:

```powershell
npx supabase login
npm run db:setup
```

`db:setup` lê o `PROJECT_REF` de `VITE_SUPABASE_URL`, vincula o projeto e aplica as migrations de `supabase/migrations/` no banco remoto. Confira se a URL aponta para o projeto correto antes de executar. O CLI pode solicitar a senha do banco; ela não é a chave pública do app.

As migrations criam as tabelas, políticas de acesso e funções usadas pelo sistema. Execute `npm run db:setup` novamente quando uma nova migration for adicionada.

### 3. Criar e gerenciar contas de administrador

O acesso de admin é autenticado pelo Supabase Auth. A primeira conta usa o convite inicial já cadastrado no banco. Depois que houver um administrador, os e-mails podem ser autorizados ou removidos diretamente em **Painel do Barbeiro → Configurações → Administradores autorizados**, sem criar uma migration por pessoa.

Para adicionar outro administrador:

1. No painel, abra **Configurações → Administradores autorizados** e adicione o e-mail. Ele aparecerá como convite pendente.
2. No Supabase, abra **Authentication → Settings** e habilite temporariamente o cadastro de usuários e a confirmação de e-mail, se estiverem desativados.
3. A pessoa convidada abre **Painel do Barbeiro → Criar conta admin**, usa o e-mail autorizado e define uma senha exclusiva com pelo menos 12 caracteres.
4. Após confirmar o endereço pelo e-mail recebido, o banco concede acesso ao painel.
5. Desative novamente o cadastro público de usuários no Supabase.

Uma conta Supabase já existente e confirmada recebe acesso assim que seu e-mail é autorizado. A senha é gerenciada pelo Supabase Auth. O cliente pode agendar sem criar uma conta.

Configure o telefone comercial em **Painel do Barbeiro → Configurações → Telefone WhatsApp**; a navbar lê esse valor da tabela `company_settings` no Supabase. A migration `20261128170000_clear_placeholder_company_phone.sql` remove o telefone fictício inicial sem alterar um número já configurado.

## Executar em desenvolvimento

Com `.env.local` configurado:

```powershell
npm run dev
```

Abra o endereço local mostrado no terminal, normalmente `http://localhost:5173`. Para encerrar o servidor, pressione `Ctrl+C`.

### Login de demonstração local

Durante `npm run dev`, **Painel do Barbeiro** também aceita `admin@admin` com a senha `barbershop`. Esse login é apenas para desenvolvimento e não existe em builds de produção. Ele não autentica no Supabase, mas os dados e operações das telas do painel ainda dependem do banco.

## Build e verificações

```powershell
npm run build
npx tsc --noEmit -p tsconfig.app.json
npm run lint
```

Para testar localmente o build de produção:

```powershell
npm run preview
```

## Publicar no Render

O arquivo `render.yaml` configura o projeto como um **Static Site**. No Render:

1. Selecione **New → Blueprint** e conecte este repositório.
2. Informe `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` quando solicitado. Use a URL do projeto e a chave pública (publishable ou anon) do Supabase; nunca use a chave `service_role`.
3. Crie o serviço e aguarde o build e o deploy.

O Blueprint instala dependências com `npm ci`, executa `npm run build`, publica `dist/` e redireciona rotas da aplicação para `index.html`. A versão do Node usada pelo Render é definida em `.node-version`.

Depois do primeiro deploy, adicione a URL pública do Render às URLs permitidas em **Supabase → Authentication → URL Configuration** para que os links de autenticação retornem ao site. As migrations do banco continuam sendo aplicadas separadamente com `npm run db:setup`; o deploy não as executa.

## Comandos disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera o build de produção em `dist/` |
| `npm run preview` | Serve localmente o build de produção |
| `npm run db:setup` | Vincula o projeto Supabase e aplica migrations remotas |
| `npm run lint` | Executa o ESLint |

## Importar dados antigos do navegador

Os dados antigos do `localStorage` não são migrados automaticamente. No mesmo navegador que contém os dados, abra **Painel do Barbeiro → Configurações → Importar dados antigos**. A importação pode ser repetida sem duplicar registros; agendamentos de demonstração e credenciais antigas não são transferidos.
