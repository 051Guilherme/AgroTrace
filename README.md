# AgroTrace

Rastreabilidade agrícola **offline-first** com integridade verificável por encadeamento de hashes SHA-256.

Projeto Integrador do curso Técnico em Desenvolvimento de Sistemas – SENAC RS, São Leopoldo (2026).
Equipe: Guilherme Pereira, Arthur Cartana e Pedro Henrique.

A especificação completa está no artigo [`AgroTrace_Artigo_Cientifico.docx`](AgroTrace_Artigo_Cientifico.docx).

## O que o sistema faz

- O **produtor** registra os manejos do lote (plantio, adubação, irrigação, defensivo, colheita, outro) no celular, **mesmo sem internet**, e sincroniza quando houver sinal.
- Cada evento recebe um hash: `hash_atual = SHA-256(hash_anterior + dados_canonicos)`. Alterar um registro antigo quebra a cadeia, e a verificação aponta onde.
- Erros não são apagados: são corrigidos por um evento de **correção**, e o original continua visível.
- Após cada sincronização, o produtor recebe por **e-mail** o hash mais recente de cada lote alterado (uma cópia fora do servidor).
- Cada lote gera uma **etiqueta com QR Code**. O **consumidor** lê o código e vê uma página pública com a linha do tempo, o mapa com a localização aproximada e o selo de integridade.

## Tecnologias

| Parte | Tecnologias |
|---|---|
| API (`api/`) | Node.js, TypeScript, Express, MySQL com `mysql2` (SQL puro), zod, bcrypt, JWT, qrcode, nodemailer |
| Web (`web/`) | React, Vite, TypeScript, Tailwind CSS, react-router-dom, PWA (service worker + IndexedDB), Leaflet com OpenStreetMap |

## Estrutura das pastas

```
agrotrace/
├── README.md                        → este arquivo
├── AgroTrace_Artigo_Cientifico.docx → especificação do projeto
├── api/                             → back-end (rota → middleware → controller → service → banco)
│   ├── database/                    → scripts SQL e seed
│   └── src/                         → código da API
└── web/                             → front-end (PWA)
    ├── public/                      → logo, ícones e manifesto
    └── src/                         → telas, componentes e serviços
```

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou mais recente (a equipe usa a versão 24). Confira com `node -v`.
- [MySQL Server](https://dev.mysql.com/downloads/mysql/) 8 ou mais recente (a equipe usa a versão 26) e o [MySQL Workbench](https://dev.mysql.com/downloads/workbench/) para rodar os scripts e ver as tabelas.
- Git.

## Como rodar

> Esta seção é completada a cada etapa do desenvolvimento.

1. Clonar o repositório:

   ```bash
   git clone https://github.com/051Guilherme/AgroTrace.git
   cd AgroTrace
   ```

2. Criar o banco de dados no MySQL Workbench:

   1. Abrir a conexão local (`localhost`, porta `3306`, usuário `root`).
   2. *File → Open SQL Script* → `api/database/01_tabelas.sql` → executar (⚡).
   3. *File → Open SQL Script* → `api/database/02_gatilhos.sql` → executar (⚡).
   4. Em *Schemas*, clicar em 🔄: o banco `agrotrace` aparece com 7 tabelas e, em `eventos_lote → Triggers`, os 2 gatilhos.

   O `01_tabelas.sql` dá erro se as tabelas já existirem. Para recriar tudo do zero (apaga todos os dados):

   ```sql
   DROP DATABASE agrotrace;
   ```

   O `02_gatilhos.sql` pode ser executado de novo a qualquer momento, por exemplo para recriar os gatilhos depois dos testes T2 e T8.

3. Rodar a API:

   1. Instalar as dependências:

      ```powershell
      cd api
      npm install
      ```

   2. Criar o `.env` a partir do modelo:

      ```powershell
      Copy-Item .env.example .env
      ```

      No `.env`, preencher `DB_PASSWORD` com a senha do MySQL e `JWT_SECRET` com um texto aleatório gerado por:

      ```powershell
      node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
      ```

      O `.env` nunca vai para o GitHub. Se alguma variável estiver faltando ou errada, a API não liga e mostra qual é.

   3. Ligar a API em modo de desenvolvimento:

      ```powershell
      npm run dev
      ```

      O terminal mostra `API do AgroTrace rodando em http://localhost:3333`. Para desligar, `Ctrl+C`.

   4. Abrir <http://localhost:3333/saude> no navegador:

      | Resposta | Significado |
      |---|---|
      | `{"api":"ok","banco":"ok"}` | API e banco funcionando |
      | `{"api":"ok","banco":"indisponível"}` (HTTP 503) | API no ar, mas sem acesso ao MySQL: conferir o serviço e o `.env` |
      | página não abre | API desligada ou em outra porta |

   Scripts da API:

   | Comando | O que faz |
   |---|---|
   | `npm run dev` | liga a API e reinicia sozinha a cada alteração no código |
   | `npm run build` | compila o TypeScript para a pasta `dist/` |
   | `npm start` | roda a versão compilada (`dist/server.js`) |

4. Front-end: *(etapa 11)*
5. Testar no celular com túnel HTTPS: *(etapa 12)*

## Testes

Os testes T1 a T9 da seção 5.1 do artigo são a referência de "pronto". O roteiro de cada um será escrito na etapa 13.
