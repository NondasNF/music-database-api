const songController = require('./SongController');

module.exports = (app) => {
    app.get('/api/artists', (req, res) => songController.getArtists(req, res));
    app.get('/api/songs', (req, res) => songController.getSongs(req, res));
    app.get('/api/words', (req, res) => songController.getTopWords(req, res));
    app.get('/api/generate-sentences', (req, res) => songController.generateSentences(req, res));
};