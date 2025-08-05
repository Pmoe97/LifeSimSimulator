/**
 * TimeSystem - Comprehensive time management for the Life Sim
 * Handles real-time progression, player energy decay, sleep cycles, and day/night simulation
 */

class TimeSystem {
  constructor(gameStateManager, player) {
    this.gameStateManager = gameStateManager;
    this.player = player;
    
    // Time state
    this.gameTime = {
      year: 2025,
      month: 8, // August
      day: 1,
      hour: 8,
      minute: 0,
      second: 0
    };
    
    this.lastRealTime = Date.now();
    this.timeMultiplier = 1;
    this.isTimePaused = false;
    this.timeUpdateInterval = null;
    
    this.init();
  }
  
  init() {
    // Initialize player time tracking if not exists
    if (!this.player.timeSystem) {
      this.player.timeSystem = {
        lastSleepTime: {...this.gameTime}, // Deep copy
        sleepDebt: 0,
        energyDecayRate: 1,
        fatigueLevel: 0
      };
    }
    
    // Start the time update loop
    this.startTimeUpdateLoop();
    
    console.log("⏰ TimeSystem initialized:", this.gameTime);
  }
  
  // === TIME PROGRESSION ===
  
  /**
   * Start the continuous time update loop
   */
  startTimeUpdateLoop() {
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
    }
    
