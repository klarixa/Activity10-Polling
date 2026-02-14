// Universal Polling Manager for Real-time Data Updates
class UniversalPollingManager {
  constructor() {
    this.activePollers = new Map();
    this.pollingStrategies = {
      'pokemon': { defaultInterval: 30000, adaptiveRange: [10000, 60000] },
      'starwars': { defaultInterval: 120000, adaptiveRange: [60000, 300000] },
      'iss': { defaultInterval: 10000, adaptiveRange: [5000, 30000] },
      'sports': { defaultInterval: 5000, adaptiveRange: [2000, 15000] },
      'crypto': { defaultInterval: 15000, adaptiveRange: [5000, 60000] }
    };
    this.globalState = {
      isVisible: true,
      isOnline: navigator.onLine,
      batteryLevel: 1,
      performanceMode: 'normal'
    };

    this.setupGlobalHandlers();
  }

  createPoller(id, fetchFunction, options = {}) {
    const strategy = this.pollingStrategies[options.dataType] || this.pollingStrategies['pokemon'];

    const poller = {
      id: id,
      fetchFunction: fetchFunction,
      dataType: options.dataType || 'generic',
      interval: options.interval || strategy.defaultInterval,
      onData: options.onData || (() => { }),
      onError: options.onError || console.error,
      priority: options.priority || 'medium',

      // State tracking
      isActive: false,
      timeoutId: null,
      lastUpdate: null,
      lastDataHash: null,
      errorCount: 0,
      successCount: 0,

      // Adaptive behavior
      adaptiveInterval: options.interval || strategy.defaultInterval,
      adaptiveRange: strategy.adaptiveRange,
      changeDetection: options.changeDetection !== false,

      // Performance tracking
      averageResponseTime: 0,
      lastResponseTime: 0
    };

    this.activePollers.set(id, poller);
    console.log(`📡 Created ${poller.dataType} poller: ${id}`);

    return poller;
  }

  startPolling(id) {
    const poller = this.activePollers.get(id);
    if (!poller) {
      console.error(`Poller ${id} not found`);
      return;
    }

    if (poller.isActive) {
      console.log(`Poller ${id} already active`);
      return;
    }

    poller.isActive = true;
    console.log(`▶️ Started ${poller.dataType} polling: ${id}`);

    // Initial fetch
    this.executePoll(poller);
  }

  // ============================================================
  // TODO 4: Implement Polling Pause/Resume (Easy)
  // ============================================================
  // Success Criteria:
  // - Set poller.isActive to false to pause polling
  // - Clear the scheduled timeout using clearTimeout()
  // - Set timeoutId to null after clearing
  // - Log the pause action with poller details
  //
  // Hints:
  // - Get poller from this.activePollers.get(id)
  // - Check if poller exists before modifying
  // - Use clearTimeout(poller.timeoutId) to cancel scheduled polls
  //
  // Note: This method works with startPolling() to enable pause/resume
  // ============================================================
  stopPolling(id) {
    const poller = this.activePollers.get(id);
    if (!poller) {
      console.log(`⚠️ Poller ${id} not found`);
      return;
    }

    console.log(`⏸️ Stopping polling for ${id}`);
    poller.isActive = false;
    if (poller.timeoutId) {
      clearTimeout(poller.timeoutId);
      poller.timeoutId = null;
    }
  }

  async executePoll(poller) {
    if (!poller.isActive) return;

    // Skip polling based on global state
    if (!this.shouldPoll(poller)) {
      this.scheduleNextPoll(poller, this.getSkipDelay(poller));
      return;
    }

    const startTime = Date.now();

    try {
      console.log(`🔄 Polling ${poller.dataType}: ${poller.id}`);
      this.updatePollingIndicator(poller.id, 'fetching');

      const data = await poller.fetchFunction();
      const responseTime = Date.now() - startTime;

      // Update performance metrics
      this.updatePerformanceMetrics(poller, responseTime, true);

      // Check if data has changed
      const hasChanged = this.detectDataChange(poller, data);

      if (hasChanged || !poller.changeDetection) {
        poller.lastUpdate = Date.now();
        poller.onData(data, {
          hasChanged,
          responseTime,
          pollCount: poller.successCount
        });
      }

      // Adapt polling frequency based on change patterns
      this.adaptPollingFrequency(poller, hasChanged);

      this.updatePollingIndicator(poller.id, 'success');

    } catch (error) {
      console.error(`❌ Poll failed for ${poller.dataType} ${poller.id}:`, error);

      this.updatePerformanceMetrics(poller, Date.now() - startTime, false);
      poller.onError(error);

      // Exponential backoff for errors
      this.handlePollingError(poller);

      this.updatePollingIndicator(poller.id, 'error');
    }

    this.scheduleNextPoll(poller);
  }

