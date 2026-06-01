# Music Database API

API REST construída seguindo os princípios de Clean Architecture para consulta num banco de dados de músicas e extração das palavras mais frequentes nas letras.

## Estrutura do Projeto

O projeto é dividido em camadas baseadas em Clean Architecture:
- `src/presentation/` - Controladores, roteamento (Express) e manipulação de requisições HTTP.
- `src/application/` - Casos de uso, orquestração das regras de negócio.
- `src/infrastructure/` - Comunicação com sistemas externos, como o banco de dados via SQLite (`better-sqlite3`) e repositórios.
- `src/main/` - Inicialização do aplicativo (Setup do servidor).

## Pré-requisitos
- Node.js (v18+ recomendado)
- NPM (ou Yarn)

## Como rodar o projeto

1. Instale as dependências:
```bash
npm install
```

2. Inicie a aplicação:

**Modo de desenvolvimento (utiliza o nodemon para recarregar com alterações de arquivos):**
```bash
npm run dev
```

**Modo de produção:**
```bash
npm start
```

## Rotas da API

Abaixo estão as rotas disponíveis nesta API com seus respectivos parâmetros para consulta.

### 1. Obter músicas
`GET /api/songs`

Retorna uma lista paginada de músicas armazenadas no banco de dados. 

**Query Parameters (opcionais):**
- `year` (String): Filtra músicas pelo seu ano de lançamento.
- `artist` (String): Filtra músicas por um determinado artista ou autor. 
- `limit` (Number): Quantidade de registros por página. O padrão é `50`.
- `page` (Number): Número da página para a paginação. O padrão é `1`.

**Exemplo de Requisição:**
```http
GET /api/songs?artist=Radiohead&year=1997&limit=20&page=1
```

---

### 2. Obter vocabulário mais usado (Top Words)
`GET /api/words`

Analisa as letras das músicas filtradas e retorna as palavras mais repetidas agregadas de forma descendente.

**Query Parameters (opcionais):**
- `year` (String): Analisa as palavras das músicas em um ano específico.
- `artist` (String): Analisa as palavras mais cantadas por um artista específico.
- `limit` (Number): Quantidade de palavras (top words) a serem retornadas. O padrão é as top `100`.

**Exemplo de Requisição:**
```http
GET /api/words?year=2010&limit=10
```

## Stack Tecnológica
- [Node.js](https://nodejs.org/en/)
- [Express.js](https://expressjs.com/) (Web Framework)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) (Driver de alta performance para SQLite)
- [CORS](https://www.npmjs.com/package/cors) e [Dotenv](https://www.npmjs.com/package/dotenv)