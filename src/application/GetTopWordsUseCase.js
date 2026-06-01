const songRepository = require('../infrastructure/SongRepository');

class GetTopWordsUseCase {
    execute(filters) {
        const { year, artist, limit = 100 } = filters;
        
        // 1. Busca os dicionários brutos na infraestrutura
        const rows = songRepository.getSongsForVocabulary({ year, artist });
        
        const wordCounts = {};

        // 2. Agrega os valores
        for (const row of rows) {
            if (!row.vocabulary) continue;
            
            try {
                const vocab = JSON.parse(row.vocabulary);
                for (const [word, count] of Object.entries(vocab)) {
                    if (wordCounts[word]) {
                        wordCounts[word] += count;
                    } else {
                        wordCounts[word] = count;
                    }
                }
            } catch (err) {
                console.error("Erro ao fazer parse do vocabulário de uma música", err);
            }
        }

        // 3. Ordena e limita (Regra de Negócio)
        return Object.entries(wordCounts)
            .map(([word, count]) => ({ word, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, parseInt(limit, 10));
    }
}

module.exports = new GetTopWordsUseCase();