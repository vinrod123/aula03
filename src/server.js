const express      = require('express');
const cookieParser = require('cookie-parser');
const pollsRouter  = require('./routes/polls');

const app  = express();
const PORT = process.env.PORT || 3000;

// middleware de log ANTES das rotas (captura todos os requests)
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use(express.json());
app.use(cookieParser());
app.use('/api', pollsRouter);
app.use(express.static('public'));
app.get('/poll/:id', (req, res) => res.sendFile('poll.html', { root: 'public' }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
