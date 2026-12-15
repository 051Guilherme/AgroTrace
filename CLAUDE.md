# AgroTrace – regras do projeto

Projeto Integrador do curso Técnico em Desenvolvimento de Sistemas (SENAC RS, São Leopoldo).
Equipe: Guilherme Pereira, Arthur Cartana e Pedro Henrique.

Este arquivo vale para o Claude Code dos três integrantes. A especificação é o artigo `AgroTrace_Artigo_Cientifico.docx`, na raiz, já atualizado com a mudança de escopo "organização + criação offline" (dezembro de 2026). Se algo aqui conflitar com o artigo, avise antes de codar.

## Como trabalhar

- Responder sempre em português.
- Usar só o que vimos no curso, sem "inventar moda". Código simples e legível, **sem comentários**: as explicações vão no chat, nas descrições dos PRs e no relatório de progresso.
- Trabalhar por etapas. Ao fim de cada parte: explicar o que foi feito, mostrar como testar e esperar o ok antes de seguir.
- Não instalar biblioteca fora da lista da stack sem perguntar e explicar o motivo.
- Seguir a estrutura de pastas abaixo; arquivo novo fora dela, só avisando.
- Nunca colocar senha, chave ou segredo no código: tudo no `.env`, com `.env.example` atualizado.

## Git

- Um branch por parte, a partir do `main` (`feat/...`, `fix/...`, `docs/...`, `chore/...`).
- Commits semânticos em português (`feat(api): ...`, `docs: ...`), **sem linha de coautoria**.
- Commit, push e abertura de PR só quando um integrante autorizar. O merge é sempre feito por um integrante.
- Ao fim de cada parte, mandar título e descrição do PR.

## Stack (não trocar)

