/**
 * ModularIntegration - Integration layer for transitioning to modular architecture
 * This file provides the bridge between old and new systems while maintaining
 * full Perchance compatibility and preparing for future modular builds
 */

class ModularIntegration {
  constructor() {
    this.initialized = false;
    this.gameStateManager = null;
    this.modalManager = null;
    this.gameFunctions = null;
    
    // Integration status tracking
    this.integrationStatus = {
      gameStateManager: false,
      modalManager: false,
      functionRegistry: false,
      duplicateCleanup: false,
      eventBindings: false
    };
    
    console.log("🔧 ModularIntegration initializing...");
  }
  
  /**
   * Initialize all modular systems
   * Call this after all original functions are loaded
   */
  async init() {
    if (this.initialized) {
      console.warn("⚠️ ModularIntegration already initialized");
      return;
    }
    
    try {
      // Step 1: Initialize GameStateManager
      await this.initGameStateManager();
      
      // Step 2: Initialize ModalManager
      await this.initModalManager();
      
      // Step 3: Initialize Function Registry
      await this.initFunctionRegistry();
      
      // Step 4: Clean up duplicates
      await this.cleanupDuplicates();
      
      // Step 5: Setup event bindings
      await this.setupEventBindings();
      
      this.initialized = true;
      console.log("✅ ModularIntegration fully initialized");
      
      // Setup global debugging helpers
      this.setupDebugging();
      
      // Initialize modular systems now that core is ready
      await this.initializeSystems();
      
    } catch (error) {
      console.error("❌ ModularIntegration initialization failed:", error);
      throw error;
    }
  }
  
  /**
   * Initialize GameStateManager and migrate existing state
   */
  async initGameStateManager() {
    try {
      // Create GameStateManager instance
      this.gameStateManager = new GameStateManager();
      
      // Migrate existing global state variables
      const existingState = this.extractExistingState();
      this.gameStateManager.setState(existingState, true); // Silent update
      
      // Setup state change handlers
      this.setupStateChangeHandlers();
      
      this.integrationStatus.gameStateManager = true;
      console.log("✅ GameStateManager initialized and state migrated");
      
    } catch (error) {
      console.error("❌ GameStateManager initialization failed:", error);
      throw error;
    }
  }
  
  /**
   * Extract existing state from global variables
   */
  extractExistingState() {
    return {
      currentLocation: window.currentLocation || "Home",
      gameState: window.gameState || "home",
      currentDistrict: window.currentDistrict || null,
      currentSubLocation: window.currentSubLocation || null,
      districtHistory: window.districtHistory || [],
      currentPhoneTab: window.currentPhoneTab || '',
      currentConversation: window.currentConversation || null,
      currentApp: window.currentApp || null,
      timeMultiplier: window.timeMultiplier || 1,
      isTimePaused: window.isTimePaused || false
    };
  }
  
  /**
   * Setup handlers for state changes to update legacy global variables
   */
  setupStateChangeHandlers() {
    // Keep legacy variables in sync for backward compatibility
    this.gameStateManager.on('locationChange', (data) => {
      window.currentLocation = data.to.location;
      window.gameState = data.to.state;
    });
    
    this.gameStateManager.on('stateChange', (data) => {
      const state = this.gameStateManager.getState();
      window.currentDistrict = state.currentDistrict;
      window.currentSubLocation = state.currentSubLocation;
      window.districtHistory = state.districtHistory;
    });
  }
  
  /**
   * Initialize ModalManager
   */
  async initModalManager() {
    try {
      this.modalManager = new ModalManager(this.gameStateManager);
      
      // Register common templates
      Object.entries(commonModalTemplates).forEach(([name, template]) => {
        this.modalManager.registerTemplate(name, template);
      });
      
      // Make globally accessible
      window.modalManager = this.modalManager;
      
      // Replace existing modal functions with new system
      this.replaceModalFunctions();
      
      this.integrationStatus.modalManager = true;
      console.log("✅ ModalManager initialized with templates");
      
    } catch (error) {
      console.error("❌ ModalManager initialization failed:", error);
      throw error;
    }
  }
  
