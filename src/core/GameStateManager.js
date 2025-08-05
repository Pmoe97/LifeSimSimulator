/**
 * GameStateManager - Centralized state management for the Life Sim
 * Single source of truth for game state, location tracking, and UI modals
 * Emits events for other systems to react to state changes
 */

class GameStateManager {
  constructor() {
    // Core game state
    this.state = {
      // Location tracking
      currentLocation: "Home",
      gameState: "home", // home, city, job, relationship, district, sublocation
      currentDistrict: null,
      currentSubLocation: null,
      districtHistory: [],
      
      // UI state tracking
      activeModals: new Set(),
      currentActivity: null, // job, conversation, date, etc.
      
      // Phone/app state
      currentPhoneTab: '',
      currentConversation: null,
      currentApp: null,
      
      // Time system state
      timeMultiplier: 1,
      isTimePaused: false,
      
      // Player context
      mood: null,
      currentNPC: null,
      
      // Debug mode
      debugMode: false
    };
    
    // Event listeners for state changes
    this.listeners = {
      locationChange: [],
      stateChange: [],
      modalOpen: [],
      modalClose: [],
      activityChange: [],
      npcInteraction: []
    };
    
    // Modal registry for proper cleanup
    this.modalRegistry = new Map();
    
    // Initialize
    this.init();
  }
  
  init() {
    if (this.state.debugMode) {
      console.log("🎮 GameStateManager initialized");
    }
    
    // Make globally accessible while maintaining encapsulation
    window.gameStateManager = this;
    
    // Bind methods to prevent context loss
    this.setState = this.setState.bind(this);
    this.getState = this.getState.bind(this);
    this.emit = this.emit.bind(this);
  }
  
  // === STATE MANAGEMENT ===
  
  /**
   * Update state and emit change events
   * @param {Object} newState - Partial state object to merge
   * @param {boolean} silent - Skip event emission if true
   */
  setState(newState, silent = false) {
    const prevState = { ...this.state };
    
    // Deep merge new state
    this.state = { ...this.state, ...newState };
    
    if (!silent) {
      // Emit specific events based on what changed
      if (prevState.currentLocation !== this.state.currentLocation || 
          prevState.gameState !== this.state.gameState) {
        this.emit('locationChange', {
          from: { location: prevState.currentLocation, state: prevState.gameState },
          to: { location: this.state.currentLocation, state: this.state.gameState }
        });
      }
      
      if (prevState.gameState !== this.state.gameState) {
        this.emit('stateChange', {
          from: prevState.gameState,
          to: this.state.gameState,
          context: this.getLocationContext()
        });
      }
      
      if (prevState.currentActivity !== this.state.currentActivity) {
        this.emit('activityChange', {
          from: prevState.currentActivity,
          to: this.state.currentActivity
        });
      }
      
      if (prevState.currentNPC !== this.state.currentNPC) {
        this.emit('npcInteraction', {
          npc: this.state.currentNPC,
          context: this.getLocationContext()
        });
      }
    }
    
    if (this.state.debugMode) {
      console.log("🔄 State updated:", { prevState, newState: this.state });
    }
  }
  
  /**
   * Get current state or specific state property
   * @param {string} key - Optional key to get specific state property
   * @returns {any} State object or specific property
   */
  getState(key = null) {
    return key ? this.state[key] : { ...this.state };
  }
  
  /**
   * Get current location context for other systems
   * @returns {Object} Location context object
   */
  getLocationContext() {
    return {
      location: this.state.currentLocation,
      gameState: this.state.gameState,
      district: this.state.currentDistrict,
      subLocation: this.state.currentSubLocation,
      activity: this.state.currentActivity,
      npc: this.state.currentNPC
    };
  }
  
  // === LOCATION MANAGEMENT ===
  
