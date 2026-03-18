const Database = require('better-sqlite3');
const path     = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/polls.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS polls (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS options (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id  TEXT NOT NULL,
    label    TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (poll_id) REFERENCES polls(id)
  );

  CREATE TABLE IF NOT EXISTS votes (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    option_id INTEGER NOT NULL,
    poll_id   TEXT NOT NULL,
    voted_at  TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (option_id) REFERENCES options(id),
    FOREIGN KEY (poll_id)   REFERENCES polls(id)
  );

  CREATE INDEX IF NOT EXISTS idx_options_poll_id ON options(poll_id);
  CREATE INDEX IF NOT EXISTS idx_votes_poll_id   ON votes(poll_id);
  CREATE INDEX IF NOT EXISTS idx_votes_option_id ON votes(option_id);
`);

function createPoll(title, options) {
  const id = uuidv4();
  const insertPoll = db.prepare(
    'INSERT INTO polls (id, title) VALUES (?, ?)'
  );
  const insertOption = db.prepare(
    'INSERT INTO options (poll_id, label, position) VALUES (?, ?, ?)'
  );
  const transaction = db.transaction((title, options) => {
    insertPoll.run(id, title);
    options.forEach((label, index) => {
      insertOption.run(id, label, index);
    });
    return { id, title };
  });
  return transaction(title, options);
}

function getPoll(id) {
  const poll = db.prepare('SELECT * FROM polls WHERE id = ?').get(id);
  if (!poll) return null;
  const options = db.prepare(
    'SELECT id, label, position FROM options WHERE poll_id = ? ORDER BY position'
  ).all(id);
  return { ...poll, options };
}

function pollExists(id) {
  const row = db.prepare('SELECT COUNT(*) as count FROM polls WHERE id = ?').get(id);
  return row.count > 0;
}

function recordVote(pollId, optionId) {
  // Verificar que a opção pertence ao poll
  const option = db.prepare(
    'SELECT id FROM options WHERE id = ? AND poll_id = ?'
  ).get(optionId, pollId);
  if (!option) return null;

  db.prepare(
    'INSERT INTO votes (option_id, poll_id) VALUES (?, ?)'
  ).run(optionId, pollId);
  return true;
}

function getResults(pollId) {
  const poll = db.prepare('SELECT title FROM polls WHERE id = ?').get(pollId);
  if (!poll) return null;

  const rows = db.prepare(`
    SELECT o.label, COUNT(v.id) AS votes
    FROM options o
    LEFT JOIN votes v ON v.option_id = o.id
    WHERE o.poll_id = ?
    GROUP BY o.id
    ORDER BY o.position
  `).all(pollId);

  const total = rows.reduce((sum, r) => sum + r.votes, 0);
  const options = rows.map(r => ({
    label: r.label,
    votes: r.votes,
    percent: total > 0 ? Math.round(r.votes / total * 100) : 0
  }));

  return { title: poll.title, options };
}

module.exports = { db, createPoll, getPoll, pollExists, recordVote, getResults };