- **api/**: Node.js + TypeScript + Express 5, MySQL com `mysql2` (SQL puro, **sem ORM**), `zod` 4 (mensagens em português), `bcrypt`, `jsonwebtoken`, `qrcode`, `nodemailer`, `dotenv`, `cors`. Dev: `typescript`, `tsx`, `@types/*`. SHA-256, UUID, tokens e códigos com o `crypto` nativo.
- **web/**: React + Vite + TypeScript + Tailwind CSS 3, `react-router-dom`, PWA (service worker escrito à mão + IndexedDB nativo), Leaflet com OpenStreetMap (`react-leaflet`).
- Banco: MySQL Server 26.10 (MySQL Workbench para scripts e consultas).
- Fluxo da API: rota → middleware → controller → service → banco.

## Estrutura

```
api/
  database/  01_tabelas.sql, 02_gatilhos.sql, seed.ts
  src/
    server.ts, app.ts
    config/       env.ts, db.ts
    middlewares/  autenticar.ts, validar.ts, erros.ts
    schemas/      auth, propriedade, convite, sync (zod)
    routes/       auth, propriedades, convites, lotes, sync, publico (.routes.ts)
    controllers/  auth, propriedade, convite, lote, sync, publico (.controller.ts)
    services/     auth, propriedade, membro, convite, lote, sync, hash, qrcode, email, publico (.service.ts)
    utils/        canonico.ts, localizacao.ts, codigo.ts
    types/
web/
  public/   logo/, icons/, manifest.webmanifest, sw.js
  src/      main.tsx, App.tsx, index.css, pages/, components/, services/, contexts/, hooks/, types/
```

## Modelo de dados

- `usuarios` (id, nome, email único, senha_hash, criado_em).
- `propriedades` (id, nome, municipio, exibir_localizacao, criado_por → usuarios, criado_em).
- `membros_propriedade` (propriedade_id, usuario_id, papel ENUM('dono','membro'), entrou_em), chave primária (propriedade_id, usuario_id).
- `convites` (id, propriedade_id, codigo CHAR(8) único, criado_por, expira_em, usado_por, usado_em, criado_em).
- `talhoes` (id, client_uuid único, propriedade_id, nome, latitude, longitude, criado_por, criado_em).
- `lotes` (id, client_uuid único, talhao_id, cultura, variedade, token_publico único, criado_por, criado_em).
- `eventos_lote` (id, lote_id, sequencia, client_uuid único, autor_id, tipo, corrige_evento_id, data_evento DATETIME(3), sincronizado_em DATETIME(3), dados_canonicos TEXT, hash_anterior, hash_atual); UNIQUE (lote_id, sequencia).
- `etiquetas` (id, lote_id, gerada_em) e `verificacoes_integridade` (id, lote_id, integra, sequencia_falha, verificado_em).
- Todas InnoDB, `utf8mb4`, com chaves estrangeiras. Sem dados reais ainda: mudança de modelo = `DROP DATABASE agrotrace` e rodar os scripts de novo.

## Regras que não podem ser quebradas

1. **Membros**: quem cria a propriedade vira `dono`; pode haver mais de um dono; um usuário pode estar em várias propriedades.
   - Dono: edita a propriedade, gera convites, muda o papel e remove membros, recebe o e-mail com o hash.
   - Membro: vê tudo da propriedade, cria talhões e lotes e registra manejos.
   - O último dono não pode ser removido nem rebaixado.
2. **Convites**: código de 8 caracteres do alfabeto `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (sem 0/O e 1/I), gerado com `crypto.randomInt`, guardado sem hífen e exibido como `XXXX-XXXX`. Vale 7 dias e é de **uso único**. Código inexistente, expirado ou já usado é recusado com mensagem clara; quem já é membro recebe "você já é membro desta propriedade". Aceitar convite exige internet.
3. **Exigem internet**: cadastro, login, criar propriedade, gerar e aceitar convite, gerenciar membros. **Funcionam offline**: criar talhão, criar lote e registrar manejos (tudo vai para a fila no IndexedDB, com `client_uuid` de `crypto.randomUUID()`).
4. **`token_publico`**: 16 bytes aleatórios do `crypto`, em hex, gerado **só no servidor** quando o lote chega na sincronização. Antes disso a tela mostra "Etiqueta disponível após sincronizar".
5. **Texto canônico**: JSON com os campos sempre nesta ordem:
   `lote_uuid, client_uuid, autor_id, tipo, corrige_evento_uuid, data_evento, descricao, quantidade, unidade, latitude, longitude, motivo` (ausente = `null`).
   Uma única função em `api/src/utils/canonico.ts`, usada no cadastro e na verificação. `data_evento` sempre em ISO 8601 UTC com milissegundos (`2026-12-15T14:30:00.000Z`). Não usar o tipo JSON do MySQL.
6. **Hash**: `hash_atual = SHA-256(hash_anterior + dados_canonicos)`; o primeiro evento do lote usa 64 zeros.
7. O conteúdo do evento fica **só** em `dados_canonicos`, e tudo o que é exibido sai de lá. As colunas `lote_id`, `corrige_evento_id`, `autor_id`, `tipo` e `data_evento` existem para chaves estrangeiras e consultas; o servidor resolve os UUIDs para ids.
8. `eventos_lote` nunca recebe UPDATE nem DELETE (gatilhos no banco). Erro se corrige com evento `correcao` que aponta, por `corrige_evento_uuid`, para um evento **do mesmo lote** já gravado (pode ser um que chegou antes no mesmo envio) e traz o motivo.
9. **Sincronização**: `POST /sync` é a **única** rota que cria talhões, lotes e eventos. Recebe `{ talhoes, lotes, eventos }` e processa nessa ordem, **cada item na sua transação**:
   - confere se o usuário do token é membro da propriedade do item; se não for: recusado com "você não é mais membro desta propriedade";
   - `client_uuid` já existente: ignorado sem erro (idempotência);
   - lote recebe `talhao_uuid`; evento recebe `lote_uuid` e `corrige_evento_uuid`;
   - o `autor_id` do evento precisa ser o usuário do token; diferente: recusado;
   - eventos: `SELECT ... FOR UPDATE` no último evento do lote, calcula sequência e hash, insere.
   - Responde item por item: `aceito`, `ignorado` ou `recusado` (com motivo). Lotes aceitos voltam com `id` e `token_publico`.
10. `GET /sync` devolve, para cada propriedade do usuário: membros (nome e papel), talhões, lotes e histórico, para o celular trabalhar offline.
11. Sequência = ordem de chegada no servidor; linha do tempo = ordenada por `data_evento`. Duas pessoas no mesmo lote não é conflito.
12. **Fila offline**: separada por usuário. Nunca é apagada se o envio falhar (sem rede ou token expirado): pede novo login e tenta de novo. Itens **recusados** saem da fila e vão para a lista "não enviados", com o motivo.
13. Após cada sincronização, os **donos** recebem por e-mail, para cada lote alterado, o último hash, a sequência e a data (Ethereal em desenvolvimento).
14. Verificação da cadeia (`GET /lotes/:id/verificar`) grava o resultado em `verificacoes_integridade`.
15. **Página pública** (`GET /publico/lotes/:token`, tela `/l/:token`), sem login: nome da propriedade, município, lote, linha do tempo e selo. **Nunca** nomes, e-mails ou ids de membros: a API monta a resposta só com os campos permitidos, sem devolver o `dados_canonicos` inteiro. Coordenadas arredondadas para 2 casas (~1 km) ou só o município, conforme `exibir_localizacao`. **A coordenada exata nunca sai da API.**
16. O histórico do app (só membros) mostra o autor: "Adubação · por Pedro".
17. **Segurança**: SQL sempre parametrizado (`?`), senhas com bcrypt, rotas do usuário com JWT, entrada validada com zod, acesso a qualquer recurso só para membros da propriedade dele, ações de dono conferem o papel.
18. **Datas**: o pool do mysql2 usa `timezone: 'Z'` e coloca cada conexão em `time_zone = '+00:00'`; tudo no banco fica em UTC.
19. **Conexão com o MySQL**: `DB_SSL=false` (padrão, banco local) usa `allowPublicKeyRetrieval`; `DB_SSL=true` (servidor remoto) exige TLS com certificado verificado. Nunca usar `rejectUnauthorized: false`.

## Rotas

- `POST /auth/cadastro`, `POST /auth/login`
- `GET /propriedades`, `POST /propriedades`, `PATCH /propriedades/:id` (dono)
- `GET /propriedades/:id/membros`, `PATCH /propriedades/:id/membros/:usuarioId` (dono, muda o papel), `DELETE /propriedades/:id/membros/:usuarioId` (dono)
- `POST /propriedades/:id/convites` (dono), `POST /convites/aceitar`
- `GET /propriedades/:id/talhoes`, `GET /lotes`, `GET /lotes/:id` (com histórico e autor)
- `GET /sync`, `POST /sync`
- `GET /lotes/:id/verificar`, `GET /lotes/:id/etiqueta`
- `GET /publico/lotes/:token`
- `GET /saude`

## Visual (front-end)

- Cores: verde-escuro `#10261c`, verde `#1e6a42`, dourado `#efb749`, creme `#f4f1e8`, texto `#13261c`. Fonte DM Sans.
- Mobile first, cards brancos com borda clara, cantos arredondados, botões com no mínimo 44px de altura.
- Telas: Entrar, Criar conta, Meus lotes, Minha propriedade (membros, "Gerar convite" para dono, "Entrar com código"), Novo talhão e Novo lote (offline, "aguardando envio"), Lote e histórico (com autor), Registrar manejo, Etiqueta QR e Página pública. Seletor de propriedade no topo quando houver mais de uma.
- Logo e ícones em `web/public/logo` e `web/public/icons`.

## Fora do escopo agora

- Compartilhar um lote entre celulares pelo QR Code, sem internet (trabalho futuro).
- Limite de tentativas no aceite de convite (exigiria biblioteca nova).

## Testes

- PWA, GPS e câmera só funcionam em HTTPS ou `localhost`: para testar no celular, usar túnel HTTPS.
- Os testes T1 a T11 da seção 5.1 do artigo são a referência de "pronto".
- Relatório de progresso em PDF atualizado ao fim de cada etapa (fora do repositório).