  /**
   * Replace existing modal functions with new modal system
   */
  replaceModalFunctions() {
    // Enhanced showMessage function that uses new modal system for complex messages
    const originalShowMessage = window.showMessage;
    window.showMessage = (message, type = 'info', options = {}) => {
      if (options.useModal || message.length > 100) {
        return this.modalManager.createFromTemplate('info', 'message-modal', {
          message: message,
          title: options.title || (type === 'error' ? 'Error' : 'Information')
        });
      } else if (originalShowMessage) {
        return originalShowMessage(message);
      } else {
        // Fallback
        console.log(`📢 ${type.toUpperCase()}: ${message}`);
      }
    };
    
    // Enhanced confirm function
    window.confirmAction = (message, onConfirm, onCancel) => {
      return this.modalManager.createFromTemplate('confirmation', 'confirm-action', {
        message,
        onConfirm,
        onCancel
      });
    };
    
    // Loading modal helper
    window.showLoadingModal = (message) => {
      return this.modalManager.createFromTemplate('loading', 'loading-modal', { message });
    };
    
    window.hideLoadingModal = () => {
      this.modalManager.close('loading-modal');
    };
  }
  
  /**
   * Initialize Function Registry and migrate existing functions
   */
  async initFunctionRegistry() {
    try {
      this.gameFunctions = new GameFunctions();
      
      // Collect existing functions from global scope
      const existingFunctions = this.collectExistingFunctions();
      
      // Bulk register them
      this.gameFunctions.bulkRegister(existingFunctions);
      
      // Validate registrations
      const invalid = this.gameFunctions.validate();
      if (invalid.length > 0) {
        console.warn(`⚠️ Found ${invalid.length} invalid function registrations`);
      }
      
      this.integrationStatus.functionRegistry = true;
      console.log(`✅ Function registry initialized with ${Object.keys(existingFunctions).length} functions`);
      
    } catch (error) {
      console.error("❌ Function registry initialization failed:", error);
      throw error;
    }
  }
  