  shouldPoll(poller) {
    // Don't poll when tab is hidden (except high priority)
    if (!this.globalState.isVisible && poller.priority !== 'high') {
      return false;
    }

    // Don't poll when offline
    if (!this.globalState.isOnline) {
      return false;
    }

    // Battery-aware pausing
    // When battery < 10%, pause all low-priority pollers
    if (this.globalState.batteryLevel < 0.1 && poller.priority === 'low' && !this.globalState.isCharging) {
      console.log(`🔋 Low battery (<10%) - Skipping low priority poll: ${poller.id}`);
      return false;
    }

    return true;
  }

  detectDataChange(poller, newData) {
    if (!poller.changeDetection) return true;

    const newHash = this.hashData(newData);
    const hasChanged = poller.lastDataHash !== newHash;

    poller.lastDataHash = newHash;
    return hasChanged;
  }

  hashData(data) {
    return JSON.stringify(data).split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
  }

  // ============================================================
  // TODO 1: Implement Adaptive Polling Interval (Medium)
  // ============================================================
  // Success Criteria:
  // - When data changes, reduce interval by 20% (multiply by 0.8)
  // - When data is stable, increase interval by 10% (multiply by 1.1)
  // - Keep interval within adaptiveRange bounds [minInterval, maxInterval]
  // - Log the new interval after adaptation
  //
  // Hints:
  // - Use poller.adaptiveRange to get [minInterval, maxInterval]
  // - Use Math.max() to enforce minimum, Math.min() to enforce maximum
  // - The hasChanged parameter tells you if data changed
  //
  // Example:
  // If interval is 10000ms and data changed:
  //   newInterval = Math.max(10000 * 0.8, minInterval) = 8000ms
  // ============================================================
  adaptPollingFrequency(poller, hasChanged) {
    const [minInterval, maxInterval] = poller.adaptiveRange;

    if (hasChanged) {
      // Reduce interval by 20% (faster) when data changes
      poller.adaptiveInterval = Math.max(poller.adaptiveInterval * 0.8, minInterval);
      console.log(`📊 Data changed - Increasing frequency: ${Math.round(poller.adaptiveInterval)}ms`);
    } else {
      // Increase interval by 10% (slower) when data is stable
      poller.adaptiveInterval = Math.min(poller.adaptiveInterval * 1.1, maxInterval);
      console.log(`📊 Data stable - Decreasing frequency: ${Math.round(poller.adaptiveInterval)}ms`);
    }
  }

  updatePerformanceMetrics(poller, responseTime, success) {
    if (success) {
      poller.successCount++;
      poller.lastResponseTime = responseTime;
      poller.averageResponseTime =
        (poller.averageResponseTime * (poller.successCount - 1) + responseTime) / poller.successCount;
      poller.errorCount = 0; // Reset error count on success
    } else {
      poller.errorCount++;
    }
  }

