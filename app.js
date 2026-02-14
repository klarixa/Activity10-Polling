// Main Application Logic for Real-time Updates Demo

// Current active demo state
let currentDemo = null;
let activeDataCards = new Map();

// Initialize the application
document.addEventListener('DOMContentLoaded', function () {
  console.log('🚀 Real-time Updates Demo initialized');

  // Set up initial chart
  visualizer.createTimeSeriesChart('realTimeChart', {
    label: 'Real-time Data',
    color: '#3498db',
    yAxisLabel: 'Value'
  });

  // Initialize dashboard stats
  dashboard.updateDashboardStats();

  // Welcome message
  dashboard.showNotification('Welcome! Choose a real-time data source to get started.', 'info', 5000);

  // Hide chart initially
  document.querySelector('.chart-wrapper').style.display = 'none';
});

// ISS Tracking Demo
function startISSTracking() {
  console.log('🛰️ Starting ISS tracking demo');
  currentDemo = 'iss';

  // Clear previous data
  clearCurrentDemo();

  // Show chart and hide message
  document.getElementById('start-message').style.display = 'none';
  document.querySelector('.chart-wrapper').style.display = 'block';

  // Create data cards for ISS data
  createDataCard('iss-position', 'ISS Position');
  createDataCard('iss-astronauts', 'ISS Astronauts');

  // Set up ISS position polling
  pollingManager.createPoller('iss-position', fetchISSPosition, {
    dataType: 'iss',
    interval: 10000, // 10 seconds
    priority: 'high',
    // ADVANCED CONCEPT: Change Detection Strategies
    // How do you efficiently detect if data actually changed?
    // Research: ETags, last-modified headers, content hashing
    // Consider: Deep object comparison vs shallow comparison
    changeDetection: true,
    onData: (data, meta) => {
      updateISSDisplay(data, meta);
      updateVisualization('iss-position', data.altitude || 408);
    },
    onError: (error) => {
      dashboard.showNotification(`ISS data error: ${error.message}`, 'error');
    }
  });

  // Set up astronaut data polling
  pollingManager.createPoller('iss-astronauts', fetchISSAstronauts, {
    dataType: 'iss',
    interval: 300000, // 5 minutes
    priority: 'medium',
    onData: (data) => {
      updateAstronautDisplay(data);
    }
  });

  // Start polling
  pollingManager.startPolling('iss-position');
  pollingManager.startPolling('iss-astronauts');

  dashboard.showNotification('ISS tracking started! 🛰️', 'success');
}

// Cryptocurrency Tracking Demo
function startCryptoTracking() {
  console.log('💰 Starting crypto tracking demo');
  currentDemo = 'crypto';

  clearCurrentDemo();

  // Show chart and hide message
  document.getElementById('start-message').style.display = 'none';
  document.querySelector('.chart-wrapper').style.display = 'block';

  createDataCard('crypto-prices', 'Cryptocurrency Prices');

  pollingManager.createPoller('crypto-prices', () => fetchCryptoPrices(), {
    dataType: 'crypto',
    interval: 15000, // 15 seconds
    priority: 'high',
    changeDetection: true,
    onData: (data, meta) => {
      updateCryptoDisplay(data, meta);
      // Update chart with Bitcoin price
      const bitcoin = data.find(coin => coin.symbol === 'bitcoin');
      if (bitcoin) {
        updateVisualization('crypto-prices', bitcoin.price);
      }
    },
    onError: (error) => {
      dashboard.showNotification(`Crypto data error: ${error.message}`, 'error');
    }
  });

  pollingManager.startPolling('crypto-prices');
  dashboard.showNotification('Crypto tracking started! 💰', 'success');
}

// Pokemon Team Tracking Demo
function startPokemonTracking() {
  console.log('⚡ Starting Pokemon team tracking demo');
  currentDemo = 'pokemon';

  clearCurrentDemo();

  // Show chart and hide message
  document.getElementById('start-message').style.display = 'none';
  document.querySelector('.chart-wrapper').style.display = 'block';

  createDataCard('pokemon-team', 'Pokemon Team Stats');

  const currentTeam = ['pikachu', 'charizard', 'blastoise'];

  pollingManager.createPoller('pokemon-team', () => fetchPokemonTeamStats(currentTeam), {
    dataType: 'pokemon',
    interval: 30000, // 30 seconds
    priority: 'medium',
    changeDetection: false, // Pokemon stats don't change often
    onData: (data) => {
      updatePokemonDisplay(data);
      updateVisualization('pokemon-team', data.averageStats.attack || 0);
    },
    onError: (error) => {
      dashboard.showNotification(`Pokemon data error: ${error.message}`, 'error');
    }
  });

  pollingManager.startPolling('pokemon-team');
  dashboard.showNotification('Pokemon team tracking started! ⚡', 'success');
}

// Display update functions
function updateISSDisplay(data, meta) {
  const card = activeDataCards.get('iss-position');
  if (card) {
    const content = `
      <div class="data-row"><strong>Latitude:</strong> ${data.latitude.toFixed(4)}°</div>
      <div class="data-row"><strong>Longitude:</strong> ${data.longitude.toFixed(4)}°</div>
      <div class="data-row"><strong>Altitude:</strong> ${data.altitude} km</div>
      <div class="data-row"><strong>Speed:</strong> ${data.speed.toLocaleString()} km/h</div>
      <div class="data-row"><strong>Response Time:</strong> ${meta.responseTime}ms</div>
      <div class="data-row"><strong>Updates:</strong> ${meta.pollCount}</div>
    `;
    updateDataCardContent('iss-position', content);
  }

  // Update map if it exists
  visualizer.updateMapPosition('iss-map', data.latitude, data.longitude);
}

