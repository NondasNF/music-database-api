const songRepository = require('../infrastructure/SongRepository');

class GetSongsUseCase {
    execute(filters) {
        const { year, artist, limit = 50, page = 1 } = filters;
        
        const limitNum = parseInt(limit, 10);
        const pageNum = parseInt(page, 10);
        const offset = (pageNum - 1) * limitNum;

        // Delega para a camada de infraestrutura
        return songRepository.getSongs({ 
            year, 
            artist, 
            limit: limitNum, 
            offset 
        });
    }
}

module.exports = new GetSongsUseCase();