const songRepository = require('../infrastructure/SongRepository');
const getTopWordsUseCase = require('./GetTopWordsUseCase');

class GenerateSentencesUseCase {
    async execute(filters) {
        const startTime = performance.now();
        
        let { song_ids, words_count = 10, temperature = 0.3, ignore_words, sentences = 5 } = filters;
        
        if (!song_ids) {
            throw new Error('O parâmetro song_ids é obrigatório (ex: 1,2,3).');
        }

        // Converter song_ids para array de inteiros
        let idsArray = [];
        if (typeof song_ids === 'string') {
            idsArray = song_ids.split(',').map(id => id.trim()).filter(id => id);
        } else if (Array.isArray(song_ids)) {
            idsArray = song_ids;
        }

        if (idsArray.length === 0) {
            throw new Error('Nenhum ID de música válido fornecido.');
        }

        // 1. Buscar as músicas do usuário
        const songs = songRepository.getSongsByIds(idsArray);
        if (songs.length === 0) {
            throw new Error('Nenhuma música encontrada com os IDs fornecidos.');
        }

        // 2. Extrair vocabulário único e contexto (versos originais)
        const userUniqueWords = new Set();
        const wordContextMap = {}; // word -> { originalVerse, songTitle }

        for (const song of songs) {
            let verses = [];
            if (song.full_lyrics) {
                verses = song.full_lyrics.split('\n').map(v => v.trim()).filter(v => v.length > 0);
            }

            let vocabulary = {};
            try {
                if (song.vocabulary) {
                    vocabulary = JSON.parse(song.vocabulary);
                }
            } catch (e) {
                console.error(`Erro ao fazer parse do vocabulário da música ${song.id}:`, e);
            }

            for (const word of Object.keys(vocabulary)) {
                userUniqueWords.add(word);
                
                // Procurar verso de contexto caso ainda não tenhamos achado em outra música
                if (!wordContextMap[word]) {
                    const irregularVerbs = {
                        'be': ['am', 'is', 'are', 'was', 'were', 'been', 'being'],
                        'have': ['has', 'had', 'having'],
                        'do': ['does', 'did', 'done', 'doing'],
                        'get': ['got', 'gotten', 'getting', 'gets'],
                        'come': ['came', 'comes', 'coming'],
                        'know': ['knew', 'known', 'knows', 'knowing'],
                        'feel': ['felt', 'feels', 'feeling'],
                        'go': ['went', 'gone', 'goes', 'going'],
                        'take': ['took', 'taken', 'takes', 'taking'],
                        'see': ['saw', 'seen', 'sees', 'seeing'],
                        'think': ['thought', 'thinks', 'thinking'],
                        'say': ['said', 'says', 'saying'],
                        'make': ['made', 'makes', 'making'],
                        'find': ['found', 'finds', 'finding'],
                        'tell': ['told', 'tells', 'telling'],
                        'give': ['gave', 'given', 'gives', 'giving'],
                        'want': ['wants', 'wanted', 'wanting'],
                        'like': ['likes', 'liked', 'liking'],
                        'try': ['tries', 'tried', 'trying']
                    };

                    const escapeRegExp = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    let forms = [escapeRegExp(word)];
                    const wLower = word.toLowerCase();
                    
                    if (irregularVerbs[wLower]) {
                        forms.push(...irregularVerbs[wLower]);
                    } else {
                        forms.push(escapeRegExp(word) + 's');
                        forms.push(escapeRegExp(word) + 'es');
                        forms.push(escapeRegExp(word) + 'ed');
                        forms.push(escapeRegExp(word) + 'd');
                        forms.push(escapeRegExp(word) + 'ing');
                    }

                    const formsPattern = forms.join('|');
                    const regex = new RegExp(`(^|\\W)(${formsPattern})(?=\\W|$)`, 'i');
                    const foundVerseIndex = verses.findIndex(verse => regex.test(verse));
                    
                    if (foundVerseIndex !== -1) {
                        const replaceRegex = new RegExp(`(^|\\W)(${formsPattern})(?=\\W|$)`, 'gi');
                        
                        const contextLines = [];
                        if (foundVerseIndex > 0) {
                            contextLines.push(verses[foundVerseIndex - 1]);
                        }
                        
                        const highlightedVerse = verses[foundVerseIndex].replace(replaceRegex, '$1**$2**');
                        contextLines.push(highlightedVerse);
                        
                        if (foundVerseIndex < verses.length - 1) {
                            contextLines.push(verses[foundVerseIndex + 1]);
                        }
                        
                        wordContextMap[word] = {
                            originalVerse: contextLines.join('\n'),
                            songTitle: `${song.title} - ${song.artist}`
                        };
                    }
                }
            }
        }

        if (userUniqueWords.size === 0) {
            return { sentences: [], wordsContext: [] };
        }

        // 3. Obter as palavras mais frequentes GLOBALMENTE
        // Usamos um limite alto para pegar todas as globais
        const topWordsData = getTopWordsUseCase.execute({ limit: 100000, ignore_words });
        
        // 4. Filtrar palavras globais que estejam presentes nas músicas do usuário
        const finalWords = [];
        const globalCounts = {};
        for (const item of topWordsData.topWords) {
            if (userUniqueWords.has(item.word)) {
                finalWords.push(item.word);
                globalCounts[item.word] = item.count;
            }
            if (finalWords.length >= parseInt(words_count, 10)) {
                break;
            }
        }

        if (finalWords.length === 0) {
            return { sentences: [], wordsContext: [] };
        }

        const wordsString = finalWords.join(', ');

        // 5. Montar prompt para o LM Studio
        const systemPrompt = "Você é um professor de inglês rigoroso. Sua tarefa é criar frases coerentes e úteis para estudantes de idiomas utilizando uma lista específica de palavras fornecidas. Regras absolutas: 1) Você deve destacar as palavras fornecidas em negrito usando Markdown (ex: **palavra**). 2) Você deve retornar estritamente um objeto JSON contendo um array chamado 'sentences'. Cada item do array deve ter 'english_sentence' e 'portuguese_translation'. 3) Não utilize palavrões, linguagem ofensiva ou termos inadequados sob nenhuma circunstância. Nenhuma palavra fora do JSON deve ser gerada.";
        const userPrompt = `Crie ${sentences} frases curtas utilizando o máximo possível destas palavras: [${wordsString}].`;

        let parsedJson = { sentences: [] };
        let llmTokensUsed = 0;

        // 6. Chamada para a IA (LM Studio)
        try {
            const response = await fetch('http://127.0.0.1:1234/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: parseFloat(temperature),
                    stream: false
                })
            });

            if (!response.ok) {
                throw new Error(`Erro na Communication com LM Studio - Status: ${response.status}`);
            }

            const data = await response.json();
            const textResponse = data.choices[0]?.message?.content || "";
            llmTokensUsed = data.usage?.total_tokens || 0;

            let cleanJsonString = textResponse.trim();
            if (cleanJsonString.startsWith('```json')) cleanJsonString = cleanJsonString.replace(/^```json/i, '');
            else if (cleanJsonString.startsWith('```')) cleanJsonString = cleanJsonString.replace(/^```/, '');
            if (cleanJsonString.endsWith('```')) cleanJsonString = cleanJsonString.replace(/```$/, '');

            cleanJsonString = cleanJsonString.trim();
            parsedJson = JSON.parse(cleanJsonString);

        } catch (error) {
            console.error('[ERRO] LM_STUDIO_FETCH_ERROR:', error);
            // Em caso de falha da IA, devolvemos apenas o contexto ou lançamos erro
            throw new Error('Falha de conexão com o LM Studio ou resposta inválida. Verifique se o LLM local está rodando.');
        }

        // 7. Montar a resposta com as frases e o contexto (Verso Original)
        const wordsContext = finalWords.map(word => {
            const context = wordContextMap[word] || { originalVerse: "Nenhum verso encontrado", songTitle: "Desconhecido" };
            return {
                word: word,
                originalVerse: context.originalVerse,
                songTitle: context.songTitle,
                globalCount: globalCounts[word] || 0
            };
        });

        const endTime = performance.now();
        parsedJson.wordsContext = wordsContext;
        parsedJson.processing_time_ms = Math.round(endTime - startTime);
        parsedJson.llm_tokens_used = llmTokensUsed;

        return parsedJson;
    }
}

module.exports = new GenerateSentencesUseCase();