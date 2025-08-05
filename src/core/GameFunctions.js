/**
 * GameFunctions - Centralized function registry for global scope management
 * Replaces the massive list of window.functionName = functionName declarations
 * with a clean, organized system that supports modular builds
 */

class GameFunctions {
  constructor() {
    // Function registry organized by category
    this.registry = {
      // Core navigation and UI
      navigation: {},
      
      // Character and player management
      character: {},
      
      // Time system functions
      time: {},
      
      // Communication and NPCs
      communication: {},
      
      // Career and jobs
      career: {},
      
      // Inventory and items
      inventory: {},
      
      // Districts and locations
      districts: {},
      
      // Phone and apps
      phone: {},
      
      // Modal and UI management
      ui: {},
      
      // AI and generation
      ai: {},
      
      // Memory and save system
      memory: {},
      
      // Testing and debug
      testing: {}
    };
    
    // Track registration order for debugging
    this.registrationOrder = [];
    
    // Initialize
    this.init();
  }
  
  init() {
    console.log("🔧 GameFunctions registry initialized");
    
    // Make globally accessible
    window.gameFunctions = this;
  }
  
  /**
   * Register a function in a specific category
   * @param {string} category - Function category
   * @param {string} name - Function name
   * @param {Function} func - Function to register
   * @param {boolean} exposeGlobally - Whether to expose on window object (default: true)
   */
  register(category, name, func, exposeGlobally = true) {
    if (!this.registry[category]) {
      this.registry[category] = {};
    }
    
    // Register in category
    this.registry[category][name] = func;
    
    // Track registration order
    this.registrationOrder.push({ category, name, timestamp: Date.now() });
    
    // Expose globally by default for Perchance compatibility
    if (exposeGlobally) {
      window[name] = func;
    }
    
    console.log(`📝 Registered ${category}.${name}${exposeGlobally ? ' (global)' : ''}`);
  }
  
  /**
   * Register multiple functions at once
   * @param {string} category - Function category
   * @param {Object} functions - Object with function name -> function mappings
   * @param {boolean} exposeGlobally - Whether to expose on window object (default: true)
   */
  registerCategory(category, functions, exposeGlobally = true) {
    Object.entries(functions).forEach(([name, func]) => {
      this.register(category, name, func, exposeGlobally);
    });
  }
  
  /**
   * Bulk register all functions from existing declarations
   * This method helps transition from the old window.func = func pattern
   * @param {Object} functionMap - Object mapping function names to functions
   */
  bulkRegister(functionMap) {
    // Categorize functions based on name patterns
    Object.entries(functionMap).forEach(([name, func]) => {
      const category = this.categorizeFunction(name);
      this.register(category, name, func, true);
    });
  }
  
  /**
   * Categorize a function based on its name
   * @param {string} functionName - Name of the function
   * @returns {string} Category name
   */
  categorizeFunction(functionName) {
    const name = functionName.toLowerCase();
    
    // Navigation and movement
    if (name.includes('navigate') || name.includes('visit') || name.includes('return') || 
        name.includes('go') || name.includes('location') || name.includes('home')) {
      return 'navigation';
    }
    
    // Character and player
    if (name.includes('character') || name.includes('player') || name.includes('profile') || 
        name.includes('appearance') || name.includes('skill')) {
      return 'character';
    }
    
    // Time system
    if (name.includes('time') || name.includes('sleep') || name.includes('day') || 
        name.includes('hour') || name.includes('minute') || name.includes('calendar')) {
      return 'time';
    }
    
    // Communication and NPCs
    if (name.includes('message') || name.includes('talk') || name.includes('npc') || 
        name.includes('conversation') || name.includes('relationship') || name.includes('date')) {
      return 'communication';
    }
    
    // Career and jobs
    if (name.includes('job') || name.includes('career') || name.includes('work') || 
        name.includes('education') || name.includes('training') || name.includes('learning')) {
      return 'career';
    }
    
    // Inventory and items
    if (name.includes('inventory') || name.includes('item') || name.includes('shop') || 
        name.includes('buy') || name.includes('sell') || name.includes('gift')) {
      return 'inventory';
    }
    
    // Districts and locations
    if (name.includes('district') || name.includes('sublocation') || name.includes('city')) {
      return 'districts';
    }
    
    // Phone and apps
    if (name.includes('phone') || name.includes('app') || name.includes('calculator') || 
        name.includes('contact') || name.includes('photo')) {
      return 'phone';
    }
    
    // UI and modals
    if (name.includes('show') || name.includes('hide') || name.includes('toggle') || 
        name.includes('close') || name.includes('open') || name.includes('render') || 
        name.includes('modal') || name.includes('overlay')) {
      return 'ui';
    }
    
    // AI and generation
    if (name.includes('generate') || name.includes('ai') || name.includes('enhance') || 
        name.includes('create') || name.includes('image')) {
      return 'ai';
    }
    
    // Memory and save
    if (name.includes('save') || name.includes('load') || name.includes('memory') || 
        name.includes('storage') || name.includes('reset')) {
      return 'memory';
    }
    
    // Testing and debug
    if (name.includes('test') || name.includes('debug') || name.includes('add') && 
        (name.includes('money') || name.includes('item') || name.includes('sample'))) {
      return 'testing';
    }
    
    // Default category
    return 'ui';
  }
  