  // ============================================================
  // TODO 2: Build Exponential Backoff Strategy (Hard)
  // ============================================================
  // Success Criteria:
  // - Apply exponential backoff: multiply interval by 2^errorCount
  // - Cap backoff multiplier at 8x (max wait = interval * 8)
  // - Stop polling after 5 consecutive errors
  // - Log error handling actions
  //
  // Hints:
  // - Use Math.pow(2, poller.errorCount) for exponential growth
  // - Use Math.min() to cap multiplier at 8
  // - Call this.stopPolling(poller.id) to halt polling
  //
  // Example backoff progression:
  // Error 1: interval * 2^1 = 2x delay
  // Error 2: interval * 2^2 = 4x delay
  // Error 3: interval * 2^3 = 8x delay (capped)
  // Error 5: Stop polling
  // ============================================================
  handlePollingError(poller) {
    // 5 consecutive failures means we stop
    if (poller.errorCount >= 5) {
      console.log(`🛑 Stopping poller ${poller.id} after 5 consecutive failures`);
      this.stopPolling(poller.id);

      // Update indicator and notify if possible
      this.updatePollingIndicator(poller.id, 'error');
      if (typeof dashboard !== 'undefined') {
        dashboard.showNotification(`Critical failure for ${poller.id}. Polling stopped.`, 'error');
      }
      return;
    }

    // Apply exponential backoff: interval * 2^errorCount
    // Cap at 5x the original interval as per README
    const originalInterval = poller.interval;
    const backoffMultiplier = Math.pow(2, poller.errorCount);
    const newInterval = Math.min(originalInterval * backoffMultiplier, originalInterval * 5);

    poller.adaptiveInterval = newInterval;
    console.log(`❌ Error ${poller.errorCount} for ${poller.id}. Backing off: ${Math.round(newInterval)}ms`);
  }

  scheduleNextPoll(poller, customDelay = null) {
    if (!poller.isActive) return;

    const delay = customDelay || this.calculateDelay(poller);

    poller.timeoutId = setTimeout(() => {
      this.executePoll(poller);
    }, delay);

    console.log(`⏰ Next poll for ${poller.id} in ${delay}ms`);
  }

  calculateDelay(poller) {
    let delay = poller.adaptiveInterval;

    // Adjust based on global state
    if (!this.globalState.isVisible) {
      delay *= 3; // Poll 3x less when hidden
    }

    // Battery-aware delay adjustment
    // When battery < 20%, multiply all intervals by 3x (per README)
    if (this.globalState.batteryLevel < 0.2 && !this.globalState.isCharging) {
      delay *= 3;
    }

    // Performance Mode Adjustments
    if (this.globalState.performanceMode === 'eco') {
      delay *= 2; // save battery
    } else if (this.globalState.performanceMode === 'performance') {
      delay *= 0.5; // faster updates
    }

    return Math.max(delay, 1000); // Minimum 1 second
  }

  getSkipDelay(poller) {
    // Longer delay when skipping polls
    return Math.max(poller.adaptiveInterval * 2, 10000);
  }

  updatePollingIndicator(pollerId, status) {
    const indicator = document.getElementById(`polling-${pollerId}`);
    if (indicator) {
      const statusIcons = {
        'fetching': '🔄',
        'success': '✅',
        'error': '❌',
        'skipped': '⏭️'
      };

      indicator.textContent = `${statusIcons[status]} ${new Date().toLocaleTimeString()}`;
      indicator.className = `polling-indicator ${status}`;
    }
  }

  setupGlobalHandlers() {
    // Page visibility handling
    document.addEventListener('visibilitychange', () => {
      this.globalState.isVisible = !document.hidden;
      console.log(`👁️ Page visibility: ${this.globalState.isVisible ? 'visible' : 'hidden'}`);

      if (this.globalState.isVisible) {
        this.resumeAllPolling();
      }
    });

    // Online/offline handling
    window.addEventListener('online', () => {
      this.globalState.isOnline = true;
      console.log('🌐 Back online - resuming polling');
      this.resumeAllPolling();
    });

    window.addEventListener('offline', () => {
      this.globalState.isOnline = false;
      console.log('📵 Gone offline - pausing polling');
    });

    // Battery handling (if available)
    this.setupBatteryHandling();
  }

