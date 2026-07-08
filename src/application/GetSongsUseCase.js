const songRepository = require('../infrastructure/SongRepository');

class GetSongsUseCase {
    execute(filters) {
        const startTime = performance.now();

        const { year, artist, limit = 50, page = 1 } = filters;
        
        const limitNum = parseInt(limit, 10);
        const pageNum = parseInt(page, 10);
        const offset = (pageNum - 1) * limitNum;

        // Delega para a camada de infraestrutura
        const result = songRepository.getSongs({ 
            year, 
            artist, 
            limit: limitNum, 
            offset 
        });

        const endTime = performance.now();

        return {
            data: result,
            processing_time_ms: Math.round(endTime - startTime)
        };
    }
}

module.exports = new GetSongsUseCase();