const getSongsUseCase = require('../application/GetSongsUseCase');
const getTopWordsUseCase = require('../application/GetTopWordsUseCase');
const generateSentencesUseCase = require('../application/GenerateSentencesUseCase');

class SongController {
    getSongs(req, res) {
        try {
            const result = getSongsUseCase.execute(req.query);
            res.json(result);
        } catch (error) {
            console.error('[ERRO] SongController.getSongs:', error);
            res.status(500).json({ error: 'Erro interno ao buscar as músicas.' });
        }
    }

    getTopWords(req, res) {
        try {
            const result = getTopWordsUseCase.execute(req.query);
            res.json(result);
        } catch (error) {
            console.error('[ERRO] SongController.getTopWords:', error);
            res.status(500).json({ error: 'Erro interno ao processar o vocabulário.' });
        }
    }

    async generateSentences(req, res) {
        try {
            const result = await generateSentencesUseCase.execute(req.query);
            res.json(result);
        } catch (error) {
            console.error('[ERRO] SongController.generateSentences:', error);
            res.status(500).json({ error: error.message || 'Erro interno ao processar com LM Studio.' });
        }
    }
}

module.exports = new SongController();