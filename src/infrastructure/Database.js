const Database = require('better-sqlite3');
const path = require('path');

class SQLiteDatabase {
    constructor() {
        // Resolve o caminho para database.sqlite na raiz do projeto
        const dbPath = path.resolve(__dirname, '../../database/database.sqlite');
        // Abre em modo leitura por ser apenas uma API de consultas
        this.db = new Database(dbPath, { readonly: true });
    }

    getConnection() {
        return this.db;
    }
}

module.exports = new SQLiteDatabase();