  /**
   * Collect existing functions from global scope
   */
  collectExistingFunctions() {
    const functions = {};
    
    // List of known game functions (extracted from the original file)
    const knownFunctions = [
      'sleep', 'usePc', 'checkInventory', 'showSkills', 'showSettings', 'visitLocation',
      'returnHome', 'returnToLocation', 'returnToPC', 'startJob', 'completeJob', 'abandonJob',
      'interactWithNPC', 'talkToNPC', 'sendMessage', 'sendQuickResponse', 'toggleQuickMenu',
      'askForContact', 'updateQuickResponseMenu', 'openDatePlanner', 'closeDatePlanner',
      'selectActivity', 'confirmDate', 'chooseDateOption', 'finishDate', 'handleMessageKeyDown',
      'updateRelationshipFromMessage', 'updateRelationshipStatus', 'showRelationshipChange',
      'togglePhone', 'toggleCityMap', 'handleCityMapKeydown', 'renderCityMap', 'getLocationIcon',
      'visitLocationFromMap', 'openConversation', 'sendPhoneMessage', 'tryGetPhoneNumber',
      'openPhoneApp', 'goBackToHome', 'goBackToMessages', 'sendPhoneImage', 'openContactProfile',
      'editContactInfo', 'takePhoto', 'calculatorNumber', 'calculatorOperator', 'calculatorEquals',
      'calculatorClear', 'calculatorClearEntry', 'calculatorDecimal', 'calculatorPercent',
      'updatePhoneHomeIfOpen', 'switchProfileTab', 'viewImage', 'addToGallery', 'showMessages',
      'sendAIMessage', 'viewNSFWContent', 'toggleNSFW', 'toggleSpeech', 'changeSpeechVoice',
      'changeSpeechRate', 'changeSpeechPitch', 'testSpeech', 'upgradeTools', 'getToolUpgradeCost',
      'saveGame', 'loadGame', 'resetGame', 'closeEventNotification', 'initializeTimeSystem',
      'startTimeUpdateLoop', 'updateGameTime', 'addGameTime', 'getDaysInMonth', 'advanceTimeByMinutes',
      'advanceTimeByHours', 'advanceTime', 'setTimeMultiplier', 'pauseTime', 'resumeTime',
      'updatePlayerStats', 'calculateHoursBetween', 'getCurrentGameTime', 'getCurrentGameDate',
      'getCurrentDayOfWeek', 'updateTimeDisplays', 'checkAutoSleep', 'autoSleep', 'onNewDay',
      'showSleepOptions', 'calculateSleepQuality', 'showSleepResults', 'renderCalendarApp',
      'changeCalendarMonth', 'selectCalendarDay', 'generateLocationNPCs', 'speakText',
      'showLoading', 'hideLoading', 'showLoadingCycling', 'updateLoadingProgress', 'forceSkipLoading',
      'generateRandomEvent', 'generateLocationImages', 'generateLocationImagesBackground',
      'generateJobImage', 'generateJobImageBackground', 'generateNPCImage', 'generateNPCImageBackground',
      'generateNPCResponse', 'generateEventDescription', 'renderJob', 'renderNPCInteraction',
      'renderMessages', 'renderNSFWContent', 'enhanceNPCProfile', 'initGame', 'initializeDistrictSystem',
      'showNotification', 'renderCareerCenter', 'renderJobSearch', 'renderEducationTraining',
      'renderCareerProgress', 'showEducationCategory', 'showQuickLearningType', 'showCareerSection',
      'renderQuickLearning', 'renderPCLearning', 'renderPhysicalTraining', 'renderSocialLearning',
      'renderLearningCard', 'renderSkillsSection', 'renderEducationSection', 'renderHistorySection',
      'renderAchievementsSection', 'startLearningActivity', 'simulateLearning', 'progressEducationPrograms',
      'calculateAchievements', 'getSkillRank', 'getAvailableJobs', 'startNewJob', 'executeJob',
      'selectStageOption', 'filterJobsByCategory', 'showPCSection', 'startPCActivity', 'openNPCConversation',
      'showPCUpgrades', 'exportGameData', 'importGameData', 'purchaseUpgrade', 'renderInventory',
      'getItemById', 'addItemToInventory', 'useItem', 'addSampleItems', 'addAllItems', 'unlockAllShops',
      'addMoney', 'enterDistrict', 'enterSubLocation', 'goBackInHistory', 'clearDistrictHistory',
      'generateDistrictImages', 'generateSubLocationImages', 'meetsRequirements', 'renderDistrictHub',
      'renderSubLocation', 'getTypeColor', 'getActivityIcon', 'formatActivity', 'doActivity',
      'showActivityResult', 'generateSubLocationNPCs', 'generateContextualNPC', 'getContextualJob',
      'getContextualTraits', 'generateNPCImagePrompt', 'generateNPCsDisplay', 'startConversation',
      'getSubLocationIcon', 'exploreDistrict', 'meetRandomPerson', 'viewLocalDirectory', 'lookAround',
      'addToDistrictHistory', 'detectMessageIntent', 'buildEnhancedNPCContext', 'extractPersonalityFromHistory',
      'handlePhotoRequest', 'handleContactRequest', 'shouldNPCSendPhoto', 'generatePhotoContext',
      'generateNPCPhoto', 'generatePhotoResponse', 'generatePhotoRejection', 'addPhotoToConversation',
      'addPhotoMessageToChat', 'viewPhoto', 'determineRelationshipLevel', 'getCurrentLocationName',
      'determinePlayerMood', 'extractContextualInfo', 'extractTopicReferences', 'calculateConfidence',
      'debugIntentDetection', 'enhanceNPCMemorySystem', 'generateSpeechPattern', 'analyzeConversationForMemory',
      'extractPersonalInfo', 'analyzeEmotionalTone', 'extractRelationshipCues', 'updateNPCMemory',
      'buildMemoryContext', 'upgradeNPCsWithEnhancedMemory', 'generatePhysicalDescription',
      'generateNPCBackground', 'populateSubLocationNPCs', 'renderNPCList', 'migrateNPCs',
      'startNPCMigrationSystem', 'generateEnhancedNPC', 'getRandomMood', 'getRandomFears',
      'getRandomTraits', 'generateEnhancedPhysicalDescription', 'checkImageUrl', 'validateGameImages',
      'updateLocationWithShops', 'showDistrictShops', 'closeShopsOverlay', 'openShop', 'closeShopOverlay',
      'purchaseItem', 'viewItemDetails', 'closeItemDetails', 'viewItemImage', 'closeItemImage',
      'giveGift', 'closeGiftOptions', 'closeGiftResponse', 'showShopTab', 'sellItem', 'sellMultiple',
      'startCharacterCreation', 'goToAppearanceStep', 'generateProfilePicture', 'togglePictureMode',
      'clearProfilePicture', 'getPlayerPhysicalDescription', 'getPlayerPhotoPrompt', 'goToBackgroundStep',
      'toggleTrait', 'toggleInterest', 'goToSkillsStep', 'increaseSkill', 'decreaseSkill', 'updateSkillUI',
      'finishCharacterCreation', 'completeCharacterCreation', 'startGame', 'viewCharacterProfile',
      'renderCharacterProfile', 'editCharacterProfile', 'saveProfileChanges', 'generateNewProfilePicture'
    ];
    
    // Collect functions that exist in global scope
    knownFunctions.forEach(funcName => {
      if (typeof window[funcName] === 'function') {
        functions[funcName] = window[funcName];
      }
    });
    
    return functions;
  }
  
