// ====================================
// CricketIQ - Frontend Application
// ====================================

const API = '';

// =========== STATE ===========
let currentPage = 'dashboard';
let comparisonChartInstance = null; // Store chart instance to destroy it before re-rendering

// =========== DOM READY ===========
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initForms();
  initDashboardFeatures();
  setCurrentDate();
  loadDashboard();
  loadPlayers();
  loadMatches();
  loadPerformances();
});

// =========== NAVIGATION ===========
function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link');
  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      switchPage(page);
      // Close sidebar on mobile
      sidebar.classList.remove('open');
    });
  });

  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });

  // Close sidebar when clicking outside on mobile
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 900 && !sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
      sidebar.classList.remove('open');
    }
  });
}

function switchPage(page) {
  currentPage = page;

  // Update nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });

  // Update pages
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
  });
  document.getElementById(`page-${page}`).classList.add('active');

  // Update header
  const titles = {
    dashboard: { title: 'Dashboard', subtitle: 'Overview of cricket statistics and analytics' },
    players: { title: 'Add Player', subtitle: 'Register players and manage your squad' },
    matches: { title: 'Add Match', subtitle: 'Record matches and fixtures' },
    performance: { title: 'Add Performance', subtitle: 'Track individual player performances' },
    delete: { title: 'Delete Records', subtitle: 'Manage and clean up your database' }
  };

  document.getElementById('page-title').textContent = titles[page].title;
  document.getElementById('page-subtitle').textContent = titles[page].subtitle;

  // Reload data when switching to certain pages
  if (page === 'dashboard') loadDashboard();
  if (page === 'performance') loadPlayerOptions();
}

function setCurrentDate() {
  const now = new Date();
  const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
  document.getElementById('current-date').textContent = now.toLocaleDateString('en-US', options);
}

