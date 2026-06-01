const db = require('./Database').getConnection();

class SongRepository {
    getSongs({ year, artist, limit, offset }) {
        let query = `SELECT id, year, rank, title, artist FROM songs WHERE 1=1`;
        const params = [];

        if (year) {
            query += ` AND year = ?`;
            params.push(parseInt(year, 10));
        }

        if (artist) {
            query += ` AND artist LIKE ?`;
            params.push(`%${artist}%`);
        }

        query += ` LIMIT ? OFFSET ?`;
        params.push(parseInt(limit, 10), parseInt(offset, 10));

        const stmt = db.prepare(query);
        return stmt.all(...params);
    }

    getSongsForVocabulary({ year, artist }) {
        let query = `SELECT vocabulary FROM songs WHERE 1=1`;
        const params = [];

        if (year) {
            query += ` AND year = ?`;
            params.push(parseInt(year, 10));
        }

        if (artist) {
            query += ` AND artist LIKE ?`;
            params.push(`%${artist}%`);
        }

        const stmt = db.prepare(query);
        return stmt.all(...params);
    }
}

module.exports = new SongRepository();