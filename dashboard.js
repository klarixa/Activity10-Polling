// Live Dashboard Controls and Notifications
class LiveDashboard {
  constructor() {
    this.notifications = [];
    this.alerts = new Map();
    this.dashboardState = {
      autoRefresh: true,
      soundEnabled: true,
      compactMode: false
    };

    this.initializeNotificationSystem();
  }

  manualRefreshAll() {
    console.log('🔄 Manual refresh triggered');
    this.showNotification('Refreshing all data...', 'info');

    pollingManager.activePollers.forEach((poller) => {
      if (poller.isActive) {
        // Clear current timeout and trigger immediate poll
        clearTimeout(poller.timeoutId);
        pollingManager.executePoll(poller);
      }
    });
  }

  initializeNotificationSystem() {
    // Create notification container if it doesn't exist
    if (!document.getElementById('notificationContainer')) {
      const container = document.createElement('div');
      container.id = 'notificationContainer';
      container.className = 'notification-container';
      document.body.appendChild(container);
    }
  }

  showNotification(message, type = 'info', duration = 3000) {
    const notification = {
      id: Date.now(),
      message,
      type,
      timestamp: new Date()
    };

    this.notifications.unshift(notification);

    const notificationElement = this.createNotificationElement(notification);
    document.getElementById('notificationContainer').appendChild(notificationElement);

    // Auto-remove after duration
    setTimeout(() => {
      this.removeNotification(notification.id);
    }, duration);

    // Play sound if enabled
    if (this.dashboardState.soundEnabled && type !== 'info') {
      this.playNotificationSound(type);
    }
  }

  createNotificationElement(notification) {
    const element = document.createElement('div');
    element.className = `notification notification-${notification.type}`;
    element.id = `notification-${notification.id}`;

    const icons = {
      'success': '✅',
      'warning': '⚠️',
      'error': '❌',
      'info': 'ℹ️'
    };

    element.innerHTML = `
      <div class="notification-content">
        <span class="notification-icon">${icons[notification.type]}</span>
        <span class="notification-message">${notification.message}</span>
        <span class="notification-time">${notification.timestamp.toLocaleTimeString()}</span>
      </div>
      <button class="notification-close" onclick="dashboard.removeNotification(${notification.id})" style="background: none; border: none; font-size: 18px; cursor: pointer; color: #999;">×</button>
    `;

    return element;
  }

  removeNotification(id) {
    const element = document.getElementById(`notification-${id}`);
    if (element) {
      element.remove();
    }

    this.notifications = this.notifications.filter(n => n.id !== id);
  }

  playNotificationSound(type) {
    // Simple audio feedback using Web Audio API
    if ('AudioContext' in window || 'webkitAudioContext' in window) {
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        // Different frequencies for different notification types
        const frequencies = {
          'success': 800,
          'warning': 600,
          'error': 400
        };

        oscillator.frequency.setValueAtTime(frequencies[type] || 500, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
      } catch (error) {
        console.log('Audio context not available');
      }
    }
  }

  setupDataAlerts(dataType, conditions) {
    this.alerts.set(dataType, conditions);
  }

  checkAlert(dataType, data) {
    const conditions = this.alerts.get(dataType);
    if (!conditions) return;

    conditions.forEach(condition => {
      if (condition.check(data)) {
        this.showNotification(
          condition.message(data),
          condition.severity || 'warning',
          condition.duration || 5000
        );
      }
    });
  }

  // ============================================================
  // TODO 5: Create Stale Data Warning System (Easy)
  // ============================================================
  // Success Criteria:
  // - Calculate time since last successful update
  // - Show yellow warning if data > 2x polling interval old
  // - Show red error if data > 5x polling interval old
  // - Display "Last updated: X seconds ago" tooltip
  // ============================================================
  updateDataDisplay() {
    pollingManager.activePollers.forEach((poller) => {
      const cardId = `card-${poller.id}`;
      const cardElement = document.getElementById(cardId);
      if (!cardElement) return;

      const lastUpdate = poller.lastUpdate;
      if (!lastUpdate) return;

      const timeSinceUpdate = Date.now() - lastUpdate;
      const interval = poller.adaptiveInterval;

      // Remove previous classes
      cardElement.classList.remove('data-fresh', 'data-stale', 'data-very-stale');

      // Remove existing badge
      const existingBadge = cardElement.querySelector('.stale-badge');
      if (existingBadge) existingBadge.remove();

      let status = 'fresh';
      let title = `Last updated: ${Math.round(timeSinceUpdate / 1000)}s ago`;

      if (timeSinceUpdate > interval * 5) {
        status = 'very-stale';
        cardElement.classList.add('data-very-stale');
        this.addStaleBadge(cardElement, 'VERY STALE', 'very-stale');
      } else if (timeSinceUpdate > interval * 2) {
        status = 'stale';
        cardElement.classList.add('data-stale');
        this.addStaleBadge(cardElement, 'STALE', 'stale');
      } else {
        cardElement.classList.add('data-fresh');
      }

      cardElement.title = title;
    });
  }

  addStaleBadge(cardElement, text, type) {
    const header = cardElement.querySelector('h3');
    if (header) {
      const badge = document.createElement('span');
      badge.className = `stale-badge ${type}`;
      badge.textContent = text;
      header.appendChild(badge);
    }
  }

  updateDashboardStats() {
    const stats = pollingManager.getPollingStats();

    // Update main stats
    const activeElement = document.getElementById('activePollers');
    const totalElement = document.getElementById('totalRequests');
    const avgTimeElement = document.getElementById('avgResponseTime');
    const errorRateElement = document.getElementById('errorRate');

    if (activeElement) activeElement.textContent = stats.activePollers;

    if (totalElement) {
      const totalRequests = stats.pollerDetails.reduce((sum, p) => sum + p.successCount, 0);
      totalElement.textContent = totalRequests;
    }

    if (avgTimeElement) {
      const avgTime = stats.pollerDetails.length > 0
        ? stats.pollerDetails.reduce((sum, p) => sum + p.avgResponseTime, 0) / stats.pollerDetails.length
        : 0;
      avgTimeElement.textContent = Math.round(avgTime) + 'ms';
    }

    if (errorRateElement) {
      const totalErrors = stats.pollerDetails.reduce((sum, p) => sum + p.errorCount, 0);
      const totalRequests = stats.pollerDetails.reduce((sum, p) => sum + p.successCount + p.errorCount, 0);
      const errorRate = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;
      errorRateElement.textContent = errorRate.toFixed(1) + '%';
    }
  }
}

// Global dashboard instance
const dashboard = new LiveDashboard();

// Update dashboard stats every 5 seconds
setInterval(() => {
  dashboard.updateDashboardStats();
  dashboard.updateDataDisplay();
}, 5000);

// Global functions for button handlers
function pauseAllPolling() {
  pollingManager.activePollers.forEach((poller, id) => {
    pollingManager.stopPolling(id);
  });
  dashboard.showNotification('All polling paused', 'warning');
}

function resumeAllPolling() {
  pollingManager.activePollers.forEach((poller, id) => {
    if (!poller.isActive) {
      pollingManager.startPolling(id);
    }
  });
  dashboard.showNotification('All polling resumed', 'success');
}