  /**
   * Get function by category and name
   * @param {string} category - Function category
   * @param {string} name - Function name
   * @returns {Function|null} The function or null if not found
   */
  get(category, name) {
    return this.registry[category]?.[name] || null;
  }
  
  /**
   * Get all functions in a category
   * @param {string} category - Function category
   * @returns {Object} Object with all functions in category
   */
  getCategory(category) {
    return { ...this.registry[category] } || {};
  }
  
  /**
   * Export all functions to window object (for final compilation)
   * @param {boolean} overwrite - Whether to overwrite existing window properties
   */
  exportToGlobal(overwrite = false) {
    let exported = 0;
    let skipped = 0;
    
    Object.values(this.registry).forEach(category => {
      Object.entries(category).forEach(([name, func]) => {
        if (!window[name] || overwrite) {
          window[name] = func;
          exported++;
        } else {
          skipped++;
        }
      });
    });
    
    console.log(`🌍 Exported ${exported} functions to global scope (${skipped} skipped)`);
    return { exported, skipped };
  }
  
  /**
   * Remove all functions from global scope
   */
  removeFromGlobal() {
    let removed = 0;
    
    Object.values(this.registry).forEach(category => {
      Object.keys(category).forEach(name => {
        if (window[name]) {
          delete window[name];
          removed++;
        }
      });
    });
    
    console.log(`🗑️ Removed ${removed} functions from global scope`);
    return removed;
  }
  
  /**
   * Get debug information about registered functions
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    const categoryStats = Object.entries(this.registry).map(([category, functions]) => ({
      category,
      count: Object.keys(functions).length,
      functions: Object.keys(functions)
    }));
    
    return {
      totalFunctions: this.registrationOrder.length,
      categories: categoryStats,
      registrationOrder: this.registrationOrder.slice(-10), // Last 10 registrations
      duplicatesInGlobal: this.findDuplicates()
    };
  }
  
  /**
   * Find functions that might be duplicated in global scope
   * @returns {Array} Array of potential duplicates
   */
  findDuplicates() {
    const duplicates = [];
    
    Object.values(this.registry).forEach(category => {
      Object.entries(category).forEach(([name, func]) => {
        if (window[name] && window[name] !== func) {
          duplicates.push({
            name,
            registeredFunction: func,
            globalFunction: window[name],
            match: window[name] === func
          });
        }
      });
    });
    
    return duplicates;
  }
  
  /**
   * Create a function registration helper for cleaner syntax
   * @param {string} category - Default category for registrations
   * @returns {Function} Registration helper function
   */
  createRegistrar(category) {
    return (name, func, exposeGlobally = true) => {
      this.register(category, name, func, exposeGlobally);
    };
  }
  
  /**
   * Validate that all registered functions are actually functions
   * @returns {Array} Array of invalid registrations
   */
  validate() {
    const invalid = [];
    
    Object.entries(this.registry).forEach(([category, functions]) => {
      Object.entries(functions).forEach(([name, func]) => {
        if (typeof func !== 'function') {
          invalid.push({ category, name, type: typeof func });
        }
      });
    });
    
    if (invalid.length > 0) {
      console.warn(`⚠️ Found ${invalid.length} invalid function registrations:`, invalid);
    }
    
    return invalid;
  }
}

