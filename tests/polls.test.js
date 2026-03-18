jest.mock('../src/db', () => require('./mocks/db.mock'));

const request = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');
const pollsRouter = require('../src/routes/polls');
const db = require('../src/db');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api', pollsRouter);
  return app;
}

beforeEach(() => {
  jest.clearAllMocks();
});

// --- Story 1.2: POST /api/polls ---

describe('POST /api/polls', () => {
  test('happy path → 201 com id e link', async () => {
    db.createPoll.mockReturnValue({ id: 'abc-123', title: 'Qual linguagem?' });
    const res = await request(buildApp())
      .post('/api/polls')
      .send({ title: 'Qual linguagem?', options: ['JavaScript', 'Python'] });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('abc-123');
    expect(res.body.link).toBe('/poll/abc-123');
  });

  test('sem título → 400', async () => {
    const res = await request(buildApp())
      .post('/api/polls')
      .send({ title: '', options: ['A', 'B'] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Título é obrigatório');
  });

  test('com 1 opção → 400', async () => {
    const res = await request(buildApp())
      .post('/api/polls')
      .send({ title: 'Test', options: ['Apenas uma'] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Mínimo de 2 opções');
  });

  test('com opção vazia → 400', async () => {
    const res = await request(buildApp())
      .post('/api/polls')
      .send({ title: 'Test', options: ['A', ''] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Opções não podem ser vazias');
  });
});

// --- Story 2.1: POST /api/polls/:id/vote ---

describe('POST /api/polls/:id/vote', () => {
  test('happy path → 200 { success: true }', async () => {
    db.pollExists.mockReturnValue(true);
    db.recordVote.mockReturnValue(true);
    const res = await request(buildApp())
      .post('/api/polls/poll-1/vote')
      .send({ optionId: 1 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('poll inexistente → 404', async () => {
    db.pollExists.mockReturnValue(false);
    const res = await request(buildApp())
      .post('/api/polls/nonexistent/vote')
      .send({ optionId: 1 });
    expect(res.status).toBe(404);
  });

  test('com cookie já setado → 409', async () => {
    const res = await request(buildApp())
      .post('/api/polls/poll-1/vote')
      .set('Cookie', 'voted_poll-1=1')
      .send({ optionId: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Você já votou nesta enquete');
  });

  test('optionId inválido (não pertence ao poll) → 404', async () => {
    db.pollExists.mockReturnValue(true);
    db.recordVote.mockReturnValue(null);
    const res = await request(buildApp())
      .post('/api/polls/poll-1/vote')
      .send({ optionId: 999 });
    expect(res.status).toBe(404);
  });
});

// --- Story 2.2: GET /api/polls/:id and GET /api/polls/:id/results ---

describe('GET /api/polls/:id', () => {
  test('enquete existente → 200', async () => {
    db.getPoll.mockReturnValue({ id: 'abc', title: 'Test', options: [] });
    const res = await request(buildApp()).get('/api/polls/abc');
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('abc');
  });

  test('enquete inexistente → 404', async () => {
    db.getPoll.mockReturnValue(null);
    const res = await request(buildApp()).get('/api/polls/nope');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/polls/:id/results', () => {
  test('com votos → 200 com percent calculado', async () => {
    db.getResults.mockReturnValue({
      title: 'Test',
      options: [
        { label: 'A', votes: 3, percent: 75 },
        { label: 'B', votes: 1, percent: 25 }
      ]
    });
    const res = await request(buildApp()).get('/api/polls/abc/results');
    expect(res.status).toBe(200);
    expect(res.body.options[0].percent).toBe(75);
  });

  test('sem votos → 200 com percent 0', async () => {
    db.getResults.mockReturnValue({
      title: 'Test',
      options: [
        { label: 'A', votes: 0, percent: 0 },
        { label: 'B', votes: 0, percent: 0 }
      ]
    });
    const res = await request(buildApp()).get('/api/polls/abc/results');
    expect(res.status).toBe(200);
    expect(res.body.options[0].percent).toBe(0);
  });

  test('enquete inexistente → 404', async () => {
    db.getResults.mockReturnValue(null);
    const res = await request(buildApp()).get('/api/polls/nope/results');
    expect(res.status).toBe(404);
  });
});
