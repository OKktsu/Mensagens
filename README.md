# Mensagens

Chat em tempo real no navegador, com conversas diretas, grupos e chamadas de voz e vídeo.

**[Abrir a demonstração](https://frontend-beta-kohl-59.vercel.app/)** · entre com `ana@example.com` ou `bruno@example.com`, senha `demo1234`

O servidor gratuito dorme quando ninguém usa, então o primeiro acesso pode demorar até um minuto.

![Conversa em grupo no Mensagens](docs/tela.webp)

## O que dá para fazer

- Adicionar amigos por pedido, conversar em particular e criar grupos
- Enviar fotos, arquivos e mensagens de voz
- Responder, reagir, encaminhar, fixar e favoritar mensagens
- Fazer chamadas de voz e vídeo
- Escolher entre seis paletas de cor para o sistema inteiro

## Como funciona

- **Mensagens:** a API salva no PostgreSQL e avisa quem está na conversa por Socket.IO.
- **Chamadas:** o Socket.IO só apresenta os dois lados. Voz e vídeo vão por WebRTC, de um navegador ao outro.
- **API:** Express separado em rotas, controllers e serviços, com autenticação por JWT e senhas com bcrypt.
- **Arquivos:** ficam no Supabase Storage.

## Tecnologias

React, TypeScript e Vite no front-end. Node.js, Express, Socket.IO, Prisma e PostgreSQL no back-end. O front-end está na Vercel, a API no Render e o banco no Supabase.

## Como rodar

Você precisa de Node.js, pnpm e um banco PostgreSQL.

1. Instale as dependências:

   ```bash
   pnpm install
   ```

2. Crie os arquivos de configuração e preencha com os seus dados:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Prepare o banco:

   ```bash
   pnpm --dir backend prisma:generate
   pnpm --dir backend prisma:migrate:deploy
   ```

4. Rode a API e o front-end, cada um em um terminal:

   ```bash
   pnpm dev:backend
   ```

   ```bash
   pnpm dev:frontend
   ```

Abra `http://localhost:5173`. A API responde em `http://localhost:3333`.

As decisões do projeto estão em [docs/architecture.md](docs/architecture.md), e a publicação da API está descrita em [render.yaml](render.yaml).