  /**
   * Navigate to a new location
   * @param {string} location - Location name
   * @param {string} state - Game state (optional, inferred from location)
   * @param {Object} options - Additional navigation options
   */
  navigateTo(location, state = null, options = {}) {
    const prevLocation = this.state.currentLocation;
    
    // Infer state from location if not provided
    if (!state) {
      state = this.inferStateFromLocation(location);
    }
    
    // Update district history if navigating within districts
    if (state === 'district' && options.district) {
      this.addToDistrictHistory(options.district, options.subLocation);
    }
    
    this.setState({
      currentLocation: location,
      gameState: state,
      currentDistrict: options.district || null,
      currentSubLocation: options.subLocation || null,
      currentActivity: options.activity || null
    });
    
    if (this.state.debugMode) {
      console.log(`🗺️  Navigated from ${prevLocation} to ${location} (${state})`);
    }
  }
  
  /**
   * Go back in navigation history
   */
  goBack() {
    if (this.state.districtHistory.length > 1) {
      // Remove current location
      this.state.districtHistory.pop();
      
      // Get previous location
      const prev = this.state.districtHistory[this.state.districtHistory.length - 1];
      if (prev) {
        this.navigateTo(prev.location, prev.state, {
          district: prev.district,
          subLocation: prev.subLocation
        });
      }
    } else {
      // Fallback to home
      this.navigateTo("Home", "home");
    }
  }
  
  /**
   * Add location to district navigation history
   * @param {string} district - District ID
   * @param {string} subLocation - Sub-location name (optional)
   */
  addToDistrictHistory(district, subLocation = null) {
    const entry = {
      location: district,
      state: subLocation ? 'sublocation' : 'district',
      district: district,
      subLocation: subLocation,
      timestamp: Date.now()
    };
    
    // Avoid duplicate consecutive entries
    const lastEntry = this.state.districtHistory[this.state.districtHistory.length - 1];
    if (!lastEntry || 
        lastEntry.district !== district || 
        lastEntry.subLocation !== subLocation) {
      this.state.districtHistory.push(entry);
      
      // Cap history length
      if (this.state.districtHistory.length > 10) {
        this.state.districtHistory.shift();
      }
    }
  }
  
  /**
   * Infer game state from location name
   * @param {string} location - Location name
   * @returns {string} Inferred game state
   */
  inferStateFromLocation(location) {
    if (location === "Home") return "home";
    if (location === "Career Center") return "career";
    if (location.includes("District")) return "district";
    return "city"; // Default
  }
  
  // === MODAL MANAGEMENT ===
  
