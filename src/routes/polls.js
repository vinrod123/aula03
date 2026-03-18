const express = require('express');
const { createPoll, getPoll, pollExists, recordVote, getResults } = require('../db');

const router = express.Router();

router.post('/polls', (req, res) => {
  const { title, options } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Título é obrigatório' });
  }
  if (!options || options.length < 2) {
    return res.status(400).json({ error: 'Mínimo de 2 opções' });
  }
  if (options.some(o => !o || !o.trim())) {
    return res.status(400).json({ error: 'Opções não podem ser vazias' });
  }
  try {
    const poll = createPoll(title.trim(), options.map(o => o.trim()));
    return res.status(201).json({ id: poll.id, link: `/poll/${poll.id}` });
  } catch (err) {
    console.error('Erro ao criar enquete:', err);
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

router.post('/polls/:id/vote', (req, res) => {
  const { id } = req.params;
  const cookieKey = 'voted_' + id;

  if (req.cookies[cookieKey]) {
    return res.status(409).json({ error: 'Você já votou nesta enquete' });
  }
  if (!pollExists(id)) {
    return res.status(404).json({ error: 'Enquete não encontrada' });
  }
  const { optionId } = req.body;
  if (!optionId || typeof optionId !== 'number') {
    return res.status(400).json({ error: 'optionId inválido' });
  }
  const result = recordVote(id, optionId);
  if (!result) {
    return res.status(404).json({ error: 'Opção não encontrada' });
  }
  res.cookie(cookieKey, '1', { httpOnly: true });
  return res.status(200).json({ success: true });
});

router.get('/polls/:id', (req, res) => {
  const poll = getPoll(req.params.id);
  if (!poll) return res.status(404).json({ error: 'Enquete não encontrada' });
  return res.json(poll);
});

router.get('/polls/:id/results', (req, res) => {
  const results = getResults(req.params.id);
  if (!results) return res.status(404).json({ error: 'Enquete não encontrada' });
  return res.json(results);
});

module.exports = router;
