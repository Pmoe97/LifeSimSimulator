/**
 * LocationSystem.js - Comprehensive Location and Navigation Management
 * 
 * Handles all location-related functionality including:
 * - Home hub rendering and management
 * - City map and navigation system
 * - District hub exploration with sub-locations
 * - Location-based NPC generation and activities
 * - Travel mechanics and energy costs
 * - Dynamic location image generation
 * - Breadcrumb navigation and history tracking
 * - Location state management and UI coordination
 */

class LocationSystem {
  constructor(gameStateManager, modalManager, timeSystem) {
    this.gameStateManager = gameStateManager;
    this.modalManager = modalManager;
    this.timeSystem = timeSystem;
    this.initialized = false;
    
    // Current location state
    this.currentLocation = null;
    this.currentDistrict = null;
    this.currentSubLocation = null;
    this.districtHistory = [];
    
    // UI references
    this.mainContainer = null;
    this.cityMapOverlay = null;
    
    // Bind methods to preserve context
    this.renderHome = this.renderHome.bind(this);
    this.renderLocation = this.renderLocation.bind(this);
    this.renderDistrictHub = this.renderDistrictHub.bind(this);
    this.renderSubLocation = this.renderSubLocation.bind(this);
    this.toggleCityMap = this.toggleCityMap.bind(this);
    this.visitLocationFromMap = this.visitLocationFromMap.bind(this);
    this.visitLocation = this.visitLocation.bind(this);
    this.enterDistrict = this.enterDistrict.bind(this);
    this.enterSubLocation = this.enterSubLocation.bind(this);
    this.goBackInHistory = this.goBackInHistory.bind(this);
    this.returnHome = this.returnHome.bind(this);
    this.handleCityMapKeydown = this.handleCityMapKeydown.bind(this);
    
    console.log("LocationSystem initialized");
  }

  init() {
    this.initDOMElements();
    this.setupEventListeners();
    this.initialized = true;
    console.log("LocationSystem ready");
  }

  initDOMElements() {
    this.mainContainer = document.getElementById('gameContainer') || document.body;
  }

  setupEventListeners() {
    // Listen for game state changes to update location context
    if (this.gameStateManager) {
      this.gameStateManager.on('stateChange', (data) => {
        if (data.to === 'home') {
          this.currentLocation = 'Home';
          this.currentDistrict = null;
          this.currentSubLocation = null;
        }
      });
    }
  }

  // ===== HOME SYSTEM =====