function updateAstronautDisplay(data) {
  const card = activeDataCards.get('iss-astronauts');
  if (card) {
    const astronautList = data.astronauts.map(a => a.name).join(', ');
    const content = `
      <div class="data-row"><strong>Total Astronauts:</strong> ${data.total}</div>
      <div class="data-row"><strong>On ISS:</strong> ${data.astronauts.length}</div>
      <div class="data-row"><strong>Names:</strong> ${astronautList}</div>
      <div class="data-row"><strong>Last Updated:</strong> ${new Date(data.lastUpdated).toLocaleTimeString()}</div>
    `;
    updateDataCardContent('iss-astronauts', content);
  }
}

function updateCryptoDisplay(data, meta) {
  const card = activeDataCards.get('crypto-prices');
  if (card) {
    const cryptoRows = data.map(crypto => {
      const changeIcon = crypto.change24h >= 0 ? '📈' : '📉';
      const changeClass = crypto.change24h >= 0 ? 'positive' : 'negative';
      return `
        <div class="data-row">
          <strong>${crypto.symbol.toUpperCase()}:</strong>
          $${crypto.price.toFixed(2)}
          <span class="${changeClass}">${changeIcon} ${crypto.change24h.toFixed(2)}%</span>
        </div>
      `;
    }).join('');

    const content = `
      ${cryptoRows}
      <div class="data-row"><strong>Response Time:</strong> ${meta.responseTime}ms</div>
      <div class="data-row"><strong>Updates:</strong> ${meta.pollCount}</div>
    `;
    updateDataCardContent('crypto-prices', content);
  }
}

function updatePokemonDisplay(data) {
  const card = activeDataCards.get('pokemon-team');
  if (card) {
    const teamList = data.team.map(p => p.name).join(', ');
    const content = `
      <div class="data-row"><strong>Team Size:</strong> ${data.teamSize}/6</div>
      <div class="data-row"><strong>Pokemon:</strong> ${teamList}</div>
      <div class="data-row"><strong>Avg Attack:</strong> ${data.averageStats.attack}</div>
      <div class="data-row"><strong>Avg Defense:</strong> ${data.averageStats.defense}</div>
      <div class="data-row"><strong>Avg HP:</strong> ${data.averageStats.hp}</div>
      <div class="data-row"><strong>Last Updated:</strong> ${new Date(data.timestamp).toLocaleTimeString()}</div>
    `;
    updateDataCardContent('pokemon-team', content);
  }
}

// Helper functions
function createDataCard(id, title) {
  const grid = document.getElementById('dataGrid');
  const cardDiv = document.createElement('div');

  // Create complete card structure directly
  cardDiv.className = 'data-card';
  cardDiv.id = `card-${id}`;

  cardDiv.innerHTML = `
    <h3>${title}<span class="polling-indicator" id="polling-${id}">⏸️</span></h3>
    <div class="data-content" id="data-content-${id}">
      <div class="data-value">Waiting for data...</div>
    </div>
  `;

  grid.appendChild(cardDiv);
  activeDataCards.set(id, cardDiv);
}

function updateDataCardContent(id, content) {
  const contentElement = document.getElementById(`data-content-${id}`);
  if (contentElement) {
    contentElement.innerHTML = content;
  }
}

function updateVisualization(source, value) {
  // Update the main real-time chart
  visualizer.updateChart('realTimeChart', value);
}

function clearCurrentDemo() {
  // Stop all active polling
  pollingManager.activePollers.forEach((poller, id) => {
    pollingManager.stopPolling(id);
  });

  // Clear polling manager
  pollingManager.activePollers.clear();

  // Clear data cards
  const grid = document.getElementById('dataGrid');
  grid.innerHTML = '';
  activeDataCards.clear();

  // Clear chart
  visualizer.clearChart('realTimeChart');

  // Reset view to initial state
  document.getElementById('start-message').style.display = 'block';
  document.querySelector('.chart-wrapper').style.display = 'none';

  console.log('🧹 Cleared previous demo data');
}

// Alert setups for different data types
function setupDataAlerts() {
  // ISS alerts
  dashboard.setupDataAlerts('iss-position', [
    {
      check: (data) => Math.abs(data.latitude) > 60,
      message: (data) => `ISS is at high latitude: ${data.latitude.toFixed(2)}°`,
      severity: 'info'
    }
  ]);

  // Crypto alerts
  dashboard.setupDataAlerts('crypto-prices', [
    {
      check: (data) => data.some(crypto => Math.abs(crypto.change24h) > 10),
      message: (data) => {
        const bigMovers = data.filter(crypto => Math.abs(crypto.change24h) > 10);
        return `Big price movement: ${bigMovers[0].symbol} ${bigMovers[0].change24h.toFixed(2)}%`;
      },
      severity: 'warning'
    }
  ]);
}

// Initialize alerts
setupDataAlerts();

// Cleanup on page unload
window.addEventListener('beforeunload', function () {
  // Stop all polling
  pollingManager.activePollers.forEach((poller, id) => {
    pollingManager.stopPolling(id);
  });

  // Disconnect WebSocket/SSE demos
  disconnectWebSocket();
  disconnectSSE();
});