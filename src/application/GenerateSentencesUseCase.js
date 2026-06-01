const getTopWordsUseCase = require('./GetTopWordsUseCase');

class GenerateSentencesUseCase {
    async execute(filters) {
        // Aceitar também 'words_count', com fallback ao default 10 se não for fornecido
        const { year, words_count = 10 } = filters;
        
        // Passo A: Obter o top words usando o UseCase existente
        const topWordsObjects = getTopWordsUseCase.execute({ year, limit: words_count });
        
        // Extrair apenas o array de strings
        const wordsArray = topWordsObjects.map(item => item.word);
        
        if (wordsArray.length === 0) {
            return { sentences: [] };
        }

        const wordsString = wordsArray.join(', ');

        const systemPrompt = "Você é um professor de inglês rigoroso. Sua tarefa é criar frases coerentes e úteis para estudantes de idiomas utilizando uma lista específica de palavras fornecidas. Regras absolutas: 1) Você deve destacar as palavras fornecidas em negrito usando Markdown (ex: **palavra**). 2) Você deve retornar estritamente um objeto JSON contendo um array chamado 'sentences'. Cada item do array deve ter 'english_sentence' e 'portuguese_translation'. Nenhuma palavra fora do JSON deve ser gerada.";
        
        const userPrompt = `Crie 5 frases utilizando o máximo possível destas palavras: [${wordsString}].`;

        // Passo B: Requisição HTTP POST para o LM Studio (fetch nativo do Node.js)
        try {
            const response = await fetch('http://127.0.0.1:1234/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: 0.3,
                    stream: false
                })
            });

            if (!response.ok) {
                throw new Error(`Erro na Communication com LM Studio - Status: ${response.status}`);
            }

            const data = await response.json();
            const textResponse = data.choices[0]?.message?.content || "";

            // Tratamento: limpar backticks do Markdown caso a LLM retorne-os
            let cleanJsonString = textResponse.trim();
            if (cleanJsonString.startsWith('```json')) {
                cleanJsonString = cleanJsonString.replace(/^```json/i, '');
            } else if (cleanJsonString.startsWith('```')) {
                cleanJsonString = cleanJsonString.replace(/^```/, '');
            }
            if (cleanJsonString.endsWith('```')) {
                cleanJsonString = cleanJsonString.replace(/```$/, '');
            }

            cleanJsonString = cleanJsonString.trim();

            const parsedJson = JSON.parse(cleanJsonString);
            return parsedJson;

        } catch (error) {
            console.error('[ERRO] LM_STUDIO_FETCH_ERROR:', error);
            throw new Error('Falha de conexão com o LM Studio ou resposta inválida. Verifique se o LLM local está rodando em http://127.0.0.1:1234');
        }
    }
}

module.exports = new GenerateSentencesUseCase();