  renderHome() {
    if (!this.mainContainer) this.initDOMElements();
    
    let homeHtml = `
      <div id="homeHubCtn">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px;">
          <div>
            <h1>Life Sim</h1>
            <div style="font-size: 16px; color: #666; margin-top: 5px;">
              <strong>${this.getCurrentGameDate()}</strong> - ${this.getCurrentGameTime()} (${this.getCurrentDayOfWeek()})
            </div>
          </div>
          <div style="display: flex; align-items: center;">
            ${player.profilePicture ? 
              `<div style="width: 50px; height: 50px; border-radius: 50%; overflow: hidden; margin-right: 10px;">
                <img src="${player.profilePicture}" style="width: 100%; height: 100%; object-fit: cover;">
              </div>` : ''}
            <div style="text-align: right;">
              <div style="font-weight: bold; font-size: 18px;">${player.name}</div>
              <div style="font-size: 14px; color: #666;">${player.age} years old</div>
            </div>
          </div>
        </div>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:10px; background:#f0f0f0; border-radius:5px;">
          <div>Money: $${player.money}</div>
          <div>Energy: ${Math.round(player.energy)}/100</div>
          <div>Happiness: ${Math.round(player.happiness)}/100</div>
          <div>Fatigue: ${this.timeSystem ? Math.round(this.timeSystem.getFatigueLevel()) : 0}%</div>
        </div>
        
        <div id="homeCtn" style="max-width: 600px; margin: 0 auto;">
          <div id="homeActionsCtn" style="background:#f8f8f8; padding:25px; border-radius:10px; text-align:center;">
            <h2>🏠 Your Home</h2>
            ${this.getHomeLocationImage()}
            <p style="margin-bottom: 25px; color: #666;">${this.getHomeDescription()}</p>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 25px;">
              <button onclick="sleep()" style="padding: 12px; background: #6f42c1; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#5a2d91'" onmouseout="this.style.background='#6f42c1'">💤 Sleep (Choose Duration)</button>
              <button onclick="usePc()" style="padding: 12px; background: #17a2b8; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#138496'" onmouseout="this.style.background='#17a2b8'">💻 Use PC</button>
              <button onclick="checkInventory()" style="padding: 12px; background: #fd7e14; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#e06910'" onmouseout="this.style.background='#fd7e14'">🎒 Check Inventory</button>
              <button onclick="viewCharacterProfile()" style="padding: 12px; background: #e83e8c; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#d4387d'" onmouseout="this.style.background='#e83e8c'">👤 Character Profile</button>
              <button onclick="showSkills()" style="padding: 12px; background: #20c997; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#1aa179'" onmouseout="this.style.background='#20c997'">⭐ View Skills</button>
              <button onclick="showSettings()" style="padding: 12px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#5a6268'" onmouseout="this.style.background='#6c757d'">⚙️ Settings</button>
            </div>
            
            <div style="padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 10px; margin-top: 20px;">
              <h3 style="margin: 0 0 10px 0;">🌆 Ready to Explore?</h3>
              <p style="margin: 0 0 15px 0; opacity: 0.9;">The city awaits with countless opportunities and adventures!</p>
              <button onclick="locationSystem.toggleCityMap()" style="padding: 15px 30px; background: rgba(255,255,255,0.2); color: white; border: 2px solid white; border-radius: 8px; cursor: pointer; font-size: 16px; font-weight: bold; transition: all 0.3s ease;" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">🗺️ Open City Explorer</button>
            </div>
          </div>
        </div>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = homeHtml;
    }
    
    // Update game state
    if (this.gameStateManager) {
      this.gameStateManager.setState({
        screen: 'home',
        location: 'Home'
      });
    }
    
    this.currentLocation = 'Home';
    this.currentDistrict = null;
    this.currentSubLocation = null;
    
    // Speak welcome message if available
    if (typeof speakText === 'function') {
      if (player.day === 1) {
        speakText("Welcome to your new life. What would you like to do today?");
      } else {
        speakText(`Day ${Math.floor(player.day)} of your life simulation. What's the plan for today?`);
      }
    }
  }

  // ===== LOCATION RENDERING =====

  renderLocation(locationName) {
    if (!this.mainContainer) this.initDOMElements();
    
    let location = this.findLocationByName(locationName);
    if (!location) {
      console.error(`Location '${locationName}' not found`);
      return;
    }
    
    // Special handling for Career Center
    if (locationName === "Career Center") {
      if (typeof renderCareerCenter === 'function') {
        renderCareerCenter();
        return;
      }
    }
    
    let locationHtml = `
      <div id="locationCtn">
        <h1>${location.name}</h1>
        ${this.getLocationImage(location)}
        <p>${location.description}</p>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:10px; background:#f0f0f0; border-radius:5px;">
          <div>Money: $${player.money}</div>
          <div>Energy: ${player.energy}/100</div>
          <div>Health: ${player.health}/100</div>
          <div>Happiness: ${player.happiness}/100</div>
        </div>
        
        <div style="display:flex; gap:20px;">
          <div id="activitiesCtn" style="flex:1; background:#f8f8f8; padding:15px; border-radius:5px;">
            <h2>🎯 Activities & Opportunities</h2>
            <p>Discover what this area has to offer and make the most of your visit!</p>
            
            <div style="margin:15px 0; padding:15px; background:#e8f4e8; border-radius:8px; border-left:4px solid #4CAF50;">
              <h3>✨ What's Available Here</h3>
              <p>• Unique experiences and interactions</p>
              <p>• Local opportunities and discoveries</p>
              <p>• Chance encounters with interesting people</p>
              <p>• Random events and adventures</p>
              <div style="margin-top:15px;">
                <button onclick="generateRandomEvent()" style="padding:10px 20px; background:#4CAF50; color:white; border:none; border-radius:5px; cursor:pointer; margin-right:10px;">🎲 Explore Area</button>
                <button onclick="lookAround()" style="padding:10px 20px; background:#17a2b8; color:white; border:none; border-radius:5px; cursor:pointer;">👀 Look Around</button>
              </div>
            </div>
            
            ${this.renderLocationShops(location)}
          </div>
          
          <div id="npcsCtn" style="flex:1; background:#f8f8f8; padding:15px; border-radius:5px;">
            <h2>People Around</h2>
            <div id="npcListCtn">
              ${this.generateLocationNPCs(location.name)}
            </div>
          </div>
        </div>
        
        <button onclick="locationSystem.returnHome()" style="margin-top:20px; padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer;">🏠 Return Home</button>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = locationHtml;
    }
    
    this.currentLocation = locationName;
    
    // Update game state
    if (this.gameStateManager) {
      this.gameStateManager.setState({
        screen: 'location',
        location: locationName
      });
    }
    
    // Speak location description if available
    if (typeof speakText === 'function') {
      speakText(`You are now in ${location.name}. ${location.description}`);
    }
  }

  // ===== CITY MAP SYSTEM =====

  toggleCityMap() {
    const existingOverlay = document.querySelector('.city-map-overlay');
    if (existingOverlay) {
      document.body.removeChild(existingOverlay);
      document.removeEventListener('keydown', this.handleCityMapKeydown);
      return;
    }
    
    const overlay = document.createElement('div');
    overlay.className = 'city-map-overlay';
    overlay.innerHTML = this.renderCityMap();
    
    // Add click-outside-to-close functionality
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.toggleCityMap();
      }
    });
    
    document.body.appendChild(overlay);
    this.cityMapOverlay = overlay;
    
    // Add keyboard support
    document.addEventListener('keydown', this.handleCityMapKeydown);
    
    // Animate in
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      const container = overlay.querySelector('.city-map-container');
      if (container) {
        container.style.transform = 'scale(1)';
      }
    });
  }

  handleCityMapKeydown(e) {
    if (e.key === 'Escape') {
      this.toggleCityMap();
    }
  }

  renderCityMap() {
    const currentLocationDisplay = this.getCurrentLocationDisplay();
    const majorLocations = this.getMajorLocations();
    
    return `
      <div class="city-map-container" style="
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.8); display: flex; justify-content: center; 
        align-items: center; z-index: 1000; opacity: 0; transition: all 0.3s ease;
      ">
        <div style="
          background: white; border-radius: 15px; padding: 20px; 
          max-width: 90vw; max-height: 90vh; overflow-y: auto;
          transform: scale(0.9); transition: all 0.3s ease;
        ">
          <div class="city-map-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h2>🗺️ City Explorer</h2>
            <button class="city-map-close" onclick="locationSystem.toggleCityMap()" style="
              background: none; border: none; font-size: 24px; cursor: pointer;
              width: 30px; height: 30px; border-radius: 50%; 
              display: flex; align-items: center; justify-content: center;
            " title="Close Map (Esc)">×</button>
          </div>
          
          <div class="city-map-content">
            <div style="text-align: center; margin-bottom: 25px; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
              <h3 style="margin: 0 0 8px 0; font-size: 20px;">Current Location</h3>
              <p style="margin: 0; font-size: 18px; font-weight: bold; opacity: 0.95;">${currentLocationDisplay}</p>
              <div style="margin-top: 10px; font-size: 14px; opacity: 0.8;">
                Choose your destination and start exploring!
              </div>
            </div>
            
            <div class="city-locations-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px;">
              ${majorLocations.map((location, index) => this.renderLocationCard(location, index)).join('')}
            </div>
            
            <div style="text-align: center; margin-top: 25px; padding: 15px; background: #f8f9fa; border-radius: 10px; color: #666; font-size: 14px;">
              💡 <strong>Tip:</strong> Click on any district to explore its unique locations and opportunities • Press <strong>ESC</strong> to close
            </div>
          </div>
        </div>
      </div>
      
      <style>
        .city-map-overlay {
          backdrop-filter: blur(5px);
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .location-card {
          animation: fadeInUp 0.6s ease-out both;
        }
        
        .location-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 8px 25px rgba(0,0,0,0.15);
        }
        
        .current-location {
          transform: translateY(0) !important;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1) !important;
        }
      </style>
    `;
  }

  renderLocationCard(location, index) {
    const isCurrent = this.isCurrentLocation(location);
    
    return `
      <div class="location-card ${isCurrent ? 'current-location' : ''}" 
           onclick="${isCurrent ? '' : `locationSystem.visitLocationFromMap('${location.name}')`}"
           style="
             position: relative;
             background: ${isCurrent ? 'linear-gradient(135deg, #28a745, #20c997)' : 'white'};
             color: ${isCurrent ? 'white' : '#333'};
             border: 2px solid ${isCurrent ? '#28a745' : '#e9ecef'};
             border-radius: 15px;
             padding: 25px;
             cursor: ${isCurrent ? 'default' : 'pointer'};
             transition: all 0.3s ease;
             box-shadow: 0 4px 15px rgba(0,0,0,0.1);
             animation-delay: ${index * 0.1}s;
             transform: translateY(20px);
             opacity: 0;
           ">
        
        ${isCurrent ? '<div class="current-location-badge" style="position: absolute; top: -10px; right: -10px; background: #fff; color: #28a745; padding: 5px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">📍 You are here</div>' : ''}
        
        <div class="location-card-header" style="text-align: center; margin-bottom: 15px;">
          <div class="location-icon" style="font-size: 48px; margin-bottom: 10px; ${isCurrent ? 'filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2))' : ''}">${location.icon}</div>
          <h3 class="location-name" style="margin: 0; font-size: 22px; font-weight: bold;">${location.name}</h3>
        </div>
        
        <p class="location-description" style="
          margin: 0 0 20px 0; 
          font-size: 14px; 
          line-height: 1.5; 
          opacity: ${isCurrent ? '0.9' : '0.7'};
          text-align: center;
        ">${location.description}</p>
        
        ${location.isDistrict ? `
          <div class="district-info" style="
            margin: 15px 0; 
            padding: 12px; 
            background: ${isCurrent ? 'rgba(255,255,255,0.2)' : '#f8f9fa'}; 
            border-radius: 8px; 
            font-size: 13px;
            text-align: center;
          ">
            <strong>${isCurrent ? '🌟' : '📍'} District Features:</strong><br>
            ${this.getDistrictSubLocationCount(location.district)} unique locations to discover
          </div>
        ` : ''}
        
        <div class="location-actions" style="text-align: center; margin-top: 20px;">
          ${isCurrent ? 
            '<button class="location-visit-btn" style="background: rgba(255,255,255,0.3); color: white; border: 2px solid white; padding: 12px 24px; border-radius: 8px; cursor: not-allowed; font-weight: bold;" disabled>Current Location</button>' :
            `<button class="location-visit-btn" style="
              background: linear-gradient(135deg, #007bff, #0056b3); 
              color: white; 
              border: none; 
              padding: 12px 24px; 
              border-radius: 8px; 
              cursor: pointer; 
              font-weight: bold; 
              transition: all 0.3s ease;
              box-shadow: 0 2px 8px rgba(0,123,255,0.3);
            " onmouseover="this.style.background='linear-gradient(135deg, #0056b3, #004085)'; this.style.transform='scale(1.05)'" onmouseout="this.style.background='linear-gradient(135deg, #007bff, #0056b3)'; this.style.transform='scale(1)'">
              ${location.isDistrict ? '🚀 Enter District' : `✨ Visit ${location.name}`}
            </button>`
          }
        </div>
      </div>
    `;
  }

  // ===== DISTRICT SYSTEM =====

  renderDistrictHub(districtId) {
    const district = this.getDistrictById(districtId);
    
    if (!district) {
      this.showMessage(`District '${districtId}' not found!`);
      this.renderHome();
      return;
    }
    
    // Set current district for state tracking
    this.currentDistrict = districtId;
    this.currentSubLocation = null;
    
    // Add to district history for back navigation
    this.addToDistrictHistory(districtId);

    // Generate district image if not available
    if (!district.imageUrl && district.imagePrompt) {
      this.generateDistrictImage(district, districtId);
    }

    // Create breadcrumb navigation
    const breadcrumb = this.districtHistory.length > 1 ? 
      `<button onclick="locationSystem.goBackInHistory()" style="margin-bottom: 15px; padding: 8px 15px; background: #6c757d; color: white; border: none; border-radius: 5px; cursor: pointer;">← Back</button>` : 
      `<button onclick="locationSystem.renderHome()" style="margin-bottom: 15px; padding: 8px 15px; background: #6c757d; color: white; border: none; border-radius: 5px; cursor: pointer;">← Home</button>`;
    
    // Generate NPCs for this district
    const districtNPCs = this.generateDistrictNPCs(district);
    
    const districtHtml = `
      <div id="districtCtn">
        ${breadcrumb}
        
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px;">
          <h1>${district.icon} ${district.displayName}</h1>
          <button onclick="locationSystem.toggleCityMap()" style="padding: 10px 15px; background: #28a745; color: white; border: none; border-radius: 5px; cursor: pointer;">
            🗺️ City Map
          </button>
        </div>
        
        ${this.getDistrictImage(district)}
        
        <p style="font-size: 16px; margin-bottom: 25px; color: #555;">${district.description}</p>
        
        <div style="display: flex; gap: 20px; margin-bottom: 30px;">
          <div style="flex: 2;">
            <h2>🏢 Explore Locations</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
              ${this.renderSubLocationCards(district, districtId)}
            </div>
          </div>
          
          <div style="flex: 1;">
            <h2>👥 People Around</h2>
            <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
              ${districtNPCs}
            </div>
            
            <div style="margin-top: 20px; padding: 15px; background: #e8f4e8; border-radius: 8px; border-left: 4px solid #4CAF50;">
              <h3>🎯 District Activities</h3>
              <button onclick="generateRandomEvent()" style="padding: 8px 15px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer; margin-right: 10px;">🎲 Explore District</button>
              <button onclick="lookAround()" style="padding: 8px 15px; background: #17a2b8; color: white; border: none; border-radius: 5px; cursor: pointer;">👀 Look Around</button>
            </div>
          </div>
        </div>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = districtHtml;
    }
    
    // Update game state
    if (this.gameStateManager) {
      this.gameStateManager.setState({
        screen: 'district',
        location: district.displayName,
        district: districtId
      });
    }
  }

  renderSubLocation(districtId, subLocationName) {
    const district = this.getDistrictById(districtId);
    const subLocation = district?.subLocations?.[subLocationName];
    
    if (!district || !subLocation) {
      this.showMessage(`Sub-location '${subLocationName}' not found!`);
      return;
    }
    
    this.currentDistrict = districtId;
    this.currentSubLocation = subLocationName;
    this.addToDistrictHistory(districtId, subLocationName);
    
    // Generate sub-location image if needed
    if (!subLocation.imageUrl && subLocation.imagePrompt) {
      this.generateSubLocationImage(subLocation, districtId, subLocationName);
    }
    
    const subLocationHtml = `
      <div id="subLocationCtn">
        <button onclick="locationSystem.goBackInHistory()" style="margin-bottom: 15px; padding: 8px 15px; background: #6c757d; color: white; border: none; border-radius: 5px; cursor: pointer;">← Back to ${district.displayName}</button>
        
        <h1>${subLocationName}</h1>
        ${this.getSubLocationImage(subLocation)}
        <p style="font-size: 16px; margin-bottom: 20px;">${subLocation.description}</p>
        
        ${this.renderSubLocationRequirements(subLocation)}
        
        <div style="display: flex; gap: 20px;">
          <div style="flex: 1;">
            <h2>🎯 Available Activities</h2>
            <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
              ${this.renderSubLocationActivities(subLocation)}
            </div>
          </div>
          
          <div style="flex: 1;">
            <h2>👥 People Here</h2>
            <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
              ${this.generateSubLocationNPCs(subLocation, subLocationName)}
            </div>
          </div>
        </div>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = subLocationHtml;
    }
    
    // Update game state
    if (this.gameStateManager) {
      this.gameStateManager.setState({
        screen: 'sublocation',
        location: `${district.displayName} - ${subLocationName}`,
        district: districtId,
        sublocation: subLocationName
      });
    }
  }

  // ===== NAVIGATION FUNCTIONS =====

  visitLocationFromMap(locationName) {
    this.toggleCityMap(); // Close the map
    
    if (locationName === "Home") {
      this.renderHome();
    } else {
      this.visitLocation(locationName);
    }
  }

  async visitLocation(locationName) {
    // Energy cost for travel
    const energyCost = 5;
    if (player.energy < energyCost) {
      this.showMessage("You're too tired to travel. Rest first!");
      return;
    }
    
    // Show loading
    if (typeof showLoading === 'function') {
      showLoading(`Traveling to ${locationName}...`);
    }
    
    // Deduct energy
    player.energy = Math.max(0, player.energy - energyCost);
    
    // Check if it's a district
    const district = this.findDistrictByName(locationName);
    if (district) {
      setTimeout(() => {
        if (typeof hideLoading === 'function') hideLoading();
        this.renderDistrictHub(district.id);
      }, 1000);
    } else {
      // Regular location
      setTimeout(() => {
        if (typeof hideLoading === 'function') hideLoading();
        this.renderLocation(locationName);
      }, 1000);
    }
  }

  enterDistrict(districtId) {
    this.currentDistrict = districtId;
    this.currentSubLocation = null;
    this.renderDistrictHub(districtId);
  }

  enterSubLocation(districtId, subLocationName) {
    this.renderSubLocation(districtId, subLocationName);
  }

  goBackInHistory() {
    if (this.districtHistory.length > 1) {
      this.districtHistory.pop(); // Remove current
      const previous = this.districtHistory[this.districtHistory.length - 1];
      
      if (previous.type === 'district') {
        this.renderDistrictHub(previous.id);
      } else if (previous.type === 'sublocation') {
        this.renderSubLocation(previous.district, previous.sublocation);
      } else {
        this.renderHome();
      }
    } else {
      this.renderHome();
    }
  }

  returnHome() {
    this.clearDistrictHistory();
    this.renderHome();
  }

  // ===== UTILITY FUNCTIONS =====

  addToDistrictHistory(districtId, subLocationName = null) {
    const entry = {
      type: subLocationName ? 'sublocation' : 'district',
      id: districtId,
      district: districtId,
      sublocation: subLocationName
    };
    
    // Add to history if different from last entry
    const lastEntry = this.districtHistory[this.districtHistory.length - 1];
    if (!lastEntry || 
        lastEntry.id !== entry.id || 
        lastEntry.sublocation !== entry.sublocation) {
      this.districtHistory.push(entry);
    }
    
    // Cap history length
    if (this.districtHistory.length > 10) {
      this.districtHistory.shift();
    }
  }

  clearDistrictHistory() {
    this.districtHistory = [];
    this.currentDistrict = null;
    this.currentSubLocation = null;
  }

  // ===== DATA HELPERS =====

  getCurrentLocationDisplay() {
    if (this.currentLocation === "Home") return "Home";
    if (this.currentDistrict && this.currentSubLocation) {
      const district = this.getDistrictById(this.currentDistrict);
      return `${district?.displayName} - ${this.currentSubLocation}`;
    }
    if (this.currentDistrict) {
      const district = this.getDistrictById(this.currentDistrict);
      return district?.displayName || "Unknown District";
    }
    return this.currentLocation || "Unknown Location";
  }

  getMajorLocations() {
    return [
      {
        name: "Home",
        icon: "🏠",
        description: "Your cozy apartment - rest, recharge, and plan your next adventure",
        isDistrict: false
      },
      {
        name: "Career Center",
        icon: "💼",
        description: "Professional development hub with comprehensive job search and training",
        isDistrict: false
      },
      {
        name: "Downtown",
        icon: "🏙️",
        description: "The beating heart of the city: towering skyscrapers, neon-lit streets, bustling nightlife, and endless opportunities",
        isDistrict: true,
        district: "downtown"
      },
      {
        name: "Suburban Zone",
        icon: "🏘️", 
        description: "Peaceful residential neighborhoods with tree-lined streets, community spirit, and family-friendly atmosphere",
        isDistrict: true,
        district: "suburban"
      },
      {
        name: "Industrial District",
        icon: "🏭",
        description: "Gritty blue-collar hub with factories, warehouses, auto shops, and honest work opportunities",
        isDistrict: true,
        district: "industrial"
      },
      {
        name: "Cultural District",
        icon: "🎭",
        description: "Vibrant arts quarter with indie venues, street performers, galleries, and creative energy",
        isDistrict: true,
        district: "cultural"
      },
      {
        name: "Financial District",
        icon: "🏢",
        description: "Sleek corporate tower district with high-tech offices, luxury shopping, and upscale living",
        isDistrict: true,
        district: "financial"
      },
      {
        name: "Rural Outskirts",
        icon: "🌾",
        description: "Peaceful countryside escape with farms, nature trails, roadside diners, and small-town charm",
        isDistrict: true,
        district: "rural"
      }
    ];
  }

  isCurrentLocation(location) {
    if (location.name === "Home" && this.currentLocation === "Home") return true;
    if (location.isDistrict && this.currentDistrict === location.district) return true;
    if (location.name === this.currentLocation) return true;
    return false;
  }

  findLocationByName(name) {
    if (typeof locations !== 'undefined') {
      return locations.find(loc => loc.name === name);
    }
    
    // Fallback basic location data
    const basicLocations = [
      { name: "Home", description: "Your small apartment. It's not much, but it's home." },
      { name: "Career Center", description: "Professional development hub with job opportunities and training." }
    ];
    
    return basicLocations.find(loc => loc.name === name);
  }

  findDistrictByName(name) {
    if (typeof cityDistricts === 'undefined') return null;
    
    const districtMap = {
      "Downtown": { id: "downtown", ...cityDistricts.downtown },
      "Suburban Zone": { id: "suburban", ...cityDistricts.suburban },
      "Industrial District": { id: "industrial", ...cityDistricts.industrial },
      "Cultural District": { id: "cultural", ...cityDistricts.cultural },
      "Financial District": { id: "financial", ...cityDistricts.financial },
      "Rural Outskirts": { id: "rural", ...cityDistricts.rural }
    };
    
    return districtMap[name] || null;
  }

  getDistrictById(districtId) {
    if (typeof cityDistricts === 'undefined') return null;
    return cityDistricts[districtId] || null;
  }

  getDistrictSubLocationCount(districtId) {
    const district = this.getDistrictById(districtId);
    return district ? Object.keys(district.subLocations || {}).length : 0;
  }

  // ===== IMAGE GENERATION =====

  getHomeLocationImage() {
    const homeLocation = this.findLocationByName("Home");
    if (homeLocation?.imageUrl) {
      return `<div class="location-image" style="background-image:url('${homeLocation.imageUrl}')"></div>`;
    }
    return `<div class="location-image" style="background:#f0f0f0; display:flex; align-items:center; justify-content:center; color:#666; font-style:italic;">Home Image Loading...</div>`;
  }

  getHomeDescription() {
    const homeLocation = this.findLocationByName("Home");
    return homeLocation?.description || "Your small apartment. It's not much, but it's home.";
  }

  getLocationImage(location) {
    if (location?.imageUrl) {
      return `<div class="location-image" style="background-image:url('${location.imageUrl}')"></div>`;
    }
    return `<div class="location-image" style="background:#f0f0f0; display:flex; align-items:center; justify-content:center; color:#666; font-style:italic;">${location.name} Image Loading...</div>`;
  }

  getDistrictImage(district) {
    if (district?.imageUrl) {
      return `<div class="location-image" style="background-image:url('${district.imageUrl}'); margin-bottom: 20px;"></div>`;
    }
    return `<div class="location-image" style="background:#f0f0f0; display:flex; align-items:center; justify-content:center; color:#666; font-style:italic; margin-bottom: 20px;">${district.displayName} Image Loading...</div>`;
  }

  getSubLocationImage(subLocation) {
    if (subLocation?.imageUrl) {
      return `<div class="location-image" style="background-image:url('${subLocation.imageUrl}'); margin-bottom: 20px;"></div>`;
    }
    return `<div class="location-image" style="background:#f0f0f0; display:flex; align-items:center; justify-content:center; color:#666; font-style:italic; margin-bottom: 20px;">Location Image Loading...</div>`;
  }

  async generateDistrictImage(district, districtId) {
    if (typeof generateImage === 'function') {
      try {
        const imageUrl = await generateImage(district.imagePrompt);
        district.imageUrl = imageUrl;
        // Re-render if still on this district
        if (this.currentDistrict === districtId) {
          this.renderDistrictHub(districtId);
        }
      } catch (error) {
        console.error(`Failed to generate image for district ${districtId}:`, error);
      }
    }
  }

  async generateSubLocationImage(subLocation, districtId, subLocationName) {
    if (typeof generateImage === 'function') {
      try {
        const imageUrl = await generateImage(subLocation.imagePrompt);
        subLocation.imageUrl = imageUrl;
        // Re-render if still on this sub-location
        if (this.currentDistrict === districtId && this.currentSubLocation === subLocationName) {
          this.renderSubLocation(districtId, subLocationName);
        }
      } catch (error) {
        console.error(`Failed to generate image for sublocation ${subLocationName}:`, error);
      }
    }
  }

  // ===== NPC GENERATION =====

  generateLocationNPCs(locationName) {
    if (typeof generateLocationNPCs === 'function') {
      return generateLocationNPCs(locationName);
    }
    
    return `
      <div style="text-align: center; padding: 20px; color: #666;">
        <p>👥 Looking around for people...</p>
        <button onclick="generateRandomEvent()" style="padding: 10px 15px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Meet Someone New
        </button>
      </div>
    `;
  }

  generateDistrictNPCs(district) {
    // Generate 3-7 NPCs for the district based on density
    const npcCount = Math.floor(Math.random() * 5) + 3; // 3-7 NPCs
    
    return `
      <div style="text-align: center; padding: 15px;">
        <p>👥 ${npcCount} people are around this district</p>
        <button onclick="generateRandomEvent()" style="padding: 8px 15px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">
          Meet Someone
        </button>
        <button onclick="lookAround()" style="padding: 8px 15px; background: #17a2b8; color: white; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">
          Observe Area
        </button>
      </div>
    `;
  }

  generateSubLocationNPCs(subLocation, subLocationName) {
    const npcTypes = subLocation.npcs || ['locals'];
    
    return `
      <div style="text-align: center; padding: 15px;">
        <p>👥 You see ${npcTypes.join(', ')} here</p>
        <button onclick="generateRandomEvent()" style="padding: 8px 15px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">
          Interact
        </button>
        <button onclick="lookAround()" style="padding: 8px 15px; background: #17a2b8; color: white; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">
          Observe
        </button>
      </div>
    `;
  }

  // ===== SUB-LOCATION RENDERING =====

  renderSubLocationCards(district, districtId) {
    if (!district.subLocations) return '<p>No locations available in this district.</p>';
    
    return Object.entries(district.subLocations).map(([name, subLoc]) => {
      const meetsReqs = this.meetsRequirements(subLoc.unlockRequirement);
      
      return `
        <div class="sublocation-card" style="
          background: ${meetsReqs ? 'white' : '#f8f8f8'};
          border: 2px solid ${meetsReqs ? '#e9ecef' : '#dee2e6'};
          border-radius: 10px;
          padding: 20px;
          cursor: ${meetsReqs ? 'pointer' : 'not-allowed'};
          transition: all 0.3s ease;
          opacity: ${meetsReqs ? '1' : '0.7'};
        " ${meetsReqs ? `onclick="locationSystem.enterSubLocation('${districtId}', '${name}')"` : ''}>
          <h3 style="margin: 0 0 10px 0; color: ${meetsReqs ? '#333' : '#666'};">${name}</h3>
          <p style="margin: 0 0 15px 0; font-size: 14px; color: #666;">${subLoc.description}</p>
          
          ${subLoc.unlockRequirement ? `
            <div style="font-size: 12px; color: ${meetsReqs ? '#28a745' : '#dc3545'}; margin-bottom: 10px;">
              ${meetsReqs ? '✅ Requirements met' : '🔒 ' + this.formatRequirements(subLoc.unlockRequirement)}
            </div>
          ` : ''}
          
          <div style="font-size: 12px; color: #666;">
            Type: ${subLoc.type} • Activities: ${(subLoc.activities || []).length}
          </div>
        </div>
      `;
    }).join('');
  }

  renderSubLocationRequirements(subLocation) {
    if (!subLocation.unlockRequirement) return '';
    
    const meetsReqs = this.meetsRequirements(subLocation.unlockRequirement);
    
    if (meetsReqs) {
      return `<div style="padding: 10px; background: #d4edda; border: 1px solid #c3e6cb; border-radius: 5px; margin-bottom: 20px; color: #155724;">
        ✅ You meet all requirements to use this location
      </div>`;
    } else {
      return `<div style="padding: 10px; background: #f8d7da; border: 1px solid #f1aeb5; border-radius: 5px; margin-bottom: 20px; color: #721c24;">
        🔒 Requirements: ${this.formatRequirements(subLocation.unlockRequirement)}
      </div>`;
    }
  }

  renderSubLocationActivities(subLocation) {
    const activities = subLocation.activities || [];
    
    if (activities.length === 0) {
      return '<p>No specific activities available here.</p>';
    }
    
    return `
      <div>
        <p><strong>Available Activities:</strong></p>
        <ul style="margin: 10px 0; padding-left: 20px;">
          ${activities.map(activity => `<li>${activity.replace(/_/g, ' ')}</li>`).join('')}
        </ul>
        <button onclick="generateRandomEvent()" style="padding: 10px 15px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer; margin-top: 10px;">
          🎯 Do Activity
        </button>
      </div>
    `;
  }

  renderLocationShops(location) {
    if (typeof updateLocationWithShops === 'function') {
      return updateLocationWithShops(location) || '';
    }
    return '';
  }

  // ===== REQUIREMENTS SYSTEM =====

  meetsRequirements(requirements) {
    if (!requirements) return true;
    
    for (let req in requirements) {
      if (req === 'money' && player.money < requirements[req]) {
        return false;
      } else if (req in player.skills && player.skills[req] < requirements[req]) {
        return false;
      }
    }
    return true;
  }

  formatRequirements(requirements) {
    if (!requirements) return '';
    
    const reqStrings = [];
    for (let req in requirements) {
      if (req === 'money') {
        reqStrings.push(`$${requirements[req]}`);
      } else {
        reqStrings.push(`${req} ${requirements[req]}`);
      }
    }
    return reqStrings.join(', ');
  }

  // ===== TIME HELPERS =====

  getCurrentGameDate() {
    if (this.timeSystem && typeof this.timeSystem.getCurrentGameDate === 'function') {
      return this.timeSystem.getCurrentGameDate();
    }
    return player.day ? `Day ${Math.floor(player.day)}` : 'Day 1';
  }

  getCurrentGameTime() {
    if (this.timeSystem && typeof this.timeSystem.getCurrentGameTime === 'function') {
      return this.timeSystem.getCurrentGameTime();
    }
    return '12:00 PM';
  }

  getCurrentDayOfWeek() {
    if (this.timeSystem && typeof this.timeSystem.getCurrentDayOfWeek === 'function') {
      return this.timeSystem.getCurrentDayOfWeek();
    }
    return 'Monday';
  }

  // ===== MESSAGE SYSTEM =====

  showMessage(message) {
    if (typeof showMessage === 'function') {
      showMessage(message);
    } else {
      alert(message);
    }
  }

  // ===== SAVE/LOAD SUPPORT =====

  getSaveData() {
    return {
      currentLocation: this.currentLocation,
      currentDistrict: this.currentDistrict,
      currentSubLocation: this.currentSubLocation,
      districtHistory: [...this.districtHistory]
    };
  }

  loadSaveData(data) {
    if (data.currentLocation) this.currentLocation = data.currentLocation;
    if (data.currentDistrict) this.currentDistrict = data.currentDistrict;
    if (data.currentSubLocation) this.currentSubLocation = data.currentSubLocation;
    if (data.districtHistory) this.districtHistory = [...data.districtHistory];
  }

  // ===== DEBUG HELPERS =====

  getDebugInfo() {
    return {
      currentLocation: this.currentLocation,
      currentDistrict: this.currentDistrict,
      currentSubLocation: this.currentSubLocation,
      districtHistory: this.districtHistory,
      initialized: this.initialized
    };
  }
}

// ===== GLOBAL SCOPE INTEGRATION =====

// Export for ES6 modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LocationSystem;
}

// Global scope registration
if (typeof window !== 'undefined') {
  window.LocationSystem = LocationSystem;
  
  // Create global instance when dependencies are ready
  window.initLocationSystem = function(gameStateManager, modalManager, timeSystem) {
    window.locationSystem = new LocationSystem(gameStateManager, modalManager, timeSystem);
    window.locationSystem.init();
    
    // Register functions globally for backward compatibility
    window.renderHome = window.locationSystem.renderHome;
    window.renderLocation = window.locationSystem.renderLocation;
    window.renderDistrictHub = window.locationSystem.renderDistrictHub;
    window.renderSubLocation = window.locationSystem.renderSubLocation;
    window.toggleCityMap = window.locationSystem.toggleCityMap;
    window.visitLocationFromMap = window.locationSystem.visitLocationFromMap;
    window.visitLocation = window.locationSystem.visitLocation;
    window.enterDistrict = window.locationSystem.enterDistrict;
    window.enterSubLocation = window.locationSystem.enterSubLocation;
    window.goBackInHistory = window.locationSystem.goBackInHistory;
    window.returnHome = window.locationSystem.returnHome;
    window.returnToLocation = function() {
      if (window.locationSystem.currentLocation) {
        window.locationSystem.renderLocation(window.locationSystem.currentLocation);
      } else {
        window.locationSystem.renderHome();
      }
    };
    
    // Location utility functions
    window.getCurrentLocationName = function() {
      return window.locationSystem.currentLocation || 'Home';
    };
    
    window.addToDistrictHistory = window.locationSystem.addToDistrictHistory.bind(window.locationSystem);
    window.clearDistrictHistory = window.locationSystem.clearDistrictHistory.bind(window.locationSystem);
    
    console.log("LocationSystem functions registered globally");
    return window.locationSystem;
  };
  
  console.log("LocationSystem ready for initialization");
}
