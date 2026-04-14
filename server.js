const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database setup
const db = new Database(path.join(__dirname, 'cricket.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    team TEXT NOT NULL,
    role TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_date TEXT NOT NULL,
    opponent_team TEXT NOT NULL,
    venue TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS performances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    match_id INTEGER,
    runs_scored INTEGER DEFAULT 0,
    balls_faced INTEGER DEFAULT 0,
    wickets INTEGER DEFAULT 0,
    overs_bowled REAL DEFAULT 0,
    catches INTEGER DEFAULT 0,
    runs_conceded INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
  );
`);

// ==================== PLAYER ROUTES ====================

// Get all players
app.get('/api/players', (req, res) => {
  try {
    const players = db.prepare('SELECT * FROM players ORDER BY created_at DESC').all();
    res.json(players);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get player history
app.get('/api/players/:id/history', (req, res) => {
  try {
    const history = db.prepare(`
      SELECT p.*, m.match_date, m.opponent_team, m.venue
      FROM performances p
      JOIN matches m ON p.match_id = m.id
      WHERE p.player_id = ?
      ORDER BY m.match_date DESC
    `).all(req.params.id);
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get player stats
app.get('/api/players/:id/stats', (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT SUM(runs_scored) as total_runs, SUM(balls_faced) as total_balls, 
             SUM(wickets) as total_wickets, SUM(catches) as total_catches, SUM(overs_bowled) as total_overs,
             SUM(runs_conceded) as total_runs_conceded,
             COUNT(id) as matches_played
      FROM performances 
      WHERE player_id = ?
    `).get(req.params.id);
    res.json(stats || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a player
app.post('/api/players', (req, res) => {
  try {
    const { name, team, role } = req.body;
    if (!name || !team || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const stmt = db.prepare('INSERT INTO players (name, team, role) VALUES (?, ?, ?)');
    const result = stmt.run(name, team, role);
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(player);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a player
app.delete('/api/players/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM players WHERE id = ?');
    stmt.run(req.params.id);
    res.json({ message: 'Player deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== MATCH ROUTES ====================

// Get all matches
app.get('/api/matches', (req, res) => {
  try {
    const matches = db.prepare('SELECT * FROM matches ORDER BY match_date DESC').all();
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a match
app.post('/api/matches', (req, res) => {
  try {
    const { match_date, opponent_team, venue } = req.body;
    if (!match_date || !opponent_team || !venue) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const stmt = db.prepare('INSERT INTO matches (match_date, opponent_team, venue) VALUES (?, ?, ?)');
    const result = stmt.run(match_date, opponent_team, venue);
    const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(match);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a match
app.delete('/api/matches/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM matches WHERE id = ?');
    stmt.run(req.params.id);
    res.json({ message: 'Match deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== PERFORMANCE ROUTES ====================

// Get all performances with player names
app.get('/api/performances', (req, res) => {
  try {
    const performances = db.prepare(`
      SELECT p.*, pl.name as player_name, pl.team as player_team, pl.role as player_role
      FROM performances p
      JOIN players pl ON p.player_id = pl.id
      ORDER BY p.created_at DESC
    `).all();
    res.json(performances);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a performance
app.post('/api/performances', (req, res) => {
  try {
    const { player_id, runs_scored, balls_faced, wickets, overs_bowled, catches, runs_conceded } = req.body;
    if (!player_id) {
      return res.status(400).json({ error: 'Player is required' });
    }
    const stmt = db.prepare(`
      INSERT INTO performances (player_id, runs_scored, balls_faced, wickets, overs_bowled, catches, runs_conceded)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(player_id, runs_scored || 0, balls_faced || 0, wickets || 0, overs_bowled || 0, catches || 0, runs_conceded || 0);
    const perf = db.prepare(`
      SELECT p.*, pl.name as player_name, pl.team as player_team
      FROM performances p
      JOIN players pl ON p.player_id = pl.id
      WHERE p.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json(perf);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a performance
app.delete('/api/performances/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM performances WHERE id = ?');
    stmt.run(req.params.id);
    res.json({ message: 'Performance deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== DASHBOARD STATS ====================

app.get('/api/dashboard', (req, res) => {
  try {
    const totalPlayers = db.prepare('SELECT COUNT(*) as count FROM players').get().count;
    const totalMatches = db.prepare('SELECT COUNT(*) as count FROM matches').get().count;
    const totalPerformances = db.prepare('SELECT COUNT(*) as count FROM performances').get().count;

    const topRunScorers = db.prepare(`
      SELECT pl.name, pl.team, SUM(p.runs_scored) as total_runs, SUM(p.balls_faced) as total_balls,
             ROUND(CASE WHEN SUM(p.balls_faced) > 0 THEN (CAST(SUM(p.runs_scored) AS REAL) / SUM(p.balls_faced)) * 100 ELSE 0 END, 2) as strike_rate,
             COUNT(p.id) as innings
      FROM performances p
      JOIN players pl ON p.player_id = pl.id
      GROUP BY p.player_id
      ORDER BY total_runs DESC
      LIMIT 5
    `).all();

    const topWicketTakers = db.prepare(`
      SELECT pl.name, pl.team, SUM(p.wickets) as total_wickets, SUM(p.overs_bowled) as total_overs,
             SUM(p.runs_conceded) as total_runs_conceded,
             ROUND(CASE WHEN SUM(p.wickets) > 0 THEN CAST(SUM(p.runs_conceded) AS REAL) / SUM(p.wickets) ELSE 0 END, 2) as bowling_average,
             COUNT(p.id) as innings
      FROM performances p
      JOIN players pl ON p.player_id = pl.id
      GROUP BY p.player_id
      HAVING total_wickets > 0
      ORDER BY total_wickets DESC
      LIMIT 5
    `).all();

    const topFielders = db.prepare(`
      SELECT pl.name, pl.team, SUM(p.catches) as total_catches, COUNT(p.id) as innings
      FROM performances p
      JOIN players pl ON p.player_id = pl.id
      GROUP BY p.player_id
      HAVING total_catches > 0
      ORDER BY total_catches DESC
      LIMIT 5
    `).all();

    const teamStats = db.prepare(`
      SELECT pl.team, COUNT(DISTINCT pl.id) as player_count,
             SUM(p.runs_scored) as total_runs,
             SUM(p.wickets) as total_wickets,
             SUM(p.catches) as total_catches
      FROM players pl
      LEFT JOIN performances p ON pl.id = p.player_id
      GROUP BY pl.team
      ORDER BY total_runs DESC
    `).all();

    const recentPerformances = db.prepare(`
      SELECT p.*, pl.name as player_name, pl.team as player_team, pl.role as player_role
      FROM performances p
      JOIN players pl ON p.player_id = pl.id
      ORDER BY p.created_at DESC
      LIMIT 10
    `).all();

    res.json({
      totalPlayers,
      totalMatches,
      totalPerformances,
      topRunScorers,
      topWicketTakers,
      topFielders,
      teamStats,
      recentPerformances
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== DELETE ALL ROUTES ====================

app.delete('/api/delete-all/players', (req, res) => {
  try {
    db.prepare('DELETE FROM players').run();
    res.json({ message: 'All players deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/delete-all/matches', (req, res) => {
  try {
    db.prepare('DELETE FROM matches').run();
    res.json({ message: 'All matches deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/delete-all/performances', (req, res) => {
  try {
    db.prepare('DELETE FROM performances').run();
    res.json({ message: 'All performances deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/delete-all', (req, res) => {
  try {
    db.prepare('DELETE FROM performances').run();
    db.prepare('DELETE FROM matches').run();
    db.prepare('DELETE FROM players').run();
    res.json({ message: 'All records deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve index.html for all non-API routes
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) {
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
  next();
});

app.listen(PORT, () => {
  console.log(`🏏 Cricket Analysis Server running on http://localhost:${PORT}`);
});
