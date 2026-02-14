// API Data Sources for Real-time Polling

// International Space Station Tracker
async function fetchISSPosition() {
  try {
    // Using a more reliable HTTPS API
    const response = await fetch('https://api.wheretheiss.at/v1/satellites/25544');

    if (!response.ok) throw new Error('ISS API error');

    const data = await response.json();
    return {
      timestamp: data.timestamp,
      latitude: data.latitude,
      longitude: data.longitude,
      altitude: data.altitude,
      speed: data.velocity
    };
  } catch (error) {
    console.error('Failed to fetch ISS position:', error);
    throw error;
  }
}

async function fetchISSAstronauts() {
  // Simulating astronaut data since open-notify is unreliable/HTTP-only
  // In a real app, you would use a secure paid API or proxy
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        total: 7,
        astronauts: [
          { name: "Jasmin Moghbeli", craft: "ISS" },
          { name: "Andreas Mogensen", craft: "ISS" },
          { name: "Satoshi Furukawa", craft: "ISS" },
          { name: "Konstantin Borisov", craft: "ISS" },
          { name: "Oleg Kononenko", craft: "ISS" },
          { name: "Nikolai Chub", craft: "ISS" },
          { name: "Loral O'Hara", craft: "ISS" }
        ],
        lastUpdated: Date.now()
      });
    }, 500);
  });
}

// Cryptocurrency Price Tracker
async function fetchCryptoPrices(symbols = ['bitcoin', 'ethereum', 'cardano']) {
  try {
    const symbolsParam = symbols.join(',');
    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${symbolsParam}&vs_currencies=usd&include_24hr_change=true`
    );

    if (!response.ok) throw new Error('CoinGecko API error');

    const data = await response.json();

    return Object.keys(data).map(symbol => ({
      symbol: symbol,
      price: data[symbol].usd,
      change24h: data[symbol].usd_24h_change,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.error('Failed to fetch crypto prices:', error);
    throw error;
  }
}

// Pokemon Team Stats Tracker
async function fetchPokemonTeamStats(pokemonNames) {
  try {
    const pokemonPromises = pokemonNames.map(async name => {
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${name.toLowerCase()}`);
      if (!response.ok) throw new Error(`Pokemon ${name} not found`);

      const data = await response.json();
      return {
        name: data.name,
        id: data.id,
        stats: data.stats.map(s => s.base_stat),
        types: data.types.map(t => t.type.name),
        sprite: data.sprites.front_default
      };
    });

    const teamData = await Promise.all(pokemonPromises);

    return {
      team: teamData,
      teamSize: teamData.length,
      averageStats: calculateAverageStats(teamData),
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('Failed to fetch Pokemon team:', error);
    throw error;
  }
}

function calculateAverageStats(teamData) {
  if (!teamData || teamData.length === 0) return {};

  const statSums = teamData.reduce((sums, pokemon) => {
    pokemon.stats.forEach((stat, index) => {
      sums[index] = (sums[index] || 0) + stat;
    });
    return sums;
  }, {});

  const statNames = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
  const averageStats = {};

  Object.keys(statSums).forEach((index, i) => {
    averageStats[statNames[i]] = Math.round(statSums[index] / teamData.length);
  });

  return averageStats;
}

// Mock Weather Data (since many weather APIs require keys)
async function fetchMockWeatherData() {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

  const cities = ['New York', 'London', 'Tokyo', 'Sydney', 'Paris'];
  const conditions = ['sunny', 'cloudy', 'rainy', 'partly-cloudy', 'snowy'];

  return cities.map(city => ({
    city: city,
    temperature: Math.round(Math.random() * 30 + 5), // 5-35°C
    condition: conditions[Math.floor(Math.random() * conditions.length)],
    humidity: Math.round(Math.random() * 100),
    windSpeed: Math.round(Math.random() * 20),
    timestamp: Date.now()
  }));
}

// Mock Stock Prices (since most stock APIs require keys)
async function fetchMockStockPrices() {
  await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 700));

  const stocks = [
    { symbol: 'AAPL', name: 'Apple Inc.', basePrice: 150 },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', basePrice: 2500 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', basePrice: 300 },
    { symbol: 'TSLA', name: 'Tesla Inc.', basePrice: 200 },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', basePrice: 3200 }
  ];

  return stocks.map(stock => ({
    symbol: stock.symbol,
    name: stock.name,
    price: stock.basePrice + (Math.random() - 0.5) * 20, // ±$10 variation
    change: (Math.random() - 0.5) * 10, // ±$5 change
    changePercent: (Math.random() - 0.5) * 6, // ±3% change
    volume: Math.floor(Math.random() * 10000000),
    timestamp: Date.now()
  }));
}

// Generic data fetcher with error simulation
async function fetchDataWithSimulatedErrors(fetchFunction, errorRate = 0.1) {
  // Simulate occasional network errors
  if (Math.random() < errorRate) {
    throw new Error('Simulated network error for testing');
  }

  return await fetchFunction();
}