  /**
   * Register and open a modal with proper cleanup tracking
   * @param {string} modalId - Unique modal identifier
   * @param {HTMLElement} modalElement - Modal DOM element
   * @param {Object} options - Modal options
   */
  openModal(modalId, modalElement, options = {}) {
    // Close existing modal if specified
    if (options.replaceExisting && this.modalRegistry.has(modalId)) {
      this.closeModal(modalId);
    }
    
    // Register modal
    this.modalRegistry.set(modalId, {
      element: modalElement,
      eventListeners: [],
      options: options,
      openedAt: Date.now()
    });
    
    // Track in active modals
    this.state.activeModals.add(modalId);
    
    // Add to DOM
    document.body.appendChild(modalElement);
    
    // Setup close handlers if enabled
    if (options.closeOnEscape !== false) {
      this.addModalEventListener(modalId, document, 'keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeModal(modalId);
        }
      });
    }
    
    if (options.closeOnClickOutside !== false) {
      this.addModalEventListener(modalId, modalElement, 'click', (e) => {
        if (e.target === modalElement) {
          this.closeModal(modalId);
        }
      });
    }
    
    this.emit('modalOpen', { modalId, options });
    
    if (this.state.debugMode) {
      console.log(`📱 Modal opened: ${modalId}`);
    }
  }
  
  /**
   * Close and cleanup a modal
   * @param {string} modalId - Modal identifier
   */
  closeModal(modalId) {
    const modal = this.modalRegistry.get(modalId);
    if (!modal) {
      console.warn(`⚠️ Attempted to close non-existent modal: ${modalId}`);
      return;
    }
    
    // Remove all event listeners
    modal.eventListeners.forEach(({ element, event, handler }) => {
      element.removeEventListener(event, handler);
    });
    
    // Remove from DOM
    if (modal.element && modal.element.parentNode) {
      modal.element.parentNode.removeChild(modal.element);
    }
    
    // Cleanup registry
    this.modalRegistry.delete(modalId);
    this.state.activeModals.delete(modalId);
    
    this.emit('modalClose', { modalId });
    
    if (this.state.debugMode) {
      console.log(`📱 Modal closed: ${modalId}`);
    }
  }
  
  /**
   * Add event listener to modal with automatic cleanup tracking
   * @param {string} modalId - Modal identifier
   * @param {HTMLElement} element - Element to attach listener to
   * @param {string} event - Event type
   * @param {Function} handler - Event handler
   */
  addModalEventListener(modalId, element, event, handler) {
    const modal = this.modalRegistry.get(modalId);
    if (!modal) return;
    
    element.addEventListener(event, handler);
    modal.eventListeners.push({ element, event, handler });
  }
  
  /**
   * Close all open modals
   */
  closeAllModals() {
    const modalIds = Array.from(this.state.activeModals);
    modalIds.forEach(modalId => this.closeModal(modalId));
  }
  
  /**
   * Check if any modals are open
   * @returns {boolean}
   */
  hasOpenModals() {
    return this.state.activeModals.size > 0;
  }
  
  // === EVENT SYSTEM ===
  
  /**
   * Add event listener
   * @param {string} event - Event name
   * @param {Function} callback - Event callback
   */
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }
  
  /**
   * Remove event listener
   * @param {string} event - Event name
   * @param {Function} callback - Event callback to remove
   */
  off(event, callback) {
    if (!this.listeners[event]) return;
    
    const index = this.listeners[event].indexOf(callback);
    if (index > -1) {
      this.listeners[event].splice(index, 1);
    }
  }
  
  /**
   * Emit event to all listeners
   * @param {string} event - Event name
   * @param {any} data - Event data
   */
  emit(event, data) {
    if (!this.listeners[event]) return;
    
    this.listeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`❌ Error in event listener for ${event}:`, error);
      }
    });
  }
  
  // === ACTIVITY MANAGEMENT ===
  
  /**
   * Start a new activity (job, conversation, etc.)
   * @param {string} activityType - Type of activity
   * @param {Object} data - Activity data
   */
  startActivity(activityType, data = {}) {
    this.setState({
      currentActivity: {
        type: activityType,
        data: data,
        startedAt: Date.now()
      }
    });
  }
  
  /**
   * End current activity
   */
  endActivity() {
    if (this.state.currentActivity) {
      const activity = this.state.currentActivity;
      this.setState({
        currentActivity: null
      });
      
      if (this.state.debugMode) {
        const duration = Date.now() - activity.startedAt;
        console.log(`⏰ Activity ended: ${activity.type} (${duration}ms)`);
      }
    }
  }
  
  // === UTILITY METHODS ===
  
  /**
   * Enable/disable debug mode
   * @param {boolean} enabled - Debug mode state
   */
  setDebugMode(enabled) {
    this.state.debugMode = enabled;
    console.log(`🐛 Debug mode ${enabled ? 'enabled' : 'disabled'}`);
  }
  
  /**
   * Get debug info about current state
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    return {
      state: this.state,
      activeModals: Array.from(this.state.activeModals),
      modalRegistry: Array.from(this.modalRegistry.keys()),
      listenerCounts: Object.keys(this.listeners).map(event => ({
        event,
        count: this.listeners[event].length
      }))
    };
  }
  
  /**
   * Reset state to initial values
   */
  reset() {
    this.closeAllModals();
    this.state = {
      currentLocation: "Home",
      gameState: "home",
      currentDistrict: null,
      currentSubLocation: null,
      districtHistory: [],
      activeModals: new Set(),
      currentActivity: null,
      currentPhoneTab: '',
      currentConversation: null,
      currentApp: null,
      timeMultiplier: 1,
      isTimePaused: false,
      mood: null,
      currentNPC: null,
      debugMode: this.state.debugMode // Preserve debug mode
    };
    
    if (this.state.debugMode) {
      console.log("🔄 GameStateManager reset to initial state");
    }
  }
}

// Export for modular builds (will be available as window.GameStateManager in compiled version)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GameStateManager;
} else {
  window.GameStateManager = GameStateManager;
}
