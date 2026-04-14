const Database = require('better-sqlite3');
const path = require('path');

console.log('🌱 Starting database seeding...');

const db = new Database(path.join(__dirname, 'cricket.db'));

// Real player data pool to pick from
const playerPool = [
  { name: 'Virat Kohli', team: 'India', role: 'Batsman' },
  { name: 'Rohit Sharma', team: 'India', role: 'Batsman' },
  { name: 'Jasprit Bumrah', team: 'India', role: 'Bowler' },
  { name: 'Hardik Pandya', team: 'India', role: 'All-Rounder' },
  { name: 'Rishabh Pant', team: 'India', role: 'Wicket-Keeper' },
  { name: 'Shubman Gill', team: 'India', role: 'Batsman' },
  { name: 'Suryakumar Yadav', team: 'India', role: 'Batsman' },
  { name: 'Ravindra Jadeja', team: 'India', role: 'All-Rounder' },
  { name: 'Mohammed Siraj', team: 'India', role: 'Bowler' },
  { name: 'KL Rahul', team: 'India', role: 'Wicket-Keeper' },
  { name: 'Steve Smith', team: 'Australia', role: 'Batsman' },
  { name: 'Pat Cummins', team: 'Australia', role: 'Bowler' },
  { name: 'Mitchell Starc', team: 'Australia', role: 'Bowler' },
  { name: 'Glenn Maxwell', team: 'Australia', role: 'All-Rounder' },
  { name: 'David Warner', team: 'Australia', role: 'Batsman' },
  { name: 'Travis Head', team: 'Australia', role: 'Batsman' },
  { name: 'Marnus Labuschagne', team: 'Australia', role: 'Batsman' },
  { name: 'Adam Zampa', team: 'Australia', role: 'Bowler' },
  { name: 'Cameron Green', team: 'Australia', role: 'All-Rounder' },
  { name: 'Josh Hazlewood', team: 'Australia', role: 'Bowler' },
  { name: 'Joe Root', team: 'England', role: 'Batsman' },
  { name: 'Ben Stokes', team: 'England', role: 'All-Rounder' },
  { name: 'Jos Buttler', team: 'England', role: 'Wicket-Keeper' },
  { name: 'Jofra Archer', team: 'England', role: 'Bowler' },
  { name: 'Jonny Bairstow', team: 'England', role: 'Wicket-Keeper' },
  { name: 'Mark Wood', team: 'England', role: 'Bowler' },
  { name: 'Moeen Ali', team: 'England', role: 'All-Rounder' },
  { name: 'Sam Curran', team: 'England', role: 'All-Rounder' },
  { name: 'Harry Brook', team: 'England', role: 'Batsman' },
  { name: 'Adil Rashid', team: 'England', role: 'Bowler' },
  { name: 'Kane Williamson', team: 'New Zealand', role: 'Batsman' },
  { name: 'Trent Boult', team: 'New Zealand', role: 'Bowler' },
  { name: 'Tim Southee', team: 'New Zealand', role: 'Bowler' },
  { name: 'Devon Conway', team: 'New Zealand', role: 'Wicket-Keeper' },
  { name: 'Daryl Mitchell', team: 'New Zealand', role: 'All-Rounder' },
  { name: 'Mitchell Santner', team: 'New Zealand', role: 'All-Rounder' },
  { name: 'Babar Azam', team: 'Pakistan', role: 'Batsman' },
  { name: 'Shaheen Afridi', team: 'Pakistan', role: 'Bowler' },
  { name: 'Mohammad Rizwan', team: 'Pakistan', role: 'Wicket-Keeper' },
  { name: 'Fakhar Zaman', team: 'Pakistan', role: 'Batsman' },
  { name: 'Haris Rauf', team: 'Pakistan', role: 'Bowler' },
  { name: 'Shadab Khan', team: 'Pakistan', role: 'All-Rounder' },
  { name: 'Quinton de Kock', team: 'South Africa', role: 'Wicket-Keeper' },
  { name: 'Kagiso Rabada', team: 'South Africa', role: 'Bowler' },
  { name: 'Aiden Markram', team: 'South Africa', role: 'Batsman' },
  { name: 'Heinrich Klaasen', team: 'South Africa', role: 'Wicket-Keeper' },
  { name: 'David Miller', team: 'South Africa', role: 'Batsman' },
  { name: 'Anrich Nortje', team: 'South Africa', role: 'Bowler' },
  { name: 'Rashid Khan', team: 'Afghanistan', role: 'Bowler' },
  { name: 'Rahmanullah Gurbaz', team: 'Afghanistan', role: 'Wicket-Keeper' },
  { name: 'Mohammad Nabi', team: 'Afghanistan', role: 'All-Rounder' },
  { name: 'Fazalhaq Farooqi', team: 'Afghanistan', role: 'Bowler' },
  { name: 'Shakib Al Hasan', team: 'Bangladesh', role: 'All-Rounder' },
  { name: 'Mustafizur Rahman', team: 'Bangladesh', role: 'Bowler' },
  { name: 'Kusal Mendis', team: 'Sri Lanka', role: 'Wicket-Keeper' },
  { name: 'Wanindu Hasaranga', team: 'Sri Lanka', role: 'All-Rounder' },
  { name: 'Matheesha Pathirana', team: 'Sri Lanka', role: 'Bowler' }
];

