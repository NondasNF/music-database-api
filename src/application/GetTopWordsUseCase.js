const songRepository = require('../infrastructure/SongRepository');

class GetTopWordsUseCase {
    execute(filters) {
        const startTime = performance.now();

        const defaultIgnoreWords = "oh,yeah,ooh,ah,baby,la,na,uh,wanna,gonna,cause,em";
        const { year, artist, limit = 100, ignore_words } = filters;
        
        let mergedIgnore = defaultIgnoreWords;
        if (ignore_words && ignore_words.trim().length > 0) {
            mergedIgnore += "," + ignore_words;
        }

        // Cria um Set O(1) nativo do JS para busca ultrarrápida (limpando espaços vazios)
        const ignoredSet = new Set(
            mergedIgnore.split(',').map(w => w.trim().toLowerCase()).filter(w => w)
        );

        // 1. Busca os dicionários brutos na infraestrutura
        const rows = songRepository.getSongsForVocabulary({ year, artist });
        
        const wordCounts = {};
        let totalTokens = 0;
        const uniqueWords = new Set();

        // 2. Agrega os valores
        for (const row of rows) {
            if (!row.vocabulary) continue;
            
            try {
                const vocab = JSON.parse(row.vocabulary);
                for (const [word, count] of Object.entries(vocab)) {
                    // Se a palavra estiver na blacklist, ignoramos antes de agregar métricas
                    if (ignoredSet.has(word.toLowerCase())) {
                        continue;
                    }

                    totalTokens += count;
                    uniqueWords.add(word);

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
        const topWords = Object.entries(wordCounts)
            .map(([word, count]) => ({ word, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, parseInt(limit, 10));

        const endTime = performance.now();

        return {
            totalTokens,
            uniqueVocabularySize: uniqueWords.size,
            topWords,
            processing_time_ms: Math.round(endTime - startTime)
        };
    }
}

module.exports = new GetTopWordsUseCase();