// Create and expose the global registry
const gameRegistry = new GameFunctions();

// Helper function to create the transition from old system to new system
function createGameFunctionsMigration() {
  return {
    // Navigation functions
    navigation: {
      sleep: typeof sleep !== 'undefined' ? sleep : function() { console.warn('sleep not implemented'); },
      usePc: typeof usePc !== 'undefined' ? usePc : function() { console.warn('usePc not implemented'); },
      visitLocation: typeof visitLocation !== 'undefined' ? visitLocation : function() { console.warn('visitLocation not implemented'); },
      returnHome: typeof returnHome !== 'undefined' ? returnHome : function() { console.warn('returnHome not implemented'); },
      returnToLocation: typeof returnToLocation !== 'undefined' ? returnToLocation : function() { console.warn('returnToLocation not implemented'); },
      returnToPC: typeof returnToPC !== 'undefined' ? returnToPC : function() { console.warn('returnToPC not implemented'); }
    },
    
    // Character functions
    character: {
      checkInventory: typeof checkInventory !== 'undefined' ? checkInventory : function() { console.warn('checkInventory not implemented'); },
      showSkills: typeof showSkills !== 'undefined' ? showSkills : function() { console.warn('showSkills not implemented'); },
      startCharacterCreation: typeof startCharacterCreation !== 'undefined' ? startCharacterCreation : function() { console.warn('startCharacterCreation not implemented'); },
      goToAppearanceStep: typeof goToAppearanceStep !== 'undefined' ? goToAppearanceStep : function() { console.warn('goToAppearanceStep not implemented'); },
      generateProfilePicture: typeof generateProfilePicture !== 'undefined' ? generateProfilePicture : function() { console.warn('generateProfilePicture not implemented'); }
    },
    
    // UI Rendering functions
    ui: {
      renderInventory: typeof renderInventory !== 'undefined' ? renderInventory : function() { console.warn('renderInventory not implemented'); },
      renderSettings: typeof renderSettings !== 'undefined' ? renderSettings : function() { console.warn('renderSettings not implemented'); },
      renderSkills: typeof renderSkills !== 'undefined' ? renderSkills : function() { console.warn('renderSkills not implemented'); },
      renderCharacterProfile: typeof renderCharacterProfile !== 'undefined' ? renderCharacterProfile : function() { console.warn('renderCharacterProfile not implemented'); },
      renderPC: typeof renderPC !== 'undefined' ? renderPC : function() { console.warn('renderPC not implemented'); },
      showLoading: typeof showLoading !== 'undefined' ? showLoading : function() { console.warn('showLoading not implemented'); },
      showLoadingCycling: typeof showLoadingCycling !== 'undefined' ? showLoadingCycling : function() { console.warn('showLoadingCycling not implemented'); },
      hideLoading: typeof hideLoading !== 'undefined' ? hideLoading : function() { console.warn('hideLoading not implemented'); },
      showMessage: typeof showMessage !== 'undefined' ? showMessage : function() { console.warn('showMessage not implemented'); },
      showNotification: typeof showNotification !== 'undefined' ? showNotification : function() { console.warn('showNotification not implemented'); },
      updateInterfaceStats: typeof updateInterfaceStats !== 'undefined' ? updateInterfaceStats : function() { console.warn('updateInterfaceStats not implemented'); },
      viewCharacterProfile: typeof viewCharacterProfile !== 'undefined' ? viewCharacterProfile : function() { console.warn('viewCharacterProfile not implemented'); },
      showSettings: typeof showSettings !== 'undefined' ? showSettings : function() { console.warn('showSettings not implemented'); },
      showSleepOptions: typeof showSleepOptions !== 'undefined' ? showSleepOptions : function() { console.warn('showSleepOptions not implemented'); },
      showSleepResults: typeof showSleepResults !== 'undefined' ? showSleepResults : function() { console.warn('showSleepResults not implemented'); }
    },
    
    // Add more categories as needed...
  };
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameFunctions, gameRegistry, createGameFunctionsMigration };
} else {
  window.GameFunctions = GameFunctions;
  window.gameRegistry = gameRegistry;
  window.createGameFunctionsMigration = createGameFunctionsMigration;
}
