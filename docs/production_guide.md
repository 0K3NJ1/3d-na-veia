# Guia de Implantação em Produção (3D NA VEIA)

Este guia explica como preparar e implantar o aplicativo 3D NA VEIA em um ambiente de produção (servidor na nuvem, VPS, etc.).

## 1. Armazenamento de Dados

O aplicativo atualmente usa um banco de dados **SQLite** armazenado localmente no arquivo `backend/database.sqlite`.

### Opção A: Manter SQLite (Mais simples, bom para começar)
Se você for hospedar em serviços como Render, Railway ou Fly.io, e quiser continuar usando o SQLite, **é estritamente necessário configurar um Volume Persistente (Persistent Volume / Disk)**.
- **Por quê?** Esses serviços usam sistemas de arquivos efêmeros. Ocasionalmente (ou a cada deploy), eles apagam tudo que não está no código-fonte. Se o arquivo `database.sqlite` não estiver em um volume persistente, **todos os dados dos usuários e produtos serão perdidos**.
- **Como:** Configure o seu serviço de hospedagem para montar um disco persistente na pasta onde o banco de dados é salvo ou no próprio arquivo.

### Opção B: Migrar para PostgreSQL/MySQL (Recomendado para o futuro)
Para maior segurança, backups automáticos e melhor performance com muitos usuários, o ideal é usar um banco de dados externo.
- Para fazer isso, você precisará modificar o arquivo `backend/db.js` para usar uma biblioteca de conexão como `pg` (para PostgreSQL) ou um ORM como o `Prisma` ou `Sequelize`, ao invés da configuração atual com `sql.js`.
- O banco de dados externo armazenará os usuários de forma independente de onde o seu código está rodando.

## 2. Variáveis de Ambiente Seguras

Nunca coloque senhas ou chaves secretas diretamente no código no ambiente de produção. Configure as seguintes variáveis de ambiente no painel do seu provedor de hospedagem:

- `NODE_ENV`: Deve ser configurado como `production`. Isso ativará cookies seguros (HTTPS apenas).
- `SESSION_SECRET`: Uma string longa, aleatória e segura. **Obrigatória em produção** para proteger os logins (sessões) dos usuários.
- `FRONTEND_URL`: A URL final de onde o frontend estará acessível (ex: `https://meu-3d-na-veia.com`).
- `PORT`: A porta em que o backend vai rodar (geralmente fornecida automaticamente pelo provedor).

**Opcional para o primeiro Admin:**
Se for um banco de dados novo, você pode definir as credenciais do primeiro administrador usando:
- `ADMIN_EMAIL`: Ex: `seu-email@dominio.com`
- `ADMIN_PASSWORD`: Ex: `suaS3nhaF0rt3`
*(As senhas são salvas de forma criptografada usando bcrypt, mesmo sendo definidas nas variáveis)*

## 3. Comportamento do Login Independente de Dispositivo

Como os dados são armazenados no banco de dados (seja SQLite persistente ou um banco externo), os dados do usuário ("dashboard", produtos, etc.) estão atrelados ao `user_id` dele, e não ao computador ou celular em que ele está navegando.

O fluxo em produção funciona assim:
1. O usuário entra com email e senha em qualquer dispositivo.
2. O servidor valida a senha cifrada e cria uma sessão protegida.
3. O servidor envia um cookie seguro (HttpOnly + Secure) para o navegador do usuário.
4. Para acessar os dados, o navegador envia esse cookie automaticamente. O servidor usa o `user_id` da sessão para buscar as informações exclusivas dele no banco de dados.

## 4. Passos para o Deploy (Resumo)

1. Crie uma conta em um provedor (ex: Render, Railway, Vercel [só frontend], DigitalOcean).
2. Hospede a pasta `frontend` como um "Static Site" (Site Estático) e configure o comando de build `npm run build`. Ajuste o `VITE_API_URL` para apontar para a URL do seu backend.
3. Hospede a pasta `backend` como um "Web Service" (Serviço Web) rodando o Node.js.
4. Adicione as variáveis de ambiente necessárias.
5. Se usar SQLite, configure o Volume Persistente apontando para onde o arquivo do banco é criado.
