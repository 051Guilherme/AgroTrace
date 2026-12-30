# AgroTrace

Rastreabilidade agrícola **offline-first** com integridade verificável por encadeamento de hashes SHA-256.

Projeto Integrador do curso Técnico em Desenvolvimento de Sistemas – SENAC RS, São Leopoldo (2026).
Equipe: Guilherme Pereira, Arthur Cartana e Pedro Henrique.

A especificação completa está no artigo [`AgroTrace_Artigo_Cientifico.docx`](AgroTrace_Artigo_Cientifico.docx).
## O que o sistema faz

- Uma **propriedade** reúne várias pessoas (os **membros**). Quem cria a propriedade é **dono** e convida os outros por um código.
- Cada membro, no próprio celular e **mesmo sem internet**, cria talhões e lotes e registra os manejos (plantio, adubação, irrigação, defensivo, colheita, outro). Tudo vai para uma fila e é enviado quando houver sinal.
- Cada evento guarda **quem fez** o manejo e recebe um hash: `hash_atual = SHA-256(hash_anterior + dados_canonicos)`. Alterar um registro antigo quebra a cadeia, e a verificação aponta onde.
- Erros não são apagados: são corrigidos por um evento de **correção**, e o original continua visível.
- Após cada sincronização, os **donos** recebem por **e-mail** o hash mais recente de cada lote alterado (uma cópia fora do servidor).
- Cada lote sincronizado gera uma **etiqueta com QR Code**. O **consumidor** lê o código e vê uma página pública com a linha do tempo, o mapa com a localização aproximada e o selo de integridade, sem nomes de quem trabalha na propriedade.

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
    ├── public/                      → logo, ícones, manifesto e service worker (sw.js)
    └── src/                         → telas, componentes e serviços
```

## Modelo de dados

```
usuarios ──< membros_propriedade >── propriedades ──< talhoes ──< lotes ──< eventos_lote
   │              (papel: dono/membro)     │                          │
   └── autor dos eventos, criador          └──< convites              ├──< etiquetas
       de talhões, lotes e convites                                   └──< verificacoes_integridade