// =========== FORMS ===========
function initForms() {
  // Player form
  document.getElementById('player-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('player-name').value.trim();
    const team = document.getElementById('player-team').value.trim();
    const role = document.getElementById('player-role').value;

    if (!name || !team || !role) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    try {
      const res = await fetch(`${API}/api/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, team, role })
      });

      if (!res.ok) throw new Error('Failed to save player');
      
      showToast(`${name} added successfully!`, 'success');
      e.target.reset();
      loadPlayers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Match form
  document.getElementById('match-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const match_date = document.getElementById('match-date').value;
    const opponent_team = document.getElementById('opponent-team').value.trim();
    const venue = document.getElementById('match-venue').value.trim();

    if (!match_date || !opponent_team || !venue) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    try {
      const res = await fetch(`${API}/api/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ match_date, opponent_team, venue })
      });

      if (!res.ok) throw new Error('Failed to save match');
      
      showToast('Match added successfully!', 'success');
      e.target.reset();
      loadMatches();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Performance form
  document.getElementById('performance-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const player_id = document.getElementById('perf-player').value;
    const runs_scored = parseInt(document.getElementById('perf-runs').value) || 0;
    const balls_faced = parseInt(document.getElementById('perf-balls').value) || 0;
    const wickets = parseInt(document.getElementById('perf-wickets').value) || 0;
    const overs_bowled = parseFloat(document.getElementById('perf-overs').value) || 0;
    const catches = parseInt(document.getElementById('perf-catches').value) || 0;
    const runs_conceded = parseInt(document.getElementById('perf-runs-conceded').value) || 0;

    if (!player_id) {
      showToast('Please select a player', 'error');
      return;
    }

    try {
      const res = await fetch(`${API}/api/performances`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_id, runs_scored, balls_faced, wickets, overs_bowled, catches, runs_conceded })
      });

      if (!res.ok) throw new Error('Failed to save performance');
      
      showToast('Performance recorded successfully!', 'success');
      e.target.reset();
      document.getElementById('perf-player').value = '';
      loadPerformances();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function initDashboardFeatures() {
  // Player History Search
  const searchSelect = document.getElementById('search-player-select');
  searchSelect.addEventListener('change', async (e) => {
    const playerId = e.target.value;
    const body = document.getElementById('player-history-body');
    
    if (!playerId) {
      body.innerHTML = '<tr><td colspan="9" class="empty-state">Select a player above to see match history</td></tr>';
      return;
    }

    try {
      const res = await fetch(`${API}/api/players/${playerId}/history`);
      const history = await res.json();

      if (history.length === 0) {
        body.innerHTML = '<tr><td colspan="9" class="empty-state">No performance data found for this player</td></tr>';
        return;
      }

      body.innerHTML = history.map(p => {
        const date = new Date(p.match_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        const sr = p.balls_faced > 0 ? ((p.runs_scored / p.balls_faced) * 100).toFixed(1) : '0.0';
        return `
          <tr class="animate-in delay-1">
            <td>${date}</td>
            <td>${escapeHtml(p.opponent_team)}</td>
            <td>${escapeHtml(p.venue)}</td>
            <td><strong>${p.runs_scored}</strong></td>
            <td>${p.balls_faced}</td>
            <td>${sr}</td>
            <td><strong>${p.wickets}</strong></td>
            <td>${p.overs_bowled}</td>
            <td>${p.catches}</td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      console.error('Failed to load player history:', err);
      showToast('Error loading player history', 'error');
    }
  });

  // Player Compare
  const btnCompare = document.getElementById('btn-compare');
  btnCompare.addEventListener('click', async () => {
    const p1 = document.getElementById('compare-player-1').value;
    const p2 = document.getElementById('compare-player-2').value;
    const p1Name = document.getElementById('compare-player-1').options[document.getElementById('compare-player-1').selectedIndex].text.split(' (')[0];
    const p2Name = document.getElementById('compare-player-2').options[document.getElementById('compare-player-2').selectedIndex].text.split(' (')[0];

    if (!p1 || !p2) {
      showToast('Please select two players to compare', 'error');
      return;
    }
    if (p1 === p2) {
      showToast('Please select two different players', 'error');
      return;
    }

    try {
      const [res1, res2] = await Promise.all([
        fetch(`${API}/api/players/${p1}/stats`),
        fetch(`${API}/api/players/${p2}/stats`)
      ]);
      const stats1 = await res1.json();
      const stats2 = await res2.json();

      renderComparisonChart(p1Name, p2Name, stats1, stats2);
    } catch (err) {
      console.error('Failed to load comparison stats:', err);
      showToast('Error loading compare stats', 'error');
    }
  });
}

function renderComparisonChart(name1, name2, stats1, stats2) {
  const ctx = document.getElementById('comparisonChart').getContext('2d');
  
  if (comparisonChartInstance) {
    comparisonChartInstance.destroy();
  }

  // Pre-process stats (handle nulls if they haven't played)
  const data1 = [
    stats1.total_runs || 0,
    stats1.total_wickets || 0,
    stats1.total_catches || 0,
    stats1.matches_played || 0
  ];
  
  const data2 = [
    stats2.total_runs || 0,
    stats2.total_wickets || 0,
    stats2.total_catches || 0,
    stats2.matches_played || 0
  ];

  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = "'Inter', sans-serif";

  comparisonChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Total Runs', 'Total Wickets', 'Total Catches', 'Matches Played'],
      datasets: [
        {
          label: name1,
          data: data1,
          backgroundColor: 'rgba(99, 102, 241, 0.8)', // Primary accent
          borderColor: 'rgb(99, 102, 241)',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: name2,
          data: data2,
          backgroundColor: 'rgba(6, 182, 212, 0.8)', // Secondary accent
          borderColor: 'rgb(6, 182, 212)',
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(255, 255, 255, 0.1)' }
        },
        x: {
          grid: { display: false }
        }
      },
      plugins: {
        legend: {
          labels: { color: '#f1f5f9' }
        }
      }
    }
  });
}

// =========== DATA LOADING ===========

async function loadDashboard() {
  try {
    const res = await fetch(`${API}/api/dashboard`);
    const data = await res.json();

    // Animate stat numbers
    animateNumber('total-players', data.totalPlayers);
    animateNumber('total-matches', data.totalMatches);
    animateNumber('total-performances', data.totalPerformances);

    // Top Run Scorers
    const runContainer = document.getElementById('top-run-scorers');
    if (data.topRunScorers.length === 0) {
      runContainer.innerHTML = '<p class="empty-state">No performance data yet</p>';
    } else {
      runContainer.innerHTML = data.topRunScorers.map((p, i) => `
        <div class="leaderboard-item animate-in delay-${i + 1}">
          <div class="leaderboard-rank ${i < 3 ? 'rank-' + (i + 1) : 'rank-other'}">${i + 1}</div>
          <div class="leaderboard-info">
            <div class="leaderboard-name">${escapeHtml(p.name)}</div>
            <div class="leaderboard-team">${escapeHtml(p.team)} · ${p.innings} inn · SR: ${p.strike_rate}</div>
          </div>
          <div style="text-align:right">
            <div class="leaderboard-stat">${p.total_runs}</div>
            <div class="leaderboard-stat-label">runs</div>
          </div>
        </div>
      `).join('');
    }

    // Top Wicket Takers
    const wicketContainer = document.getElementById('top-wicket-takers');
    if (data.topWicketTakers.length === 0) {
      wicketContainer.innerHTML = '<p class="empty-state">No performance data yet</p>';
    } else {
      wicketContainer.innerHTML = data.topWicketTakers.map((p, i) => `
        <div class="leaderboard-item animate-in delay-${i + 1}">
          <div class="leaderboard-rank ${i < 3 ? 'rank-' + (i + 1) : 'rank-other'}">${i + 1}</div>
          <div class="leaderboard-info">
            <div class="leaderboard-name">${escapeHtml(p.name)}</div>
            <div class="leaderboard-team">${escapeHtml(p.team)} · ${p.innings} inn · Avg: ${p.bowling_average}</div>
          </div>
          <div style="text-align:right">
            <div class="leaderboard-stat">${p.total_wickets}</div>
            <div class="leaderboard-stat-label">wickets</div>
          </div>
        </div>
      `).join('');
    }

    // Top Fielders
    const fielderContainer = document.getElementById('top-fielders');
    if (data.topFielders.length === 0) {
      fielderContainer.innerHTML = '<p class="empty-state">No performance data yet</p>';
    } else {
      fielderContainer.innerHTML = data.topFielders.map((p, i) => `
        <div class="leaderboard-item animate-in delay-${i + 1}">
          <div class="leaderboard-rank ${i < 3 ? 'rank-' + (i + 1) : 'rank-other'}">${i + 1}</div>
          <div class="leaderboard-info">
            <div class="leaderboard-name">${escapeHtml(p.name)}</div>
            <div class="leaderboard-team">${escapeHtml(p.team)} · ${p.innings} inn</div>
          </div>
          <div style="text-align:right">
            <div class="leaderboard-stat">${p.total_catches}</div>
            <div class="leaderboard-stat-label">catches</div>
          </div>
        </div>
      `).join('');
    }

    // Team Stats
    const teamBody = document.getElementById('team-stats-body');
    if (data.teamStats.length === 0) {
      teamBody.innerHTML = '<tr><td colspan="5" class="empty-state">No team data yet</td></tr>';
    } else {
      teamBody.innerHTML = data.teamStats.map(t => `
        <tr>
          <td><strong>${escapeHtml(t.team)}</strong></td>
          <td>${t.player_count}</td>
          <td>${t.total_runs || 0}</td>
          <td>${t.total_wickets || 0}</td>
          <td>${t.total_catches || 0}</td>
        </tr>
      `).join('');
    }

    // Recent Performances
    const recentBody = document.getElementById('recent-performances-body');
    if (data.recentPerformances.length === 0) {
      recentBody.innerHTML = '<tr><td colspan="8" class="empty-state">No performance data yet</td></tr>';
    } else {
      recentBody.innerHTML = data.recentPerformances.map(p => {
        const sr = p.balls_faced > 0 ? ((p.runs_scored / p.balls_faced) * 100).toFixed(1) : '0.0';
        return `
          <tr>
            <td><strong>${escapeHtml(p.player_name)}</strong></td>
            <td>${escapeHtml(p.player_team)}</td>
            <td>${p.runs_scored}</td>
            <td>${p.balls_faced}</td>
            <td>${sr}</td>
            <td>${p.wickets}</td>
            <td>${p.overs_bowled}</td>
            <td>${p.catches}</td>
          </tr>
        `;
      }).join('');
    }

  } catch (err) {
    console.error('Failed to load dashboard:', err);
  }
}

async function loadPlayers() {
  try {
    const res = await fetch(`${API}/api/players`);
    const players = await res.json();

    document.getElementById('player-count-badge').textContent = players.length;

    const tbody = document.getElementById('players-table-body');
    if (players.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No players added yet</td></tr>';
    } else {
      tbody.innerHTML = players.map((p, i) => `
        <tr class="animate-in delay-${Math.min(i + 1, 5)}">
          <td>${i + 1}</td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td>${escapeHtml(p.team)}</td>
          <td><span class="role-badge ${getRoleClass(p.role)}">${escapeHtml(p.role)}</span></td>
          <td>
            <button class="btn-icon" onclick="deleteRecord('players', ${p.id})" title="Delete player">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>
      `).join('');
    }

    // Also update player dropdown in performance form
    loadPlayerOptions();
  } catch (err) {
    console.error('Failed to load players:', err);
  }
}

async function loadPlayerOptions() {
  try {
    const res = await fetch(`${API}/api/players`);
    const players = await res.json();
    
    // Update Add Performance dropdown
    const select = document.getElementById('perf-player');
    const currentVal = select.value;
    const optionsHtml = '<option value="">Select Player</option>' + 
      players.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.team)})</option>`).join('');
    
    select.innerHTML = optionsHtml;
    if (currentVal) select.value = currentVal;

    // Update Dashboard Search dropdown
    const searchSelect = document.getElementById('search-player-select');
    const curSearchObj = searchSelect.value;
    searchSelect.innerHTML = '<option value="">Select a player to view history...</option>' + 
      players.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.team)})</option>`).join('');
    if(curSearchObj) searchSelect.value = curSearchObj;

    // Update Dashboard Compare dropdowns
    const comp1 = document.getElementById('compare-player-1');
    const comp2 = document.getElementById('compare-player-2');
    const v1 = comp1.value;
    const v2 = comp2.value;
    comp1.innerHTML = '<option value="">Select Player 1...</option>' + 
      players.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.team)})</option>`).join('');
    comp2.innerHTML = '<option value="">Select Player 2...</option>' + 
      players.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.team)})</option>`).join('');
    
    if(v1) comp1.value = v1;
    if(v2) comp2.value = v2;

  } catch (err) {
    console.error('Failed to load player options:', err);
  }
}

async function loadMatches() {
  try {
    const res = await fetch(`${API}/api/matches`);
    const matches = await res.json();

    document.getElementById('match-count-badge').textContent = matches.length;

    const tbody = document.getElementById('matches-table-body');
    if (matches.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No matches added yet</td></tr>';
    } else {
      tbody.innerHTML = matches.map((m, i) => {
        const date = new Date(m.match_date).toLocaleDateString('en-US', {
          year: 'numeric', month: 'short', day: 'numeric'
        });
        return `
          <tr class="animate-in delay-${Math.min(i + 1, 5)}">
            <td>${i + 1}</td>
            <td><strong>${date}</strong></td>
            <td>${escapeHtml(m.opponent_team)}</td>
            <td>${escapeHtml(m.venue)}</td>
            <td>
              <button class="btn-icon" onclick="deleteRecord('matches', ${m.id})" title="Delete match">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Failed to load matches:', err);
  }
}