  /**
   * Clean up duplicate function declarations
   */
  async cleanupDuplicates() {
    try {
      // Find and report duplicates
      const duplicates = this.gameFunctions.findDuplicates();
      
      if (duplicates.length > 0) {
        console.log(`🧹 Found ${duplicates.length} potential duplicate functions`);
        
        // For now, just log them - in production you might want to resolve conflicts
        duplicates.forEach(dup => {
          console.log(`  - ${dup.name}: ${dup.match ? 'matches' : 'conflicts'}`);
        });
      }
      
      this.integrationStatus.duplicateCleanup = true;
      console.log("✅ Duplicate cleanup completed");
      
    } catch (error) {
      console.error("❌ Duplicate cleanup failed:", error);
      throw error;
    }
  }
  
  /**
   * Setup event bindings between systems
   */
  async setupEventBindings() {
    try {
      // Bind GameStateManager events to existing systems
      this.gameStateManager.on('locationChange', (data) => {
        // Update time displays when location changes
        if (typeof updateTimeDisplays === 'function') {
          updateTimeDisplays();
        }
        
        // Update interface stats
        if (typeof updateInterfaceStats === 'function') {
          updateInterfaceStats();
        }
      });
      
      this.gameStateManager.on('stateChange', (data) => {
        console.log(`🎮 Game state changed: ${data.from} → ${data.to}`);
        
        // Close phone if changing to certain states
        if (['job', 'conversation'].includes(data.to) && window.phoneOverlay) {
          if (typeof togglePhone === 'function') {
            togglePhone();
          }
        }
      });
      
      this.gameStateManager.on('modalOpen', (data) => {
        console.log(`📱 Modal opened: ${data.modalId}`);
      });
      
      this.gameStateManager.on('modalClose', (data) => {
        console.log(`📱 Modal closed: ${data.modalId}`);
      });
      
      this.integrationStatus.eventBindings = true;
      console.log("✅ Event bindings setup completed");
      
    } catch (error) {
      console.error("❌ Event bindings setup failed:", error);
      throw error;
    }
  }
  