```

| Tabela | Destaques |
|---|---|
| `usuarios` | nome, e-mail único e senha em bcrypt |
| `propriedades` | nome, município, `exibir_localizacao` e `criado_por` |
| `membros_propriedade` | quem participa de cada propriedade e com qual papel (`dono` ou `membro`) |
| `convites` | código de 8 caracteres, válido por 7 dias e de uso único |
| `talhoes`, `lotes` | `client_uuid` gerado no celular (podem ser criados offline) e `criado_por`; o lote recebe o `token_publico` do QR Code no servidor |
| `eventos_lote` | `autor_id`, sequência e hash da cadeia; conteúdo só em `dados_canonicos`; nunca alterado nem apagado (gatilhos) |

Texto canônico de cada evento (sempre nesta ordem, ausente = `null`):

```
lote_uuid, client_uuid, autor_id, tipo, corrige_evento_uuid, data_evento, descricao, quantidade, unidade, latitude, longitude, motivo
```

`data_evento` vai sempre em UTC, no formato ISO 8601 (`2026-12-15T14:30:00.000Z`). Por isso a API grava e lê todas as datas do banco em UTC.

## Membros e convites

| Ação | Dono | Membro |
|---|:---:|:---:|
| Ver talhões, lotes e histórico da propriedade | ✅ | ✅ |
| Criar talhões e lotes e registrar manejos (também offline) | ✅ | ✅ |
| Editar a propriedade | ✅ | |
| Gerar convites, mudar o papel e remover membros | ✅ | |
| Receber o e-mail com o hash após a sincronização | ✅ | |

Fluxo do convite (exige internet):

1. O dono toca em **Gerar convite** e recebe um código como `K7PM-2XQA`, válido por 7 dias.
2. O dono passa o código para a outra pessoa (pessoalmente, por mensagem...).
3. A pessoa cria a conta, entra e toca em **Entrar com código**.
4. A API confere o código e coloca a pessoa na propriedade como `membro`. O código não pode ser usado de novo.

O código usa só caracteres fáceis de ler (sem `0`/`O` e `1`/`I`). Código inexistente, expirado ou já usado é recusado com uma mensagem clara. A propriedade sempre tem pelo menos um dono.

## Funcionamento offline

- **Precisam de internet:** cadastro, login, criar propriedade, gerar e aceitar convite e gerenciar membros.
- **Funcionam sem internet:** criar talhão, criar lote e registrar manejos. Tudo entra numa fila no celular e é enviado pelo `POST /sync` quando houver sinal.
- A etiqueta com QR Code só aparece depois que o lote sincroniza, porque o código público é gerado no servidor. Antes disso a tela mostra "Etiqueta disponível após sincronizar".
- Se o envio falhar (sem rede ou login vencido), a fila nunca é apagada. Itens recusados pela API (por exemplo, de quem foi removido da propriedade) saem da fila e aparecem como "não enviados", com o motivo.
- Duas pessoas registrando no mesmo lote não é conflito: cada evento entra na cadeia na ordem de chegada, e a linha do tempo é ordenada pela data do manejo.

Como funciona no código do front-end:

| Arquivo | Papel |
|---|---|
| `public/sw.js` | service worker: guarda a página, o JavaScript, o CSS e os ícones, para o app abrir sem internet. Busca a página na rede primeiro, para pegar versões novas |
| `public/manifest.webmanifest` | nome, cores e ícones, para instalar o app na tela inicial |
| `src/services/banco.ts` | IndexedDB, com a `fila` (itens a enviar e recusados) e as `copias` (último `GET /sync` de cada usuário) |
| `src/services/pendentes.ts` | junta a cópia e a fila, para o registro aparecer na tela na hora |
| `src/contexts/DadosContext.tsx` | grava na fila, envia e atualiza a cópia |

- Todo registro passa pela fila, com ou sem internet. O envio acontece ao salvar, ao abrir o app, ao voltar para ele, quando a rede volta e a cada minuto enquanto houver pendências. O app precisa estar aberto.
- Um item só sai da fila depois que o servidor respondeu e a cópia nova foi gravada. Se a resposta se perder, ele é enviado de novo e a API o ignora, sem duplicar.
- A fila vai em partes de até 100 itens, na ordem em que foram criados.
- Ao tocar em **Sair**, a cópia dos dados é apagada, mas a fila fica guardada até a mesma pessoa entrar de novo.
- A fila existe só naquele navegador: limpar os dados do site apaga o que ainda não foi enviado.
- A verificação da cadeia, a etiqueta e a página pública precisam de internet.

## Rotas da API

| Rota | Acesso |
|---|---|
| `POST /auth/cadastro`, `POST /auth/login` | público |
| `GET /propriedades`, `POST /propriedades` | usuário |
| `PATCH /propriedades/:id` | dono |
| `GET /propriedades/:id/membros` | membro |
| `PATCH /propriedades/:id/membros/:usuarioId` (papel), `DELETE /propriedades/:id/membros/:usuarioId` | dono |
| `POST /propriedades/:id/convites` | dono |
| `POST /convites/aceitar` | usuário |
| `GET /propriedades/:id/talhoes`, `GET /lotes`, `GET /lotes/:id` | membro |
| `GET /sync`, `POST /sync` | usuário (cada item conferido) |
| `GET /lotes/:id/verificar`, `GET /lotes/:id/etiqueta` | membro |
| `GET /publico/lotes/:token` | público |
| `GET /saude` | público |

### Cadastro e login

`POST /auth/cadastro` recebe `{ "nome", "email", "senha" }` e `POST /auth/login` recebe `{ "email", "senha" }`. As duas respondem com o usuário e o token:

```json
{ "usuario": { "id": 1, "nome": "Pedro Henrique", "email": "pedro@exemplo.com" }, "token": "eyJhbGciOi..." }
```

| Regra | Detalhe |
|---|---|
| Nome | 2 a 120 caracteres (espaços nas pontas são removidos) |
| E-mail | válido, guardado em minúsculas; repetido responde 409 |
| Senha | 8 a 72 caracteres, guardada com bcrypt (nunca em texto) |
| Login errado | 401 "E-mail ou senha incorretos.", sem dizer qual dos dois |
| Token | JWT válido por 7 dias (`JWT_EXPIRES_IN`), com apenas o id do usuário |

Nas rotas protegidas, o token vai no cabeçalho `Authorization: Bearer <token>`. Sem token, com token alterado ou vencido, a API responde 401 e o aplicativo pede um novo login.

Para testar no PowerShell com a API ligada:

```powershell
$corpo = @{ nome = "Pedro Henrique"; email = "pedro@exemplo.com"; senha = "minha-senha-1" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3333/auth/cadastro -ContentType "application/json" -Body $corpo
```

### Propriedades, membros e convites

| Rota | Corpo | Resposta |
|---|---|---|
| `GET /propriedades` | — | lista de `{ id, nome, municipio, exibir_localizacao, papel }` das propriedades do usuário |
| `POST /propriedades` | `{ nome, municipio, exibir_localizacao? }` | 201 com a propriedade; quem criou vira `dono` |
| `PATCH /propriedades/:id` | um ou mais campos | a propriedade alterada |
| `GET /propriedades/:id/membros` | — | lista de `{ usuario_id, nome, papel, entrou_em }`, donos primeiro |
| `PATCH /propriedades/:id/membros/:usuarioId` | `{ papel: "dono" \| "membro" }` | `{ usuario_id, papel }` |
| `DELETE /propriedades/:id/membros/:usuarioId` | — | 204 |
| `POST /propriedades/:id/convites` | — | 201 com `{ codigo: "K7PM-2XQA", expira_em }` |
| `POST /convites/aceitar` | `{ codigo }` (com ou sem hífen, maiúsculas ou minúsculas) | a propriedade, com papel `membro` |

| Situação | Resposta |
|---|---|
| Propriedade de que o usuário não participa | 404 "Propriedade não encontrada." (não revela que ela existe) |
| Membro tenta uma ação de dono | 403 |
| Rebaixar ou remover o último dono | 409 "A propriedade precisa ter pelo menos um dono." |
| Código inexistente | 404 |
| Quem já é membro usa um código | 409 "Você já é membro desta propriedade." |
| Código já usado ou expirado | 410, pedindo um novo código ao dono |

Para testar no PowerShell, depois de fazer login (troque o token e o id):

```powershell
$cab = @{ Authorization = "Bearer COLE_O_TOKEN_AQUI" }
$corpo = @{ nome = "Sítio Boa Vista"; municipio = "São Leopoldo" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3333/propriedades -Headers $cab -ContentType "application/json; charset=utf-8" -Body $corpo
Invoke-RestMethod -Method Post -Uri http://localhost:3333/propriedades/1/convites -Headers $cab
```

### Talhões, lotes e histórico

| Rota | Resposta |
|---|---|
| `GET /propriedades/:id/talhoes` | `{ id, client_uuid, nome, latitude, longitude, criado_em, total_lotes }`, em ordem de nome |
| `GET /lotes` (opcional: `?propriedade_id=1`) | lotes de todas as propriedades do usuário, com `talhao`, `propriedade` e `total_eventos`, os mais novos primeiro |
| `GET /lotes/:id` | o lote com `token_publico`, `talhao`, `propriedade` (com o papel do usuário), `criado_por` e o `historico` |

Cada item do `historico` traz `tipo`, `data_evento`, `autor` (`{ id, nome }`), `descricao`, `quantidade`, `unidade`, `latitude`, `longitude`, `motivo`, `sequencia` e `hash_atual`. Uma correção traz `corrige_evento_uuid`, e o evento corrigido lista as correções em `corrigido_por`.

- O histórico é ordenado pela **data do manejo** (`data_evento`), e não pela ordem de chegada (`sequencia`).
- Todo o conteúdo exibido é lido de `dados_canonicos`, o texto protegido pelo hash. As colunas da tabela servem só para ligar e ordenar.
- Quem não participa da propriedade recebe 404, como se o lote não existisse.

### Sincronização

O `POST /sync` é a **única** rota que cria talhões, lotes e manejos, com ou sem internet no momento do registro. O celular manda a fila inteira:

```json
{
  "talhoes": [{ "client_uuid": "…", "propriedade_id": 1, "nome": "Talhão Norte", "latitude": -29.7601234, "longitude": -51.1471234 }],
  "lotes": [{ "client_uuid": "…", "talhao_uuid": "…", "cultura": "Alface", "variedade": "Crespa" }],
  "eventos": [{
    "client_uuid": "…", "lote_uuid": "…", "autor_id": 3, "tipo": "adubacao",
    "data_evento": "2026-12-05T09:30:00.250Z", "quantidade": 100, "unidade": "kg"
  }]
}
```

- Processa talhões, depois lotes, depois eventos, **cada item na sua própria transação**. Um item com problema não derruba os outros.
- A resposta vem item por item, com `client_uuid` e `status`:
  - `aceito`: gravado agora;
  - `ignorado`: já tinha chegado antes, nada é duplicado;
  - `recusado`: não foi gravado, e o `motivo` explica por quê.
- Lotes aceitos ou ignorados voltam com `id` e `token_publico`; eventos voltam com `lote_id`, `sequencia` e `hash_atual`.
- **Recusado** quando:
  - a pessoa não é membro da propriedade ("Você não é mais membro desta propriedade.");
  - o `autor_id` não é a pessoa conectada;
  - o talhão ou o lote não existem;
  - a correção aponta um manejo de outro lote ou chega sem `motivo`;
  - algum campo é inválido.
- Cada evento trava o lote e o último evento (`SELECT ... FOR UPDATE`), calcula a sequência e `hash_atual = SHA-256(hash_anterior + dados_canonicos)`. O primeiro evento do lote usa 64 zeros como hash anterior.
- Uma correção pode apontar para um manejo que chegou antes no mesmo envio.
- Limites: até 500 itens de cada tipo por envio e 1 MB no corpo.

O `GET /sync` devolve, para cada propriedade do usuário:
- membros, só com nome e papel;
- talhões com a coordenada exata;
- lotes com `token_publico`, `talhao_uuid` e o `historico` no mesmo formato do `GET /lotes/:id`.

Com isso, o celular consegue mostrar tudo sem sinal.

### Verificação da cadeia

O `GET /lotes/:id/verificar` é só para membros. Ele relê os eventos do lote na ordem da `sequencia`, a partir dos 64 zeros, e confere cada elo:
- a sequência é a esperada (1, 2, 3…), sem buracos;
- o `hash_anterior` é o `hash_atual` do elo anterior;
- o `hash_atual` é `SHA-256(hash_anterior + dados_canonicos)`, recalculado na hora.

```json
{ "verificacao_id": 7, "lote_id": 1, "integra": false, "sequencia_falha": 4,
  "total_eventos": 11, "ultima_sequencia": 11, "ultimo_hash": "…", "verificado_em": "…" }
```

- A verificação para no primeiro elo que não confere e informa a sequência em `sequencia_falha`.
- Toda verificação é gravada em `verificacoes_integridade`.
- Um lote sem eventos é considerado íntegro.
- Para detectar alguém que recalculou a cadeia inteira, compare o `ultimo_hash` com o hash recebido por e-mail (veja "E-mail aos donos").

### Etiqueta e página pública

O `GET /lotes/:id/etiqueta` é só para membros. Ele devolve os dados para imprimir a etiqueta e grava uma linha em `etiquetas` a cada geração:
- `cultura`, `variedade` e `propriedade` (nome e município);
- `link`: `WEB_URL/l/<token_publico>`;
- `qrcode`: imagem PNG de 512 px em data URL (`data:image/png;base64,…`), pronta para um `<img src>`, gerada pelo pacote `qrcode` sem serviço externo.

O `GET /publico/lotes/:token` é público, sem login:

```json
{
  "propriedade": { "nome": "Sítio Boa Vista", "municipio": "São Leopoldo" },
  "lote": { "cultura": "Alface", "variedade": "Crespa", "criado_em": "…" },
  "localizacao": { "latitude": -29.76, "longitude": -51.15 },
  "linha_do_tempo": [{
    "tipo": "adubacao", "data_evento": "…", "descricao": null, "quantidade": 10, "unidade": "kg",
    "localizacao": null, "corrigido": true, "corrige": null, "motivo": null
  }],
  "selo": { "integra": true, "total_eventos": 4, "verificado_em": "…" }
}
```

- A resposta é montada só com os campos acima. Nunca traz nomes, e-mails ou ids de membros, `client_uuid`, hashes nem o `dados_canonicos` inteiro.
- Com `exibir_localizacao` falso, `localizacao` vem `null` e só o município aparece. Com verdadeiro, as coordenadas vêm arredondadas para 2 casas (~1 km). **A coordenada exata nunca sai da API.**
- A linha do tempo é ordenada por `data_evento`. Um manejo corrigido vem com `corrigido: true`, e a correção traz `corrige` (tipo e data do original) e o `motivo`.
- O selo recalcula a cadeia a cada consulta, mas não grava em `verificacoes_integridade`, para que visitas anônimas não encham a tabela.
- Token inexistente ou mal formado: 404 "Lote não encontrado.".

### E-mail aos donos

Depois de cada `POST /sync` que grava ao menos um manejo, cada **dono** das propriedades envolvidas recebe um e-mail. Para cada lote alterado, o e-mail traz:
- a propriedade e o lote;
- a sequência do último evento;
- o último hash;
- a data em que o evento chegou ao servidor.

Detalhes do envio:
- Cada dono recebe um e-mail por sincronização, mesmo que vários lotes tenham mudado.
- Membros comuns não recebem.
- O envio acontece depois da resposta, sem atrasar o celular. Se o servidor de e-mail falhar, a sincronização continua valendo e o erro fica no log da API.
- Em desenvolvimento, com o Ethereal, a API mostra no terminal o link de prévia de cada e-mail.

Esse e-mail é a cópia do hash **fora do servidor**. Se alguém com acesso ao banco reescrever a cadeia inteira, o `GET /lotes/:id/verificar` continua dando íntegro, mas o hash da mesma sequência deixa de bater com o do e-mail (teste T8).

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou mais recente (a equipe usa a versão 24). Confira com `node -v`.
- [MySQL Server](https://dev.mysql.com/downloads/mysql/) 26.10 (versão usada pela equipe) e o [MySQL Workbench](https://dev.mysql.com/downloads/workbench/) para rodar os scripts e ver as tabelas.
- Git.

## Como rodar

1. Clonar o repositório:

   ```bash
   git clone https://github.com/051Guilherme/AgroTrace.git
   cd AgroTrace
   ```

2. Criar o banco de dados no MySQL Workbench:

   1. Abrir a conexão local (`localhost`, porta `3306`, usuário `root`).
   2. *File → Open SQL Script* → `api/database/01_tabelas.sql` → executar (⚡).
   3. *File → Open SQL Script* → `api/database/02_gatilhos.sql` → executar (⚡).
   4. Em *Schemas*, clicar em 🔄: o banco `agrotrace` aparece com 9 tabelas e, em `eventos_lote → Triggers`, os 2 gatilhos.

   > **Quem já tinha o banco do modelo antigo** (com a tabela `produtores`) precisa apagá-lo e criar de novo, rodando antes dos scripts:
   >
   > ```sql
   > DROP DATABASE agrotrace;
   > ```
   >
   > Isso apaga todos os dados. Ainda não há dados reais, então não se perde nada.

   O `01_tabelas.sql` dá erro se as tabelas já existirem. O `02_gatilhos.sql` pode ser executado de novo a qualquer momento, por exemplo para recriar os gatilhos depois dos testes T2 e T8.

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

      Para os e-mails, use uma conta de teste do [Ethereal](https://ethereal.email): os e-mails não chegam a ninguém e ficam numa caixa de entrada só sua. Crie a conta no site (botão "Create Ethereal Account") ou, dentro de `api/`, com:

      ```powershell
      node -e "require('nodemailer').createTestAccount().then((c) => console.log(c.user, c.pass))"
      ```

      e copie o usuário e a senha para `SMTP_USER` e `SMTP_PASS`.

      O `.env` nunca vai para o GitHub. Se alguma variável estiver faltando ou errada, a API não liga e mostra qual é.

      `DB_SSL` fica `false` com o MySQL na mesma máquina. Use `true` só com um servidor MySQL remoto que tenha certificado válido: aí a conexão é criptografada e o certificado é conferido.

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

   5. (Opcional) Carregar os dados de exemplo. Preencher `SEED_SENHA` no `.env` (8 caracteres ou mais) e rodar:

      ```powershell
      npm run seed
      ```

      Cria o **Sítio Boa Vista**, o mesmo do protótipo, com 3 pessoas, 3 talhões, 3 lotes e 13 manejos:

      | Conta | Papel |
      |---|---|
      | `joao@example.com` | dono |
      | `maria@example.com` | membro |
      | `pedro@example.com` | membro |

      As três entram com a senha de `SEED_SENHA`. Os lotes são tomate cereja (6 manejos, já colhido), alface crespa (5) e couve manteiga (2); tomate e alface têm uma correção. Os manejos passam pelas mesmas funções do `POST /sync`, e a cadeia de cada lote é verificada no fim. O seed não envia e-mails.

      Rodar de novo com os dados já no banco dá "Este e-mail já está cadastrado." e não duplica nada. Para recomeçar, apague o banco e rode os dois scripts SQL antes. É só para desenvolvimento e apresentação: as contas têm todas a mesma senha.

   Scripts da API:

   | Comando | O que faz |
   |---|---|
   | `npm run dev` | liga a API e reinicia sozinha a cada alteração no código |
   | `npm run build` | compila o TypeScript para a pasta `dist/` |
   | `npm start` | roda a versão compilada (`dist/server.js`) |
   | `npm run seed` | carrega os dados de exemplo (Sítio Boa Vista) |

4. Rodar o front-end:

   1. Com a API ligada, abrir outro terminal e instalar as dependências:

      ```powershell
      cd web
      npm install
      ```

   2. Criar o `.env` a partir do modelo. `VITE_API_URL` é o endereço da API:

      ```powershell
      Copy-Item .env.example .env
      ```

   3. Ligar o front-end e abrir <http://localhost:5173>:

      ```powershell
      npm run dev
      ```

   Telas:

   | Endereço | Tela |
   |---|---|
   | `/entrar` | Entrar |
   | `/criar-conta` | Criar conta |
   | `/` | Meus lotes, com seletor quando a pessoa está em mais de uma propriedade |
   | `/lotes/:uuid` | Lote e histórico: verifica a cadeia ao abrir e mostra os manejos, do mais recente ao mais antigo, com autor, correções e hash |
   | `/lotes/novo` | Novo lote, já com o manejo de plantio |
   | `/talhoes/novo` | Novo talhão, com a localização pelo GPS ou digitada |
   | `/lotes/:uuid/manejo` | Registrar manejo |
   | `/lotes/:uuid/corrigir/:evento` | Corrigir manejo, com motivo obrigatório |
   | `/lotes/:uuid/etiqueta` | Etiqueta QR, com Imprimir e Compartilhar |
   | `/propriedade` | Minha propriedade: membros e, para donos, mudar papel, remover e gerar convite |
   | `/propriedade/editar` | Editar propriedade (donos) |
   | `/propriedades/nova` | Nova propriedade |
   | `/convite` | Entrar com código |
   | `/envio` | Registros para enviar e não enviados, com o motivo da recusa |
   | `/l/:token` | Página pública, sem login: selo, linha do tempo e mapa da região aproximada (ou só o município, se a propriedade não exibe a localização) |

   A sessão fica guardada no navegador até a pessoa sair ou o token expirar. O service worker só é ligado na versão compilada. Para testar sem internet no computador:

   ```powershell
   npm run build
   ```

   ```powershell
   npm run preview
   ```

   Abra <http://localhost:5173>, entre e desligue a rede em *DevTools → Network → Offline*.

5. Testar no celular com túnel HTTPS. GPS, câmera e service worker só funcionam em HTTPS ou `localhost`:

   1. Instalar o [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/), que cria um endereço HTTPS temporário, sem conta:

      ```powershell
      winget install --id Cloudflare.cloudflared
      ```

   2. Em `web/.env`, usar `VITE_API_URL=/api`. O Vite repassa `/api` para a API em `localhost:3333`, e um túnel só atende os dois. Depois, dentro de `web/`, rodar `npm run build` e `npm run preview`.

   3. Em outro terminal, abrir o túnel. Ele mostra um endereço como `https://exemplo.trycloudflare.com`:

      ```powershell
      cloudflared tunnel --url http://localhost:5173
      ```

   4. Em `api/.env`, colocar esse endereço em `WEB_URL` e reiniciar a API, para o QR Code da etiqueta apontar para o túnel.

   5. Abrir o endereço no celular. Para instalar, usar *Adicionar à tela inicial* no menu do navegador.

   O endereço muda a cada vez que o túnel é aberto. Enquanto ele estiver aberto, qualquer pessoa com o endereço chega ao sistema: feche com `Ctrl+C` ao terminar e volte os dois `.env` ao normal.

## Testes

Os testes T1 a T11 da seção 5.1 do artigo são a referência de "pronto". O resultado de cada um vai na coluna "Resultado obtido" do artigo.

### Preparação

- Banco com os dados de exemplo (`npm run seed`) e a API ligada (`npm run dev`, em `api/`).
- Site na versão compilada (`npm run build` e `npm run preview`, em `web/`), aberto em <http://localhost:5173>.
- Contas de exemplo: `joao@example.com` (dono), `maria@example.com` e `pedro@example.com` (membros), com a senha de `SEED_SENHA`.
- Duas pessoas ao mesmo tempo no mesmo computador: uma na janela normal e outra na anônima.
- "Desligar a rede" no computador: *DevTools (F12) → Network → Offline*. No celular, modo avião.
- Os testes T2 e T8 alteram o banco pelo MySQL Workbench. Faça só com dados de exemplo e siga até o fim, para o banco voltar ao normal. As consultas de cada teste usam a mesma aba, por causa da variável `@lote`.

### T1: cadeia íntegra

1. Entrar como Maria e criar um lote novo. Ele já nasce com o plantio, que é o 1º manejo.
2. Registrar mais 9 manejos nesse lote.
3. Voltar ao lote: a cadeia é verificada ao abrir.

**Esperado:** "Cadeia íntegra · 10 elos conferidos".

### T2: adulteração

1. Abrir o lote Couve Manteiga e conferir que a cadeia está íntegra.
2. No Workbench, tentar alterar o manejo 2. O gatilho recusa com "Eventos não podem ser alterados":

   ```sql
   USE agrotrace;
   SET @lote = (SELECT MAX(id) FROM lotes WHERE cultura = 'Couve');
   UPDATE eventos_lote SET dados_canonicos = REPLACE(dados_canonicos, '30 minutos', '90 minutos') WHERE lote_id = @lote AND sequencia = 2;
   ```

3. Remover o gatilho e alterar de novo:

   ```sql
   DROP TRIGGER trg_eventos_lote_bloqueia_update;
   UPDATE eventos_lote SET dados_canonicos = REPLACE(dados_canonicos, '30 minutos', '90 minutos') WHERE lote_id = @lote AND sequencia = 2;
   ```

4. Recarregar a página do lote.

**Esperado:** "Cadeia alterada no manejo 2". A página pública do lote mostra "Registros alterados".

5. Desfazer a alteração e executar `api/database/02_gatilhos.sql`, que recria o gatilho. O lote volta a ficar íntegro:

   ```sql
   UPDATE eventos_lote SET dados_canonicos = REPLACE(dados_canonicos, '90 minutos', '30 minutos') WHERE lote_id = @lote AND sequencia = 2;
   ```

### T3: registro offline

1. Entrar como Maria, esperar "Meus lotes" carregar e desligar a rede.
2. Criar um talhão e, nele, um lote.
3. Registrar um manejo com a data de hoje e depois outro com uma data anterior.
4. Recarregar a página: tudo continua lá, com "5 para enviar" no topo (talhão, lote, plantio e 2 manejos) e "Aguardando envio · sem hash ainda". A etiqueta ainda não aparece.
5. Religar a rede.

**Esperado:** o aviso some sozinho, os 3 manejos ganham hash, o botão Etiqueta aparece e o histórico segue a data do manejo, não a ordem de registro.

### T4: reenvio

1. Com o DevTools aberto em *Network*, registrar um manejo.
2. Na lista, clicar com o botão direito na requisição `sync` do tipo POST e escolher *Copy → Copy as fetch*.
3. Colar no *Console* e apertar Enter. É o mesmo envio, repetido.
4. Abrir a nova requisição `sync` em *Network → Response* e recarregar o lote.

**Esperado:** a resposta traz `"status":"ignorado"`, e o manejo aparece uma vez só no histórico.

### T5: leitura do QR Code

1. Abrir o túnel HTTPS (item 5 de "Como rodar"), com `WEB_URL` no endereço do túnel.
2. Abrir a etiqueta de um lote e lê-la com a câmera de pelo menos dois celulares diferentes, na tela e impressa.

**Esperado:** a página pública abre sem login, com a linha do tempo, o selo e o mapa. Anotar modelo e navegador de cada celular.

### T6: usabilidade

Aplicar com pelo menos 3 pessoas de fora da equipe, de preferência produtores, uma por vez e no celular. Explicar que o teste é do aplicativo e não da pessoa, pedir autorização e não anotar nomes. Ler a tarefa e não ajudar.

| Tarefa | Concluída quando |
|---|---|
| Criar a conta e uma propriedade | "Meus lotes" aparece |
| Criar um talhão e um lote | o lote aparece na lista |
| Registrar uma adubação de 10 kg | o manejo aparece no histórico |
| Corrigir a adubação para 100 kg | a correção aparece com o motivo |
| Mostrar a etiqueta do lote | o QR Code está na tela |

**Esperado:** tarefas concluídas sem ajuda. Para cada pessoa, anotar concluiu ou não, tempo e onde travou.

### T7: correção

1. Registrar uma adubação de 10 kg.
2. No histórico, tocar em **Corrigir** nesse manejo, informar 100 kg e o motivo.
3. Abrir a página pública pelo link da etiqueta.

**Esperado:** o original continua no histórico, riscado e com "Corrigido pelo manejo N"; a correção mostra 100 kg e o motivo; a cadeia está íntegra. A página pública mostra "Corrigido pelo produtor · registro original preservado".

### T8: reescrita da cadeia

1. Registrar um manejo no lote Alface Crespa. João, o dono, recebe o e-mail; o link de prévia aparece no terminal da API. Anotar a sequência e o último hash.
2. No Workbench, remover o gatilho, alterar o manejo 3 e recalcular a cadeia inteira, como faria alguém com acesso ao banco:

   ```sql
   USE agrotrace;
   SET @lote = (SELECT MAX(id) FROM lotes WHERE cultura = 'Alface');
   DROP TRIGGER trg_eventos_lote_bloqueia_update;
   UPDATE eventos_lote SET dados_canonicos = REPLACE(dados_canonicos, 'Capina manual', 'Capina quimica') WHERE lote_id = @lote AND sequencia = 3;
   SET @hash = REPEAT('0', 64);
   UPDATE eventos_lote SET hash_anterior = @hash, hash_atual = (@hash := SHA2(CONCAT(@hash, dados_canonicos), 256)) WHERE lote_id = @lote ORDER BY sequencia;
   ```

3. Recarregar o lote: a tela mostra "Cadeia íntegra", porque a cadeia foi refeita por inteiro.
4. Comparar o último hash com o do e-mail, na mesma sequência:

   ```sql
   SELECT sequencia, hash_atual FROM eventos_lote WHERE lote_id = @lote ORDER BY sequencia DESC LIMIT 1;
   ```

**Esperado:** os hashes são diferentes, e isso denuncia a reescrita que a verificação sozinha não vê.

5. Desfazer, recalcular e executar `api/database/02_gatilhos.sql`. O último hash volta a ser o do e-mail:

   ```sql
   UPDATE eventos_lote SET dados_canonicos = REPLACE(dados_canonicos, 'Capina quimica', 'Capina manual') WHERE lote_id = @lote AND sequencia = 3;
   SET @hash = REPEAT('0', 64);
   UPDATE eventos_lote SET hash_anterior = @hash, hash_atual = (@hash := SHA2(CONCAT(@hash, dados_canonicos), 256)) WHERE lote_id = @lote ORDER BY sequencia;
   ```

### T9: privacidade

1. Abrir a página pública de um lote com o DevTools em *Network* e ver a resposta da requisição `publico/lotes/…`.
2. Procurar os nomes e e-mails dos membros e a coordenada completa do talhão.
3. Como João, em *Minha propriedade → Editar*, desligar a exibição da localização e recarregar a página pública. No fim, ligar de novo.

**Esperado:** nenhum nome, e-mail ou id de membro; latitude e longitude com 2 casas. Com a exibição desligada, `"localizacao":null` e só o município na tela.

### T10: dois membros no mesmo lote

1. Entrar como Maria numa janela e como Pedro na anônima. Desligar a rede nas duas.
2. Cada um registra um manejo no lote Couve Manteiga.
3. Religar a rede de Maria e esperar o envio. Só depois, religar a de Pedro.

**Esperado:** os dois manejos aparecem, cada um com seu autor, e a cadeia está íntegra.

### T11: membro removido

1. Entrar como Pedro na janela anônima, desligar a rede e registrar um manejo.
2. Na outra janela, João remove Pedro em *Minha propriedade*.
3. Religar a rede de Pedro.

**Esperado:** o manejo aparece em "Não enviados", com "Você não é mais membro desta propriedade.", e não existe no histórico visto por João. Para continuar os testes, João gera um convite e Pedro entra de novo com o código.

## Limitações conhecidas

- O aceite de convite não limita o número de tentativas. Com 32⁸ (cerca de 1 trilhão) de códigos possíveis e validade de 7 dias, o risco é baixo.
- O `GET /sync` devolve todo o histórico das propriedades do usuário, o que cresce com o tempo.

## Trabalhos futuros

- Compartilhar um lote entre celulares pelo QR Code, sem internet.
- Limite de tentativas no aceite de convite.
- Sincronização incremental (só o que mudou desde o último `GET /sync`).