async function loadPerformances() {
  try {
    const res = await fetch(`${API}/api/performances`);
    const perfs = await res.json();

    document.getElementById('performance-count-badge').textContent = perfs.length;

    const tbody = document.getElementById('performances-table-body');
    if (perfs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="11" class="empty-state">No performance records yet</td></tr>';
    } else {
      tbody.innerHTML = perfs.map((p, i) => {
        const sr = p.balls_faced > 0 ? ((p.runs_scored / p.balls_faced) * 100).toFixed(1) : '0.0';
        return `
          <tr class="animate-in delay-${Math.min(i + 1, 5)}">
            <td>${i + 1}</td>
            <td><strong>${escapeHtml(p.player_name)}</strong></td>
            <td>${escapeHtml(p.player_team)}</td>
            <td>${p.runs_scored}</td>
            <td>${p.balls_faced}</td>
            <td>${sr}</td>
            <td>${p.wickets}</td>
            <td>${p.overs_bowled}</td>
            <td>${p.catches}</td>
            <td>${p.runs_conceded}</td>
            <td>
              <button class="btn-icon" onclick="deleteRecord('performances', ${p.id})" title="Delete record">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Failed to load performances:', err);
  }
}

// =========== DELETE ===========

async function deleteRecord(type, id) {
  showModal(
    'Delete Record',
    `Are you sure you want to delete this ${type.slice(0, -1)} record? This action cannot be undone.`,
    async () => {
      try {
        const res = await fetch(`${API}/api/${type}/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete');
        
        showToast('Record deleted successfully', 'success');
        
        if (type === 'players') { loadPlayers(); loadPerformances(); }
        if (type === 'matches') loadMatches();
        if (type === 'performances') loadPerformances();
        if (currentPage === 'dashboard') loadDashboard();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  );
}

async function deleteAllRecords(type) {
  const typeLabels = {
    players: 'all player records (and their performances)',
    matches: 'all match records',
    performances: 'all performance records',
    all: 'ALL records from the database'
  };

  showModal(
    '⚠️ Confirm Deletion',
    `Are you sure you want to permanently delete ${typeLabels[type]}? This action cannot be undone!`,
    async () => {
      try {
        const endpoint = type === 'all' ? '/api/delete-all' : `/api/delete-all/${type}`;
        const res = await fetch(`${API}${endpoint}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete records');
        
        showToast(`Successfully deleted ${typeLabels[type]}`, 'success');
        
        loadPlayers();
        loadMatches();
        loadPerformances();
        if (currentPage === 'dashboard') loadDashboard();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  );
}

// =========== MODAL ===========

function showModal(title, message, onConfirm) {
  const overlay = document.getElementById('modal-overlay');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-message').textContent = message;
  
  const confirmBtn = document.getElementById('modal-confirm');
  // Remove old listeners by cloning
  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
  
  newConfirmBtn.addEventListener('click', () => {
    closeModal();
    onConfirm();
  });

  overlay.classList.add('active');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

// Close modal on overlay click
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// =========== TOAST ===========

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: 'fa-check',
    error: 'fa-exclamation',
    info: 'fa-info'
  };

  toast.innerHTML = `
    <div class="toast-icon"><i class="fas ${icons[type]}"></i></div>
    <span class="toast-message">${escapeHtml(message)}</span>
    <button class="toast-close" onclick="this.parentElement.classList.add('leaving'); setTimeout(() => this.parentElement.remove(), 300)">
      <i class="fas fa-times"></i>
    </button>
  `;

  container.appendChild(toast);

  // Auto remove after 4 seconds
  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 300);
    }
  }, 4000);
}

// =========== UTILITIES ===========

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function getRoleClass(role) {
  const classes = {
    'Batsman': 'batsman',
    'Bowler': 'bowler',
    'All-Rounder': 'all-rounder',
    'Wicket-Keeper': 'wicket-keeper'
  };
  return classes[role] || '';
}

function animateNumber(elementId, target) {
  const el = document.getElementById(elementId);
  const current = parseInt(el.textContent) || 0;
  const duration = 600;
  const steps = 30;
  const increment = (target - current) / steps;
  let step = 0;

  const timer = setInterval(() => {
    step++;
    el.textContent = Math.round(current + increment * step);
    if (step >= steps) {
      el.textContent = target;
      clearInterval(timer);
    }
  }, duration / steps);
}