  /**
   * Initialize all modular systems after core components are ready
   */
  async initializeSystems() {
    console.log("Initializing modular systems...");
    
    try {
      // Initialize TimeSystem
      if (typeof TimeSystem !== 'undefined') {
        window.timeSystem = new TimeSystem(this.gameStateManager);
        window.timeSystem.init();
        console.log("TimeSystem initialized");
      }

      // Initialize LocationSystem
      if (typeof LocationSystem !== 'undefined') {
        window.locationSystem = new LocationSystem(this.gameStateManager, this.modalManager);
        window.locationSystem.init();
        console.log("LocationSystem initialized");
      }

      // Initialize UIRenderer
      if (typeof UIRenderer !== 'undefined') {
        window.uiRenderer = new UIRenderer(this.gameStateManager, this.modalManager, window.timeSystem, window.locationSystem);
        window.uiRenderer.init();
        console.log("UIRenderer initialized");
      }

      // Initialize JobSystem
      if (typeof JobSystem !== 'undefined') {
        window.jobSystem = new JobSystem(this.gameStateManager, this.modalManager);
        window.jobSystem.init();
        console.log("JobSystem initialized");
      }

      // Initialize NPCSystem
      if (typeof NPCSystem !== 'undefined') {
        window.npcSystem = new NPCSystem(this.gameStateManager, this.modalManager);
        window.npcSystem.init();
        console.log("NPCSystem initialized");
      }

      // Initialize PhoneSystem
      if (typeof PhoneSystem !== 'undefined') {
        window.phoneSystem = new PhoneSystem(this.gameStateManager, this.modalManager);
        window.phoneSystem.init();
        console.log("PhoneSystem initialized");
      }

      console.log("All modular systems initialized successfully");
    } catch (error) {
      console.error("Error initializing systems:", error);
    }
  }
  
  /**
   * Setup debugging helpers
   */
  setupDebugging() {
    // Global debugging helpers
    window.debugModular = {
      // State management
      getState: () => this.gameStateManager?.getDebugInfo(),
      setState: (newState) => this.gameStateManager?.setState(newState),
      
      // Function registry
      getFunctions: () => this.gameFunctions?.getDebugInfo(),
      listFunctions: (category) => this.gameFunctions?.getCategory(category),
      
      // Modal management
      getModals: () => Array.from(this.gameStateManager?.getState('activeModals') || []),
      closeAllModals: () => this.modalManager?.closeAll(),
      
      // Integration status
      getStatus: () => this.integrationStatus,
      
      // Test helpers
      testModal: () => {
        this.modalManager?.createFromTemplate('info', 'test-modal', {
          message: 'This is a test modal from the new system!'
        });
      },
      
      testStateChange: () => {
        this.gameStateManager?.setState({
          currentLocation: 'Test Location',
          gameState: 'testing'
        });
      }
    };
    
    console.log("🐛 Debug helpers available at window.debugModular");
  }
  
  /**
   * Get integration status report
   */
  getIntegrationReport() {
    return {
      initialized: this.initialized,
      status: this.integrationStatus,
      systems: {
        gameStateManager: !!this.gameStateManager,
        modalManager: !!this.modalManager,
        gameFunctions: !!this.gameFunctions
      },
      functionCount: this.gameFunctions ? Object.keys(this.gameFunctions.registry).reduce((total, category) => {
        return total + Object.keys(this.gameFunctions.registry[category]).length;
      }, 0) : 0,
      modalCount: this.gameStateManager ? this.gameStateManager.getState('activeModals').size : 0
    };
  }
}

// Create integration instance
const modularIntegration = new ModularIntegration();

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ModularIntegration;
} else {
  window.ModularIntegration = ModularIntegration;
  window.modularIntegration = modularIntegration;
}

// Auto-initialize when ready (after original game functions are loaded)
if (typeof window !== 'undefined') {
  // Wait for game to be ready, then initialize
  const initWhenReady = () => {
    if (typeof initGame === 'function' && typeof player !== 'undefined') {
      console.log("🚀 Initializing modular systems...");
      modularIntegration.init().then(() => {
        console.log("✅ Modular systems ready!");
        console.log("📊 Integration Report:", modularIntegration.getIntegrationReport());
      }).catch(error => {
        console.error("❌ Modular initialization failed:", error);
      });
    } else {
      // Try again in 100ms
      setTimeout(initWhenReady, 100);
    }
  };
  
  // Start checking when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWhenReady);
  } else {
    initWhenReady();
  }
}
