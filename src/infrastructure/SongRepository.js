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
    getSongById(id) {
        const query = `SELECT vocabulary, full_lyrics FROM songs WHERE id = ?`;
        const stmt = db.prepare(query);
        return stmt.get(parseInt(id, 10));
    }
    getSongsByIds(ids) {
        if (!ids || ids.length === 0) return [];
        const placeholders = ids.map(() => '?').join(',');
        const query = `SELECT id, title, artist, vocabulary, full_lyrics FROM songs WHERE id IN (${placeholders})`;
        const stmt = db.prepare(query);
        return stmt.all(...ids.map(id => parseInt(id, 10)));
    }
    getArtists() {
        const query = `SELECT DISTINCT artist FROM songs WHERE artist IS NOT NULL AND artist != '' ORDER BY artist ASC`;
        const stmt = db.prepare(query);
        return stmt.all();
    }
}

module.exports = new SongRepository();