  async setupBatteryHandling() {
    try {
      if ('getBattery' in navigator) {
        const battery = await navigator.getBattery();
        this.globalState.batteryLevel = battery.level;
        this.globalState.isCharging = battery.charging;

        battery.addEventListener('levelchange', () => {
          this.globalState.batteryLevel = battery.level;
          console.log(`🔋 Battery level: ${Math.round(battery.level * 100)}%`);
          this.recalculateAllDelays();
        });

        battery.addEventListener('chargingchange', () => {
          this.globalState.isCharging = battery.charging;
          console.log(`🔋 Battery charging: ${this.globalState.isCharging}`);
          if (this.globalState.isCharging) {
            this.resumeAllPolling();
          }
          this.recalculateAllDelays();
        });
      }
    } catch (error) {
      console.log('Battery API not available');
    }
  }

  recalculateAllDelays() {
    console.log('⚡ Recalculating all polling delays due to state change');
    this.activePollers.forEach(poller => {
      if (poller.isActive && poller.timeoutId) {
        clearTimeout(poller.timeoutId);
        this.scheduleNextPoll(poller);
      }
    });
  }

  resumeAllPolling() {
    this.activePollers.forEach((poller) => {
      if (poller.isActive) {
        console.log(`🔄 Resuming ${poller.id}`);
        this.executePoll(poller);
      }
    });
  }

  // ============================================================
  // TODO 5: Create Polling Statistics Tracking (Medium)
  // ============================================================
  // Success Criteria:
  // - Count total pollers (this.activePollers.size)
  // - Count active pollers by checking poller.isActive
  // - Build pollerDetails array with metrics for each poller:
  //   * id, dataType, active status
  //   * interval (rounded), successCount, errorCount
  //   * avgResponseTime (rounded)
  //   * lastUpdate formatted as time string or 'Never'
  // - Return stats object with all collected data
  //
  // Hints:
  // - Use forEach to iterate through this.activePollers
  // - Use Math.round() to round decimal numbers
  // - Use new Date(timestamp).toLocaleTimeString() to format time
  // - Check if lastUpdate exists before formatting
  //
  // Example output:
  // {
  //   totalPollers: 3,
  //   activePollers: 2,
  //   pollerDetails: [
  //     { id: 'iss-tracker', dataType: 'iss', active: true, ... }
  //   ]
  // }
  // ============================================================
  getPollingStats() {
    const pollerDetails = [];
    let activeCount = 0;

    this.activePollers.forEach((poller) => {
      if (poller.isActive) activeCount++;

      pollerDetails.push({
        id: poller.id,
        dataType: poller.dataType,
        active: poller.isActive,
        interval: Math.round(poller.adaptiveInterval),
        successCount: poller.successCount,
        errorCount: poller.errorCount,
        avgResponseTime: Math.round(poller.averageResponseTime),
        lastUpdate: poller.lastUpdate ? new Date(poller.lastUpdate).toLocaleTimeString() : 'Never'
      });
    });

    return {
      totalPollers: this.activePollers.size,
      activePollers: activeCount,
      pollerDetails: pollerDetails
    };
  }

  // ============================================================
  // TODO 3: Add Performance Mode Switching (Medium)
  // ============================================================
  // Success Criteria:
  // - Store mode in this.globalState.performanceMode
  // - Force all active pollers to recalculate their timing
  // - Clear existing timeouts and reschedule with new delays
  // - Log the mode change
  //
  // Hints:
  // - Loop through this.activePollers using forEach
  // - Use clearTimeout(poller.timeoutId) to cancel pending polls
  // - Call this.scheduleNextPoll(poller) to reschedule with new timing
  // - Performance modes are used in calculateDelay() method
  //
  // Note: The calculateDelay() method already handles mode multipliers:
  // - 'eco': 2x slower
  // - 'normal': 1x (default)
  // - 'performance': 0.5x faster
  // ============================================================
  setPerformanceMode(mode) {
    if (this.globalState.performanceMode === mode) return;

    this.globalState.performanceMode = mode;
    console.log(`⚡ Performance mode switched to: ${mode}`);

    if (typeof dashboard !== 'undefined') {
      dashboard.showNotification(`Switched to ${mode} mode`, 'info');
    }

    // Force all active pollers to recalculate their timing
    this.recalculateAllDelays();
  }
}

// Global polling manager instance
const pollingManager = new UniversalPollingManager();