    this.timeUpdateInterval = setInterval(() => {
      if (!this.isTimePaused) {
        this.updateGameTime();
        this.updatePlayerStats();
        this.updateTimeDisplays();
      }
    }, 1000); // Update every second
  }
  
  /**
   * Update game time based on real time passage
   */
  updateGameTime() {
    const currentRealTime = Date.now();
    const realTimeDelta = currentRealTime - this.lastRealTime;
    this.lastRealTime = currentRealTime;
    
    // Calculate how much game time should pass
    const gameTimeDelta = realTimeDelta * this.timeMultiplier;
    
    // Add the time to our game clock
    this.addGameTime(gameTimeDelta);
  }
  
  /**
   * Add time to the game clock (in milliseconds)
   */
  addGameTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    
    this.gameTime.second += totalSeconds;
    
    // Handle overflow
    if (this.gameTime.second >= 60) {
      const minutes = Math.floor(this.gameTime.second / 60);
      this.gameTime.second = this.gameTime.second % 60;
      this.gameTime.minute += minutes;
      
      if (this.gameTime.minute >= 60) {
        const hours = Math.floor(this.gameTime.minute / 60);
        this.gameTime.minute = this.gameTime.minute % 60;
        this.gameTime.hour += hours;
        
        if (this.gameTime.hour >= 24) {
          const days = Math.floor(this.gameTime.hour / 24);
          this.gameTime.hour = this.gameTime.hour % 24;
          this.gameTime.day += days;
          
          // Handle day overflow for months
          const daysInMonth = this.getDaysInMonth(this.gameTime.year, this.gameTime.month);
          if (this.gameTime.day > daysInMonth) {
            this.gameTime.day = 1;
            this.gameTime.month += 1;
            
            if (this.gameTime.month > 12) {
              this.gameTime.month = 1;
              this.gameTime.year += 1;
            }
            
            // Trigger new day event
            this.onNewDay();
          }
          
          // Check for automatic sleep at midnight if player hasn't slept
          if (this.gameTime.hour === 0 && this.gameTime.minute === 0) {
            this.checkAutoSleep();
          }
        }
      }
    }
    
    // Emit time change event
    this.gameStateManager.emit('timeChange', {
      gameTime: {...this.gameTime},
      timeMultiplier: this.timeMultiplier
    });
  }
  
  /**
   * Get number of days in a month
   */
  getDaysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }
  
  // === TIME MANIPULATION ===
  
  /**
   * Advance time by specific amounts (for activities)
   */
  advanceTimeByMinutes(minutes) {
    const milliseconds = minutes * 60 * 1000;
    this.addGameTime(milliseconds);
    
    if (window.showMessage) {
      showMessage(`Time advanced by ${minutes} minutes`);
    }
  }
  
  advanceTimeByHours(hours) {
    const milliseconds = hours * 60 * 60 * 1000;
    this.addGameTime(milliseconds);
    
    if (window.showMessage) {
      showMessage(`Time advanced by ${hours} hour${hours > 1 ? 's' : ''}`);
    }
  }
  
  /**
   * Legacy function for compatibility - convert to new system
   */
  advanceTime(multiplier = 1) {
    // Old system used 2 hours per action
    const hours = 2 * multiplier;
    this.advanceTimeByHours(hours);
  }
  
  /**
   * Set time multiplier for different activities
   */
  setTimeMultiplier(multiplier) {
    this.timeMultiplier = multiplier;
    
    if (window.showMessage) {
      showMessage(`Time speed set to ${multiplier}x`);
    }
    
    this.gameStateManager.emit('timeMultiplierChange', { multiplier });
  }
  
  /**
   * Pause/unpause time
   */
  pauseTime() {
    this.isTimePaused = true;
    
    if (window.showMessage) {
      showMessage("Time paused");
    }
    
    this.gameStateManager.emit('timePaused', { paused: true });
  }
  
  resumeTime() {
    this.isTimePaused = false;
    this.lastRealTime = Date.now(); // Reset to prevent time jump
    
    if (window.showMessage) {
      showMessage("Time resumed");
    }
    
    this.gameStateManager.emit('timePaused', { paused: false });
  }
  
  // === PLAYER STAT UPDATES ===
  
  /**
   * Update player stats based on time passage
   */
  updatePlayerStats() {
    // Calculate hours since last sleep
    const hoursSinceLastSleep = this.calculateHoursBetween(this.player.timeSystem.lastSleepTime, this.gameTime);
    
    // Energy decay over time
    if (hoursSinceLastSleep > 0) {
      const energyDecay = hoursSinceLastSleep * this.player.timeSystem.energyDecayRate / 24; // Per day
      this.player.energy = Math.round(Math.max(0, this.player.energy - energyDecay)); // Round to whole number
      
      // Increase fatigue
      this.player.timeSystem.fatigueLevel = Math.min(100, hoursSinceLastSleep / 16 * 100); // 16 hours = max fatigue
      
      // Accumulate sleep debt after 16+ hours
      if (hoursSinceLastSleep > 16) {
        this.player.timeSystem.sleepDebt = hoursSinceLastSleep - 16;
      }
    }
    
    // Update interface if needed
    if (Math.random() < 0.1) { // Only update occasionally to avoid performance issues
      if (window.updateInterfaceStats) {
        updateInterfaceStats();
      }
    }
  }
  
  /**
   * Calculate hours between two time objects
   */
  calculateHoursBetween(startTime, endTime) {
    const start = new Date(startTime.year, startTime.month - 1, startTime.day, startTime.hour, startTime.minute, startTime.second);
    const end = new Date(endTime.year, endTime.month - 1, endTime.day, endTime.hour, endTime.minute, endTime.second);
    
    return Math.abs(end - start) / (1000 * 60 * 60); // Convert to hours
  }
  
  // === TIME FORMATTING ===
  
  /**
   * Get current game time as formatted string
   */
  getCurrentGameTime() {
    const hour12 = this.gameTime.hour % 12 || 12;
    const ampm = this.gameTime.hour < 12 ? 'AM' : 'PM';
    const minute = this.gameTime.minute.toString().padStart(2, '0');
    
    return `${hour12}:${minute} ${ampm}`;
  }
  
  /**
   * Get current date as formatted string
   */
  getCurrentGameDate() {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    
    return `${months[this.gameTime.month - 1]} ${this.gameTime.day}, ${this.gameTime.year}`;
  }
  
  /**
   * Get day of week
   */
  getCurrentDayOfWeek() {
    const date = new Date(this.gameTime.year, this.gameTime.month - 1, this.gameTime.day);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
  }
  
  /**
   * Get time period (morning, afternoon, evening, night)
   */
  getTimePeriod() {
    const hour = this.gameTime.hour;
    
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 22) return 'evening';
    return 'night';
  }
  
  // === UI UPDATES ===
  
  /**
   * Update all time displays in the UI
   */
  updateTimeDisplays() {
    // Update any time displays that exist
    const timeDisplays = document.querySelectorAll('.time-display, .current-time, .game-time');
    timeDisplays.forEach(display => {
      display.textContent = this.getCurrentGameTime();
    });
    
    const dateDisplays = document.querySelectorAll('.date-display, .current-date, .game-date');
    dateDisplays.forEach(display => {
      display.textContent = this.getCurrentGameDate();
    });
    
    const dayDisplays = document.querySelectorAll('.day-display, .current-day');
    dayDisplays.forEach(display => {
      display.textContent = this.getCurrentDayOfWeek();
    });
  }
  
  // === SLEEP MANAGEMENT ===
  
  /**
   * Check if player should auto-sleep at midnight
   */
  checkAutoSleep() {
    if (!this.player.timeSystem.lastSleepTime || 
        this.calculateHoursBetween(this.player.timeSystem.lastSleepTime, this.gameTime) > 20) {
      
      if (window.showMessage) {
        showMessage("You stayed up too late! Time to sleep automatically.");
      }
      this.autoSleep();
    }
  }
  
  /**
   * Automatic sleep when player hasn't slept
   */
  autoSleep() {
    this.player.energy = Math.max(20, 100 - this.player.timeSystem.sleepDebt * 5); // Penalty for staying up
    this.player.timeSystem.lastSleepTime = {...this.gameTime};
    this.player.timeSystem.sleepDebt = 0;
    this.player.timeSystem.fatigueLevel = 0;
    
    // Small happiness penalty for forced sleep
    this.player.happiness = Math.max(0, this.player.happiness - 5);
    
    if (window.showMessage) {
      showMessage("You fell asleep from exhaustion. Try to manage your sleep better!");
    }
    
    if (window.updateInterfaceStats) {
      updateInterfaceStats();
    }
    
    this.gameStateManager.emit('playerSlept', { 
      automatic: true,
      sleepDebt: this.player.timeSystem.sleepDebt 
    });
  }
  
  /**
   * Player goes to sleep manually
   */
  sleep(hours = 8) {
    const previousEnergy = this.player.energy;
    
    // Calculate energy restoration
    const restQuality = Math.max(0.5, 1 - (this.player.timeSystem.sleepDebt / 10)); // Reduce quality with sleep debt
    const energyRestored = Math.min(100, hours * 12 * restQuality); // Up to 12 energy per hour with good rest
    
    this.player.energy = Math.min(100, this.player.energy + energyRestored);
    this.player.timeSystem.lastSleepTime = {...this.gameTime};
    this.player.timeSystem.sleepDebt = Math.max(0, this.player.timeSystem.sleepDebt - hours);
    this.player.timeSystem.fatigueLevel = 0;
    
    // Advance time by sleep duration
    this.advanceTimeByHours(hours);
    
    // Slight happiness boost for good sleep
    if (hours >= 7) {
      this.player.happiness = Math.min(100, this.player.happiness + 5);
    }
    
    this.gameStateManager.emit('playerSlept', { 
      automatic: false,
      hours: hours,
      energyRestored: energyRestored,
      restQuality: restQuality
    });
    
    if (window.showMessage) {
      showMessage(`You slept for ${hours} hours and restored ${energyRestored.toFixed(0)} energy.`);
    }
    
    if (window.updateInterfaceStats) {
      updateInterfaceStats();
    }
  }
  
  // === DAY CYCLE EVENTS ===
  
  /**
   * Trigger new day events
   */
  onNewDay() {
    // Update legacy day counter for compatibility
    this.player.day = Math.floor(this.player.day) + 1;
    
    // Progress education programs if function exists
    if (window.progressEducationPrograms) {
      progressEducationPrograms();
    }
    
    // Random happiness adjustment for new day
    const happinessChange = Math.floor(Math.random() * 6) - 2; // -2 to +3
    this.player.happiness = Math.max(0, Math.min(100, this.player.happiness + happinessChange));
    
    // Small random events
    if (Math.random() < 0.1) {
      setTimeout(() => {
        if (window.generateRandomEvent) {
          generateRandomEvent();
        }
      }, 2000);
    }
    
    // Emit new day event
    this.gameStateManager.emit('newDay', {
      day: this.player.day,
      date: this.getCurrentGameDate(),
      dayOfWeek: this.getCurrentDayOfWeek()
    });
    
    console.log(`New day started: ${this.getCurrentGameDate()}`);
  }
  
  // === SAVE/LOAD ===
  
  /**
   * Get time system data for saving
   */
  getSaveData() {
    return {
      gameTime: this.gameTime,
      timeMultiplier: this.timeMultiplier,
      lastRealTime: this.lastRealTime,
      isTimePaused: this.isTimePaused
    };
  }
  
  /**
   * Load time system data
   */
  loadSaveData(data) {
    if (data.gameTime) {
      this.gameTime = data.gameTime;
    }
    
    if (data.timeMultiplier !== undefined) {
      this.timeMultiplier = data.timeMultiplier;
    }
    
    if (data.lastRealTime) {
      this.lastRealTime = data.lastRealTime;
    }
    
    if (data.isTimePaused !== undefined) {
      this.isTimePaused = data.isTimePaused;
    }
    
    // Reset real time to prevent time jumps
    this.lastRealTime = Date.now();
    
    console.log("⏰ TimeSystem data loaded");
  }
  
  // === UTILITY METHODS ===
  
  /**
   * Get all functions that should be globally accessible
   */
  getGlobalFunctions() {
    return {
      // Time progression
      advanceTimeByMinutes: this.advanceTimeByMinutes.bind(this),
      advanceTimeByHours: this.advanceTimeByHours.bind(this),
      advanceTime: this.advanceTime.bind(this), // Legacy compatibility
      
      // Time control
      setTimeMultiplier: this.setTimeMultiplier.bind(this),
      pauseTime: this.pauseTime.bind(this),
      resumeTime: this.resumeTime.bind(this),
      
      // Time info
      getCurrentGameTime: this.getCurrentGameTime.bind(this),
      getCurrentGameDate: this.getCurrentGameDate.bind(this),
      getCurrentDayOfWeek: this.getCurrentDayOfWeek.bind(this),
      getTimePeriod: this.getTimePeriod.bind(this),
      
      // Sleep
      sleep: this.sleep.bind(this),
      autoSleep: this.autoSleep.bind(this),
      
      // Utility
      calculateHoursBetween: this.calculateHoursBetween.bind(this)
    };
  }
  
  /**
   * Get debug information
   */
  getDebugInfo() {
    return {
      gameTime: this.gameTime,
      timeMultiplier: this.timeMultiplier,
      isTimePaused: this.isTimePaused,
      playerTimeSystem: this.player.timeSystem,
      timePeriod: this.getTimePeriod(),
      formattedTime: this.getCurrentGameTime(),
      formattedDate: this.getCurrentGameDate()
    };
  }
  
  /**
   * Cleanup method
   */
  destroy() {
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
      this.timeUpdateInterval = null;
    }
  }
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TimeSystem;
} else {
  window.TimeSystem = TimeSystem;
}
