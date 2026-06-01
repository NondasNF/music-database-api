const express = require('express');
const cors = require('cors');
const setupRoutes = require('../presentation/routes');

const app = express();

app.use(cors());
app.use(express.json());

// Inicializa as rotas da aplicação
setupRoutes(app);

module.exports = app;