const songRepository = require('../infrastructure/SongRepository');

class GetArtistsUseCase {
    execute() {
        const startTime = performance.now();

        // Busca a lista distinta de artistas do repositório
        const rows = songRepository.getArtists();

        // Mapeia o resultado do banco (array de objetos) para um array simples de strings
        const artists = rows.map(row => row.artist);

        const endTime = performance.now();

        return {
            artists,
            total_artists: artists.length,
            processing_time_ms: Math.round(endTime - startTime)
        };
    }
}

module.exports = new GetArtistsUseCase();
