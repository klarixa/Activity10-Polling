// Live Data Visualization Components
class LiveDataVisualizer {
  constructor() {
    this.charts = new Map();
    this.maxDataPoints = 50; // Keep last 50 data points
    this.animationDuration = 750;
    this.currentChart = null;
  }

  createTimeSeriesChart(containerId, options = {}) {
    const canvas = document.getElementById(containerId);
    if (!canvas) {
      console.error(`Canvas ${containerId} not found`);
      return null;
    }

    const chart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: options.label || 'Value',
          data: [],
          borderColor: options.color || '#6366f1',
          backgroundColor: options.backgroundColor || 'rgba(99, 102, 241, 0.1)',
          tension: 0.1,
          pointRadius: 2,
          pointHoverRadius: 4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: this.animationDuration
        },
        scales: {
          y: {
            title: {
              display: true,
              text: options.yAxisLabel || 'Value',
              color: '#cbd5e1'
            },
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8' }
          },
          x: {
            title: {
              display: true,
              text: 'Time',
              color: '#cbd5e1'
            },
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8' }
          }
        },
        plugins: {
          legend: {
            display: true,
            labels: { color: '#f8fafc' }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            displayColors: true,
            padding: 12
          }
        }
      }
    });

    this.charts.set(containerId, chart);
    this.currentChart = chart;
    return chart;
  }

  updateChart(chartId, newValue, timestamp = Date.now(), label = null) {
    const chart = this.charts.get(chartId) || this.currentChart;
    if (!chart) return;

    const data = chart.data;
    const timeLabel = label || new Date(timestamp).toLocaleTimeString();

    // Add new data point
    data.labels.push(timeLabel);
    data.datasets[0].data.push(newValue);

    // Remove old data points if we exceed the limit
    if (data.labels.length > this.maxDataPoints) {
      data.labels.shift();
      data.datasets[0].data.shift();
    }

    chart.update('none'); // Update without animation for real-time feel
  }

  createMultiSeriesChart(containerId, series = []) {
    const canvas = document.getElementById(containerId);
    if (!canvas) {
      console.error(`Canvas ${containerId} not found`);
      return null;
    }

    const datasets = series.map((s, index) => ({
      label: s.label,
      data: [],
      borderColor: s.color || `hsl(${index * 60}, 70%, 50%)`,
      backgroundColor: s.backgroundColor || `hsla(${index * 60}, 70%, 50%, 0.1)`,
      tension: 0.1,
      pointRadius: 2,
      fill: false
    }));

    const chart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: [],
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300 },
        scales: {
          x: { title: { display: true, text: 'Time' } },
          y: { title: { display: true, text: 'Value' } }
        },
        plugins: {
          legend: { display: true },
          tooltip: { mode: 'index', intersect: false }
        }
      }
    });

    this.charts.set(containerId, chart);
    return chart;
  }

  updateMultiSeriesChart(chartId, values, timestamp = Date.now()) {
    const chart = this.charts.get(chartId);
    if (!chart) return;

    const timeLabel = new Date(timestamp).toLocaleTimeString();

    // Add new time label
    chart.data.labels.push(timeLabel);

    // Update each dataset
    values.forEach((value, index) => {
      if (chart.data.datasets[index]) {
        chart.data.datasets[index].data.push(value);
      }
    });

    // Remove old data points
    if (chart.data.labels.length > this.maxDataPoints) {
      chart.data.labels.shift();
      chart.data.datasets.forEach(dataset => {
        dataset.data.shift();
      });
    }

    chart.update('none');
  }

  createGaugeDisplay(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const gaugeHTML = `
      <div class="gauge-container" style="position: relative; width: 200px; height: 200px; margin: 0 auto;">
        <div class="gauge" style="position: relative; width: 100%; height: 100%; border-radius: 50%; background: conic-gradient(from 0deg, #e74c3c 0deg, #f39c12 90deg, #27ae60 180deg); padding: 20px;">
          <div class="gauge-body" style="position: absolute; top: 20px; left: 20px; right: 20px; bottom: 20px; border-radius: 50%; background: white; display: flex; align-items: center; justify-content: center; flex-direction: column;">
            <div class="gauge-value" style="font-size: 2em; font-weight: bold; color: #2c3e50;">${options.initialValue || 0}</div>
            <div class="gauge-label" style="font-size: 0.9em; color: #7f8c8d;">${options.label || 'Value'}</div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = gaugeHTML;
  }

  updateGauge(containerId, value, maxValue = 100) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const valueElement = container.querySelector('.gauge-value');
    if (valueElement) {
      valueElement.textContent = typeof value === 'number' ? value.toFixed(1) : value;
    }

    // Update gauge color based on value percentage
    const percentage = Math.min((parseFloat(value) / maxValue) * 100, 100);
    const gauge = container.querySelector('.gauge');
    if (gauge) {
      let color;
      if (percentage < 30) color = '#e74c3c'; // Red
      else if (percentage < 70) color = '#f39c12'; // Orange
      else color = '#27ae60'; // Green

      gauge.style.background = `conic-gradient(from 0deg, ${color} 0deg, ${color} ${percentage * 3.6}deg, #ecf0f1 ${percentage * 3.6}deg)`;
    }
  }

  createLiveMap(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const mapHTML = `
      <div class="live-map" style="position: relative; width: 100%; height: 300px; background: linear-gradient(180deg, #3498db 0%, #2980b9 50%, #27ae60 100%); border-radius: 8px; overflow: hidden;">
        <div class="map-grid" style="position: relative; width: 100%; height: 100%;">
          <div class="iss-marker" id="iss-marker" style="position: absolute; font-size: 24px; z-index: 10; transition: all 0.5s ease;">🛰️</div>
          <div class="grid-lines" style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; background-image: linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px); background-size: 30px 30px;"></div>
        </div>
        <div class="map-coords" style="position: absolute; bottom: 10px; left: 10px; background: rgba(0,0,0,0.7); color: white; padding: 8px 12px; border-radius: 4px; font-family: monospace;">
          <span>Lat: <span id="map-lat">0</span>°</span> |
          <span>Lng: <span id="map-lng">0</span>°</span>
        </div>
      </div>
    `;

    container.innerHTML = mapHTML;
  }

  updateMapPosition(containerId, latitude, longitude) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const marker = container.querySelector('#iss-marker');
    const latSpan = container.querySelector('#map-lat');
    const lngSpan = container.querySelector('#map-lng');

    if (marker && latSpan && lngSpan) {
      // Convert lat/lng to map coordinates
      const x = ((longitude + 180) / 360) * 100;
      const y = ((90 - latitude) / 180) * 100;

      marker.style.left = `${x}%`;
      marker.style.top = `${y}%`;

      latSpan.textContent = latitude.toFixed(4);
      lngSpan.textContent = longitude.toFixed(4);
    }
  }

  createDataCard(containerId, title, data) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const cardHTML = `
      <div class="data-card">
        <h3>${title}<span class="polling-indicator" id="polling-${containerId}">⏸️</span></h3>
        <div class="data-content" id="data-content-${containerId}">
          ${this.formatDataContent(data)}
        </div>
      </div>
    `;

    container.innerHTML = cardHTML;
  }

  updateDataCard(containerId, data) {
    const contentElement = document.getElementById(`data-content-${containerId}`);
    if (contentElement) {
      contentElement.innerHTML = this.formatDataContent(data);
    }
  }

  formatDataContent(data) {
    if (!data) return '<p>No data available</p>';

    if (Array.isArray(data)) {
      return data.map(item => `<div class="data-item">${JSON.stringify(item, null, 2)}</div>`).join('');
    }

    if (typeof data === 'object') {
      return Object.entries(data).map(([key, value]) =>
        `<div class="data-row"><strong>${key}:</strong> ${value}</div>`
      ).join('');
    }

    return `<div class="data-value">${data}</div>`;
  }

  clearChart(chartId) {
    const chart = this.charts.get(chartId);
    if (chart) {
      chart.data.labels = [];
      chart.data.datasets.forEach(dataset => {
        dataset.data = [];
      });
      chart.update();
    }
  }

  destroyChart(chartId) {
    const chart = this.charts.get(chartId);
    if (chart) {
      chart.destroy();
      this.charts.delete(chartId);
    }
  }

  updateTheme(mode) {
    const isDark = mode === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    const tooltipBg = isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)';
    const tooltipText = isDark ? '#fff' : '#1e293b';
    const legendColor = isDark ? '#f8fafc' : '#1e293b';

    this.charts.forEach(chart => {
      // Update scales
      if (chart.options.scales.x) {
        chart.options.scales.x.title.color = textColor;
        chart.options.scales.x.ticks.color = textColor;
        chart.options.scales.x.grid.color = gridColor;
      }
      if (chart.options.scales.y) {
        chart.options.scales.y.title.color = textColor;
        chart.options.scales.y.ticks.color = textColor;
        chart.options.scales.y.grid.color = gridColor;
      }

      // Update plugins
      if (chart.options.plugins.legend) {
        chart.options.plugins.legend.labels.color = legendColor;
      }
      if (chart.options.plugins.tooltip) {
        chart.options.plugins.tooltip.backgroundColor = tooltipBg;
        chart.options.plugins.tooltip.titleColor = tooltipText;
        chart.options.plugins.tooltip.bodyColor = tooltipText;
        chart.options.plugins.tooltip.borderColor = gridColor;
      }

      chart.update('none');
    });
  }
}

// Global visualizer instance
const visualizer = new LiveDataVisualizer();