const venues = [
  'Wankhede Stadium, Mumbai', 'Eden Gardens, Kolkata', 'MCG, Melbourne',
  "Lord's, London", 'SCG, Sydney', 'Narendra Modi Stadium, Ahmedabad',
  'Gabba, Brisbane', 'Newlands, Cape Town', 'Auckland, NZ'
];

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

try {
  // Clear existing data to avoid duplicates (optional, but good for clean seed)
  db.prepare('DELETE FROM performances').run();
  db.prepare('DELETE FROM matches').run();
  db.prepare('DELETE FROM players').run();

  // Begin transaction for faster inserts
  const insertPlayer = db.prepare('INSERT INTO players (name, team, role) VALUES (?, ?, ?)');
  const insertMatch = db.prepare('INSERT INTO matches (match_date, opponent_team, venue) VALUES (?, ?, ?)');
  const insertPerformance = db.prepare('INSERT INTO performances (player_id, match_id, runs_scored, balls_faced, wickets, overs_bowled, catches, runs_conceded) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');

  const transaction = db.transaction(() => {
    // 1. Insert Players
    const playerIds = [];
    for (const poolPlayer of playerPool) {
        const result = insertPlayer.run(poolPlayer.name, poolPlayer.team, poolPlayer.role);
        playerIds.push({ id: result.lastInsertRowid, team: poolPlayer.team, role: poolPlayer.role });
    }
    console.log(`✅ Inserted ${playerPool.length} players`);

    // 2. Insert 100 Matches
    const matchIds = [];
    const dateNow = new Date();
    for (let i = 0; i < 100; i++) {
      const matchDate = new Date(dateNow - getRandomInt(1, 1000) * 24 * 60 * 60 * 1000); // Random date in past
      const dateStr = matchDate.toISOString().split('T')[0];
      const opponent = playerPool[getRandomInt(0, playerPool.length - 1)].team;
      const venue = venues[getRandomInt(0, venues.length - 1)];
      
      const result = insertMatch.run(dateStr, opponent, venue);
      matchIds.push(result.lastInsertRowid);
    }
    console.log(`✅ Inserted 100 matches`);

    // 3. Insert 500 Performances
    for (let i = 0; i < 500; i++) {
      const player = playerIds[getRandomInt(0, playerIds.length - 1)];
      const matchId = matchIds[getRandomInt(0, matchIds.length - 1)];
      
      let runs = 0, balls = 0, wickets = 0, overs = 0, catches = 0, conceded = 0;

      if (player.role === 'Batsman' || player.role === 'Wicket-Keeper') {
        runs = getRandomInt(0, 150);
        balls = Math.floor(runs * (getRandomInt(60, 180) / 100)); // Reasonable SR
        if(balls === 0 && runs > 0) balls = 1;
        catches = getRandomInt(0, 3);
      } else if (player.role === 'Bowler') {
        overs = getRandomInt(1, 10);
        conceded = Math.floor(overs * getRandomInt(3, 10));
        wickets = getRandomInt(0, 5);
        runs = getRandomInt(0, 30);
        balls = Math.floor(runs * 1.5);
        catches = getRandomInt(0, 2);
      } else { // All-Rounder
        runs = getRandomInt(0, 100);
        balls = Math.floor(runs * (getRandomInt(80, 150) / 100));
        overs = getRandomInt(1, 10);
        conceded = Math.floor(overs * getRandomInt(4, 9));
        wickets = getRandomInt(0, 4);
        catches = getRandomInt(0, 2);
      }

      insertPerformance.run(player.id, matchId, runs, balls, wickets, overs, catches, conceded);
    }
    console.log(`✅ Inserted 500 performance records`);
  });

  transaction();
  console.log('🎉 Seeding completed successfully!');
} catch (error) {
  console.error('❌ Seeding failed:', error);
}

db.close();
