/**
 * UIRenderer.js - Comprehensive User Interface Rendering System
 * 
 * Handles all UI rendering and display functionality including:
 * - Core game interface rendering (inventory, skills, settings, character profile)
 * - PC interface and learning systems
 * - Sleep and activity selection interfaces
 * - Message and notification systems
 * - Loading screens and overlays
 * - Character creation interfaces
 * - Stats and progress displays
 * - Modal and popup management
 * - Interface state coordination
 */

class UIRenderer {
  constructor(gameStateManager, modalManager, timeSystem, locationSystem) {
    this.gameStateManager = gameStateManager;
    this.modalManager = modalManager;
    this.timeSystem = timeSystem;
    this.locationSystem = locationSystem;
    this.initialized = false;
    
    // UI state
    this.mainContainer = null;
    this.currentInterface = null;
    
    // Loading state
    this.loadingVisible = false;
    this.loadingCycleInterval = null;
    
    // Bind methods to preserve context
    this.renderInventory = this.renderInventory.bind(this);
    this.renderSettings = this.renderSettings.bind(this);
    this.renderSkills = this.renderSkills.bind(this);
    this.renderCharacterProfile = this.renderCharacterProfile.bind(this);
    this.renderPC = this.renderPC.bind(this);
    this.showLoading = this.showLoading.bind(this);
    this.hideLoading = this.hideLoading.bind(this);
    this.showMessage = this.showMessage.bind(this);
    this.showNotification = this.showNotification.bind(this);
    this.checkInventory = this.checkInventory.bind(this);
    this.viewCharacterProfile = this.viewCharacterProfile.bind(this);
    this.showSkills = this.showSkills.bind(this);
    this.showSettings = this.showSettings.bind(this);
    this.updateInterfaceStats = this.updateInterfaceStats.bind(this);
    
    console.log("UIRenderer initialized");
  }

  init() {
    this.initDOMElements();
    this.setupEventListeners();
    this.initialized = true;
    console.log("UIRenderer ready");
  }

  initDOMElements() {
    this.mainContainer = document.getElementById('gameContainer') || 
                        document.getElementById('mainContainer') || 
                        document.body;
  }

  setupEventListeners() {
    // Listen for game state changes to update interface
    if (this.gameStateManager) {
      this.gameStateManager.on('stateChange', (data) => {
        this.updateInterfaceStats();
      });
      
      this.gameStateManager.on('playerStatsChanged', (data) => {
        this.updateInterfaceStats();
      });
    }
  }

  // ===== CORE INTERFACE RENDERING =====

  /**
   * Render inventory interface
   */
  renderInventory() {
    if (!this.mainContainer) this.initDOMElements();
    
    let inventoryHtml = `
      <div id="inventoryCtn">
        <h1>Inventory</h1>
        
        ${this.renderStatsBar()}
        
        <div id="inventoryItemsCtn" style="background:#f8f8f8; padding:15px; border-radius:5px;">
          <h2>Your Items</h2>
          
          ${player.inventory.length > 0 ? 
            player.inventory.map(item => 
              `<div style="padding:10px; margin:5px 0; background:white; border-radius:5px;">
                <h3>${item.name} ${item.quantity > 1 ? `(${item.quantity})` : ''}</h3>
                <p>${item.description}</p>
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                  ${item.usable ? `<button onclick="useItem('${item.id}')">Use</button>` : ''}
                  ${item.giftable ? `<button onclick="showGiftOptions('${item.id}')">Give as Gift</button>` : ''}
                  <button onclick="viewItemDetails('${item.id}', 0)">Details</button>
                </div>
              </div>`
            ).join('') 
            : '<p>Your inventory is empty.</p>'
          }
        </div>
        
        <div id="toolsCtn" style="background:#f8f8f8; padding:15px; border-radius:5px; margin-top:20px;">
          <h2>Your Tools</h2>
          
          <div style="padding:10px; margin:5px 0; background:white; border-radius:5px;">
            <h3>PC: ${player.tools.pc.type || player.tools.pc}</h3>
            ${this.renderToolUpgradeButton('pc')}
          </div>
          
          <div style="padding:10px; margin:5px 0; background:white; border-radius:5px;">
            <h3>Mechanic Tools: ${player.tools.mechanic}</h3>
            ${this.renderToolUpgradeButton('mechanic')}
          </div>
          
          <div style="padding:10px; margin:5px 0; background:white; border-radius:5px;">
            <h3>Carpenter Tools: ${player.tools.carpenter}</h3>
            ${this.renderToolUpgradeButton('carpenter')}
          </div>
          
          <div style="padding:10px; margin:5px 0; background:white; border-radius:5px;">
            <h3>Cooking Tools: ${player.tools.cooking}</h3>
            ${this.renderToolUpgradeButton('cooking')}
          </div>
        </div>
        
        <button onclick="uiRenderer.returnToPrevious()" style="margin-top:20px; padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer;">🏠 Back</button>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = inventoryHtml;
    }
    
    this.currentInterface = 'inventory';
  }

  /**
   * Render settings interface
   */
  renderSettings() {
    if (!this.mainContainer) this.initDOMElements();
    
    const settingsHtml = `
      <div id="settingsCtn">
        <h1>⚙️ Settings</h1>
        
        ${this.renderStatsBar()}
        
        <div style="background:#f8f8f8; padding:20px; border-radius:10px; margin-bottom:20px;">
          <h2>Game Settings</h2>
          
          <div style="margin-bottom:20px;">
            <label style="display:block; margin-bottom:10px;">
              <input type="checkbox" ${player.nsfwEnabled ? 'checked' : ''} onchange="toggleNSFWContent(this.checked)"> 
              Enable adult content (18+)
            </label>
            <p style="font-size:12px; color:#666; margin:5px 0;">Warning: This enables mature themes and interactions</p>
          </div>
          
          <div style="margin-bottom:20px;">
            <h3>Speech Settings</h3>
            <label style="display:block; margin-bottom:10px;">
              <input type="checkbox" ${player.settings.speechEnabled ? 'checked' : ''} onchange="toggleSpeech(this.checked)"> 
              Enable text-to-speech
            </label>
            
            <div style="margin-top:10px;">
              <label style="display:block; margin-bottom:5px;">Voice:</label>
              <select onchange="setSpeechVoice(this.value)" style="padding:5px; border-radius:3px; border:1px solid #ccc;">
                <option value="UK English Female" ${player.settings.speechVoice === 'UK English Female' ? 'selected' : ''}>UK English Female</option>
                <option value="US English Male" ${player.settings.speechVoice === 'US English Male' ? 'selected' : ''}>US English Male</option>
                <option value="US English Female" ${player.settings.speechVoice === 'US English Female' ? 'selected' : ''}>US English Female</option>
              </select>
            </div>
            
            <div style="margin-top:10px;">
              <label style="display:block; margin-bottom:5px;">Speech Rate: ${player.settings.speechRate}</label>
              <input type="range" min="0.5" max="2" step="0.1" value="${player.settings.speechRate}" 
                     onchange="setSpeechRate(this.value)" style="width:100%;">
            </div>
            
            <div style="margin-top:10px;">
              <label style="display:block; margin-bottom:5px;">Speech Pitch: ${player.settings.speechPitch}</label>
              <input type="range" min="0.5" max="2" step="0.1" value="${player.settings.speechPitch}" 
                     onchange="setSpeechPitch(this.value)" style="width:100%;">
            </div>
          </div>
          
          <div style="margin-bottom:20px;">
            <h3>Time Settings</h3>
            <div style="margin-top:10px;">
              <label style="display:block; margin-bottom:5px;">Time Speed: ${this.getTimeMultiplier()}x</label>
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <button onclick="uiRenderer.setTimeSpeed(1)" style="padding:5px 10px; background:${this.getTimeMultiplier() === 1 ? '#28a745' : '#6c757d'}; color:white; border:none; border-radius:3px;">Real Time</button>
                <button onclick="uiRenderer.setTimeSpeed(5)" style="padding:5px 10px; background:${this.getTimeMultiplier() === 5 ? '#28a745' : '#6c757d'}; color:white; border:none; border-radius:3px;">5x Fast</button>
                <button onclick="uiRenderer.setTimeSpeed(10)" style="padding:5px 10px; background:${this.getTimeMultiplier() === 10 ? '#28a745' : '#6c757d'}; color:white; border:none; border-radius:3px;">10x Fast</button>
                <button onclick="uiRenderer.setTimeSpeed(30)" style="padding:5px 10px; background:${this.getTimeMultiplier() === 30 ? '#28a745' : '#6c757d'}; color:white; border:none; border-radius:3px;">30x Fast</button>
              </div>
            </div>
          </div>
        </div>
        
        <div style="background:#f8f8f8; padding:20px; border-radius:10px; margin-bottom:20px;">
          <h2>Save & Load</h2>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button onclick="saveGame()" style="padding:10px 20px; background:#28a745; color:white; border:none; border-radius:5px; cursor:pointer;">💾 Save Game</button>
            <button onclick="loadGame()" style="padding:10px 20px; background:#17a2b8; color:white; border:none; border-radius:5px; cursor:pointer;">📁 Load Game</button>
            <button onclick="uiRenderer.confirmResetGame()" style="padding:10px 20px; background:#dc3545; color:white; border:none; border-radius:5px; cursor:pointer;">🔄 Reset Game</button>
          </div>
        </div>
        
        <button onclick="uiRenderer.returnToPrevious()" style="margin-top:20px; padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer;">🏠 Back</button>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = settingsHtml;
    }
    
    this.currentInterface = 'settings';
  }

  /**
   * Render skills interface
   */
  renderSkills() {
    if (!this.mainContainer) this.initDOMElements();
    
    const skillCategories = {
      technical: ['programming', 'cybersecurity', 'electronics', 'mechanics', 'tech'],
      business: ['business', 'leadership', 'negotiation', 'entrepreneurship'],
      creative: ['art', 'creativity', 'music', 'writing', 'photography'],
      physical: ['fitness', 'athletics', 'health'],
      social: ['social', 'charisma', 'cooking']
    };
    
    const skillsHtml = `
      <div id="skillsCtn">
        <h1>⭐ Skills</h1>
        
        ${this.renderStatsBar()}
        
        <div style="background:#f8f8f8; padding:20px; border-radius:10px; margin-bottom:20px;">
          <h2>Your Skills</h2>
          
          ${Object.entries(skillCategories).map(([category, skills]) => `
            <div style="margin-bottom:30px;">
              <h3 style="text-transform:capitalize; color:#495057; border-bottom:2px solid #e9ecef; padding-bottom:10px;">${category} Skills</h3>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:15px; margin-top:15px;">
                ${skills.filter(skill => player.skills[skill] !== undefined).map(skill => `
                  <div style="background:white; padding:15px; border-radius:8px; border-left:4px solid ${this.getSkillColor(player.skills[skill])};">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                      <h4 style="margin:0; text-transform:capitalize;">${skill}</h4>
                      <span style="font-weight:bold; color:${this.getSkillColor(player.skills[skill])};">Level ${player.skills[skill]}</span>
                    </div>
                    <div style="background:#e9ecef; border-radius:10px; height:8px; overflow:hidden;">
                      <div style="background:${this.getSkillColor(player.skills[skill])}; height:100%; width:${(player.skills[skill] / 10) * 100}%; transition:width 0.3s ease;"></div>
                    </div>
                    <div style="margin-top:5px; font-size:12px; color:#666;">
                      ${this.getSkillRank(player.skills[skill])}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        
        <button onclick="uiRenderer.returnToPrevious()" style="margin-top:20px; padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer;">🏠 Back</button>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = skillsHtml;
    }
    
    this.currentInterface = 'skills';
  }

  /**
   * Render character profile interface
   */
  renderCharacterProfile() {
    if (!this.mainContainer) this.initDOMElements();
    
    // Ensure player has necessary properties
    if (!player.traits) player.traits = [];
    if (!player.interests) player.interests = [];
    if (!player.appearance) {
      player.appearance = {
        height: "Average",
        build: "Average", 
        hairColor: "Brown",
        eyeColor: "Brown",
        skinTone: "Medium",
        style: "Casual"
      };
    }
    
    const profileHtml = `
      <div class="character-profile-container" style="max-width: 800px; margin: 0 auto; padding: 20px;">
        <h1 style="text-align: center; margin-bottom: 30px;">Character Profile</h1>
        
        <div style="display: flex; margin-bottom: 30px; background: #fff; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); overflow: hidden;">
          <div style="width: 200px; height: 200px; overflow: hidden; flex-shrink: 0;">
            ${player.profilePicture ? 
              `<img src="${player.profilePicture}" style="width: 100%; height: 100%; object-fit: cover;">` : 
              `<div style="width: 100%; height: 100%; background: #f0f0f0; display: flex; align-items: center; justify-content: center; color: #999;">No Image</div>`
            }
          </div>
          
          <div style="padding: 20px; flex-grow: 1;">
            <h2 style="margin: 0 0 10px 0; font-size: 24px;">${player.name}</h2>
            <div style="margin-bottom: 15px;">
              <p style="margin: 0 0 5px 0;"><strong>Age:</strong> ${player.age || 22}</p>
              <p style="margin: 0 0 5px 0;"><strong>Gender:</strong> ${player.gender || "Not specified"}</p>
              <p style="margin: 0 0 5px 0;"><strong>Background:</strong> ${player.background || "Not specified"}</p>
            </div>
            
            <div style="margin-top: 15px;">
              <strong>Traits:</strong>
              <div style="display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px;">
                ${player.traits && player.traits.length > 0 
                  ? player.traits.map(trait => 
                      `<span style="background: #e9ecef; padding: 3px 8px; border-radius: 15px; font-size: 12px; color: #495057;">${trait}</span>`
                    ).join('') 
                  : '<span style="color: #999;">No traits selected</span>'}
              </div>
            </div>
          </div>
        </div>
        
        <div style="background: #fff; padding: 25px; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); margin-bottom: 30px;">
          <h3 style="margin-top: 0;">Appearance</h3>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
            <p><strong>Height:</strong> ${player.appearance.height}</p>
            <p><strong>Build:</strong> ${player.appearance.build}</p>
            <p><strong>Hair Color:</strong> ${player.appearance.hairColor}</p>
            <p><strong>Eye Color:</strong> ${player.appearance.eyeColor}</p>
            <p><strong>Skin Tone:</strong> ${player.appearance.skinTone}</p>
            <p><strong>Style:</strong> ${player.appearance.style}</p>
          </div>
        </div>
        
        <div style="background: #fff; padding: 25px; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); margin-bottom: 30px;">
          <h3 style="margin-top: 0;">Interests</h3>
          <div style="display: flex; flex-wrap: wrap; gap: 10px;">
            ${player.interests && player.interests.length > 0
              ? player.interests.map(interest => 
                  `<span style="background: #f8f9fa; padding: 8px 15px; border-radius: 20px; font-size: 14px; color: #495057; border: 1px solid #e9ecef;">${interest}</span>`
                ).join('') 
              : '<span style="color: #999;">No interests selected</span>'}
          </div>
        </div>
        
        <div style="background: #fff; padding: 25px; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); margin-bottom: 30px;">
          <h3 style="margin-top: 0;">Top Skills</h3>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 15px;">
            ${Object.entries(player.skills)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 6)
              .map(([skill, level]) => `
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <strong>${skill.charAt(0).toUpperCase() + skill.slice(1)}</strong>
                    <span style="color: ${this.getSkillColor(level)}; font-weight: bold;">Lvl ${level}</span>
                  </div>
                  <div style="background: #e9ecef; border-radius: 10px; height: 6px; overflow: hidden;">
                    <div style="background: ${this.getSkillColor(level)}; height: 100%; width: ${(level / 10) * 100}%;"></div>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
        
        <div style="text-align: center;">
          <button onclick="uiRenderer.showEditProfile()" style="padding: 12px 25px; background: #007bff; color: white; border: none; border-radius: 8px; cursor: pointer; margin-right: 15px;">✏️ Edit Profile</button>
          <button onclick="uiRenderer.returnToPrevious()" style="padding: 12px 25px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer;">🏠 Back</button>
        </div>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = profileHtml;
    }
    
    this.currentInterface = 'character-profile';
  }

  /**
   * Render PC interface
   */
  renderPC() {
    if (!this.mainContainer) this.initDOMElements();
    
    let pcHtml = `
      <div id="pcInterfaceCtn">
        <h1>💻 Your PC</h1>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:15px; background:#f0f0f0; border-radius:10px;">
          <div><strong>Money:</strong> $${player.money}</div>
          <div><strong>Energy:</strong> ${player.energy}/100</div>
          <div><strong>PC Quality:</strong> ${player.tools.pc.type || player.tools.pc}</div>
        </div>
        
        <div style="display:flex; gap:20px; margin-bottom:20px;">
          <button onclick="uiRenderer.showPCSection('learning')" class="pc-tab-btn active" id="learningTab">📚 Online Learning</button>
          <button onclick="uiRenderer.showPCSection('jobs')" class="pc-tab-btn" id="jobsTab">💼 Remote Work</button>
          <button onclick="uiRenderer.showPCSection('messages')" class="pc-tab-btn" id="messagesTab">💬 Messages</button>
          <button onclick="uiRenderer.showPCSection('settings')" class="pc-tab-btn" id="settingsTab">⚙️ Settings</button>
        </div>
        
        <div id="pcContent">
          ${this.renderPCLearningSection()}
        </div>
        
        <button onclick="uiRenderer.returnToPrevious()" class="btn-secondary" style="margin-top:20px; padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer;">🏠 Back to Home</button>
      </div>
    `;
    
    if (this.mainContainer) {
      this.mainContainer.innerHTML = pcHtml;
    }
    
    this.currentInterface = 'pc';
  }

  // ===== PC SECTION RENDERING =====

  showPCSection(section) {
    const content = document.getElementById('pcContent');
    const tabs = document.querySelectorAll('.pc-tab-btn');
    
    // Update active tab
    tabs.forEach(tab => tab.classList.remove('active'));
    const targetTab = document.getElementById(section + 'Tab');
    if (targetTab) targetTab.classList.add('active');
    
    // Show content based on section
    switch(section) {
      case 'learning':
        content.innerHTML = this.renderPCLearningSection();
        break;
      case 'jobs':
        content.innerHTML = this.renderPCJobsSection();
        break;
      case 'messages':
        content.innerHTML = this.renderPCMessagesSection();
        break;
      case 'settings':
        content.innerHTML = this.renderPCSettingsSection();
        break;
    }
  }

  renderPCLearningSection() {
    const pcActivities = this.getPCLearningActivities();
    
    return `
      <div id="pcLearningCtn" style="background:#f8f8f8; padding:20px; border-radius:10px;">
        <h2>📚 Online Learning</h2>
        <p>Improve your skills using your computer. Higher quality PC = faster learning!</p>
        
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:15px; margin-top:20px;">
          ${pcActivities.map(activity => `
            <div style="background:white; padding:15px; border-radius:8px; border-left:4px solid #007bff;">
              <h3>${activity.name}</h3>
              <p style="color:#666; font-size:14px;">${activity.description}</p>
              <div style="margin:10px 0;">
                <strong>Skills:</strong> ${activity.skills.join(', ')}
              </div>
              <div style="margin:10px 0;">
                <strong>Duration:</strong> ${activity.duration} hours
              </div>
              <button onclick="startLearningActivity('${activity.id}')" 
                      style="padding:8px 15px; background:#007bff; color:white; border:none; border-radius:5px; cursor:pointer;">
                Start Learning
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  renderPCJobsSection() {
    return `
      <div id="pcJobsCtn" style="background:#f8f8f8; padding:20px; border-radius:10px;">
        <h2>💼 Remote Work Opportunities</h2>
        <p>Find remote work that you can do from your computer.</p>
        
        <div style="text-align:center; padding:40px; color:#666;">
          <p>🚧 Remote job system coming soon!</p>
          <p>Check back later for freelance and remote work opportunities.</p>
        </div>
      </div>
    `;
  }

  renderPCMessagesSection() {
    const contacts = npcs?.filter(npc => npc.hasPhoneNumber) || [];
    
    return `
      <div id="pcMessagesCtn" style="background:#f8f8f8; padding:20px; border-radius:10px;">
        <h2>💬 Messages</h2>
        <p>Access your messages and contacts from your PC.</p>
        
        ${contacts.length > 0 ? `
          <div style="margin-top:20px;">
            <h3>Recent Conversations</h3>
            ${contacts.slice(0, 5).map(contact => `
              <div style="background:white; padding:15px; border-radius:8px; margin:10px 0; display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <h4 style="margin:0;">${contact.name}</h4>
                  <p style="margin:0; color:#666; font-size:14px;">Last active: recently</p>
                </div>
                <button onclick="openConversation(${contact.id})" style="padding:8px 15px; background:#28a745; color:white; border:none; border-radius:5px; cursor:pointer;">
                  Open Chat
                </button>
              </div>
            `).join('')}
          </div>
        ` : `
          <div style="text-align:center; padding:40px; color:#666;">
            <p>📱 No contacts yet!</p>
            <p>Meet people around the city to start conversations.</p>
          </div>
        `}
      </div>
    `;
  }

  renderPCSettingsSection() {
    return `
      <div id="pcSettingsCtn" style="background:#f8f8f8; padding:20px; border-radius:10px;">
        <h2>⚙️ PC Settings</h2>
        
        <div style="background:white; padding:20px; border-radius:8px; margin-bottom:20px;">
          <h3>PC Specifications</h3>
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:15px;">
            <p><strong>Model:</strong> ${player.tools.pc.type || 'Basic PC'}</p>
            <p><strong>Quality:</strong> ${player.tools.pc.quality || 1}/10</p>
            <p><strong>Performance:</strong> ${this.getPCPerformance()}%</p>
            <p><strong>Learning Bonus:</strong> +${this.getPCLearningBonus()}%</p>
          </div>
        </div>
        
        <div style="background:white; padding:20px; border-radius:8px;">
          <h3>Upgrades Available</h3>
          ${this.renderPCUpgrades()}
        </div>
      </div>
    `;
  }

  // ===== SLEEP INTERFACE =====

  showSleepOptions(recommendedHours = 8) {
    const fatigueLevel = this.timeSystem ? this.timeSystem.getFatigueLevel() : 0;
    
    const sleepHtml = `
      <div id="sleepOptionsCtn" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); display:flex; justify-content:center; align-items:center; z-index:1000;">
        <div style="background:white; padding:30px; border-radius:15px; max-width:500px; width:90%;">
          <h2 style="text-align:center; margin-bottom:20px;">💤 Sleep Options</h2>
          
          <div style="text-align:center; margin-bottom:20px;">
            <p>Current time: ${this.getCurrentGameTime()}</p>
            <p>Fatigue level: ${Math.round(fatigueLevel)}%</p>
            <p style="color:#666; font-size:14px;">Recommended: ${recommendedHours} hours</p>
          </div>
          
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:15px; margin-bottom:20px;">
            <button onclick="uiRenderer.sleepForHours(4)" style="padding:15px; background:#ffc107; color:black; border:none; border-radius:8px; cursor:pointer;">
              <strong>4 Hours</strong><br>
              <small>Quick Nap</small>
            </button>
            <button onclick="uiRenderer.sleepForHours(6)" style="padding:15px; background:#17a2b8; color:white; border:none; border-radius:8px; cursor:pointer;">
              <strong>6 Hours</strong><br>
              <small>Short Sleep</small>
            </button>
            <button onclick="uiRenderer.sleepForHours(8)" style="padding:15px; background:#28a745; color:white; border:none; border-radius:8px; cursor:pointer;">
              <strong>8 Hours</strong><br>
              <small>Recommended</small>
            </button>
            <button onclick="uiRenderer.sleepForHours(10)" style="padding:15px; background:#6f42c1; color:white; border:none; border-radius:8px; cursor:pointer;">
              <strong>10 Hours</strong><br>
              <small>Long Sleep</small>
            </button>
          </div>
          
          <div style="text-align:center;">
            <button onclick="uiRenderer.closeSleepOptions()" style="padding:10px 20px; background:#6c757d; color:white; border:none; border-radius:8px; cursor:pointer;">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', sleepHtml);
  }

  sleepForHours(hours) {
    this.closeSleepOptions();
    
    // Use time system if available
    if (this.timeSystem && typeof this.timeSystem.sleep === 'function') {
      this.timeSystem.sleep(hours);
    } else if (typeof sleep === 'function') {
      sleep(hours);
    }
    
    // Show results
    setTimeout(() => {
      this.showSleepResults(hours);
    }, 1000);
  }

  showSleepResults(hours) {
    const energyGained = Math.min(100, hours * 12);
    
    this.showNotification('Sleep Complete', 
      `You slept for ${hours} hours and gained ${energyGained} energy.`,
      'success'
    );
    
    // Return to home if in sleep interface
    if (this.locationSystem && typeof this.locationSystem.renderHome === 'function') {
      this.locationSystem.renderHome();
    }
  }

  closeSleepOptions() {
    const sleepOptions = document.getElementById('sleepOptionsCtn');
    if (sleepOptions) {
      sleepOptions.remove();
    }
  }

  // ===== LOADING AND NOTIFICATIONS =====

  /**
   * Show loading overlay
   */
  showLoading(message = "Loading...") {
    this.hideLoading(); // Remove any existing loading
    
    const loadingHtml = `
      <div id="loadingOverlayCtn" class="loading-overlay" style="
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0, 0, 0, 0.8); display: flex; justify-content: center; 
        align-items: center; z-index: 9999;
      ">
        <div class="loading-content" style="
          background: white; padding: 40px; border-radius: 15px; 
          text-align: center; max-width: 400px; box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        ">
          <div class="loading-spinner" style="
            width: 50px; height: 50px; border: 5px solid #f3f3f3; 
            border-top: 5px solid #007bff; border-radius: 50%; 
            animation: spin 1s linear infinite; margin: 0 auto 20px;
          "></div>
          <div id="loadingMessageEl" class="loading-text" style="
            font-size: 18px; color: #333; font-weight: 500;
          ">${message}</div>
        </div>
      </div>
      
      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    `;
    
    document.body.insertAdjacentHTML('beforeend', loadingHtml);
    this.loadingVisible = true;
  }

  /**
   * Show cycling loading messages
   */
  showLoadingCycling(messageArray, duration = 2000) {
    this.showLoading(messageArray[0]);
    
    let currentIndex = 0;
    this.loadingCycleInterval = setInterval(() => {
      currentIndex = (currentIndex + 1) % messageArray.length;
      const loadingMessage = document.getElementById('loadingMessageEl');
      if (loadingMessage) {
        loadingMessage.textContent = messageArray[currentIndex];
      }
    }, duration);
  }

  /**
   * Hide loading overlay
   */
  hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlayCtn');
    if (loadingOverlay) {
      loadingOverlay.remove();
    }
    
    if (this.loadingCycleInterval) {
      clearInterval(this.loadingCycleInterval);
      this.loadingCycleInterval = null;
    }
    
    this.loadingVisible = false;
  }

  /**
   * Show simple message notification
   */
  showMessage(message) {
    this.showNotification("Notice", message, "info");
  }

  /**
   * Show notification with type and styling
   */
  showNotification(title, message, type = 'success') {
    const notification = document.createElement('div');
    const colors = {
      success: '#28a745',
      warning: '#ffc107',
      error: '#dc3545',
      info: '#17a2b8'
    };
    
    // Use inline styles for maximum compatibility
    notification.style.position = 'fixed';
    notification.style.top = '50px';
    notification.style.left = '50%';
    notification.style.transform = 'translateX(-50%)';
    notification.style.zIndex = '99999';
    notification.style.background = colors[type] || colors.success;
    notification.style.color = 'white';
    notification.style.padding = '20px 30px';
    notification.style.borderRadius = '10px';
    notification.style.boxShadow = '0 8px 20px rgba(0,0,0,0.5)';
    notification.style.maxWidth = '400px';
    notification.style.wordWrap = 'break-word';
    notification.style.fontSize = '16px';
    notification.style.fontFamily = 'Arial, sans-serif';
    notification.style.border = '3px solid white';
    notification.style.textAlign = 'center';
    notification.style.animation = 'slideInDown 0.3s ease-out';
    
    notification.innerHTML = `
      <div style="font-weight: bold; margin-bottom: 10px; font-size: 18px;">${title}</div>
      <div style="font-size: 14px; opacity: 0.9;">${message}</div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.animation = 'slideOutUp 0.3s ease-in';
        setTimeout(() => {
          if (notification.parentNode) {
            document.body.removeChild(notification);
          }
        }, 300);
      }
    }, 4000);
    
    // Allow click to dismiss
    notification.onclick = () => {
      if (notification.parentNode) {
        notification.style.animation = 'slideOutUp 0.3s ease-in';
        setTimeout(() => {
          if (notification.parentNode) {
            document.body.removeChild(notification);
          }
        }, 300);
      }
    };
  }

  // ===== INTERFACE HELPERS =====

  /**
   * Render stats bar used across interfaces
   */
  renderStatsBar() {
    return `
      <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:10px; background:#f0f0f0; border-radius:5px;">
        <div>Money: $${player.money}</div>
        <div>Energy: ${Math.round(player.energy)}/100</div>
        <div>Health: ${Math.round(player.health)}/100</div>
        <div>Happiness: ${Math.round(player.happiness)}/100</div>
      </div>
    `;
  }

  /**
   * Update interface stats displays
   */
  updateInterfaceStats() {
    // Update stats bar if it exists
    const statsBar = document.getElementById('statsBarCtn');
    if (statsBar) {
      statsBar.innerHTML = `
        <div>Money: $${player.money}</div>
        <div>Energy: ${Math.round(player.energy)}/100</div>
        <div>Health: ${Math.round(player.health)}/100</div>
        <div>Happiness: ${Math.round(player.happiness)}/100</div>
      `;
    }
    
    // Update any other stat displays
    const statDisplays = document.querySelectorAll('.stat-display');
    statDisplays.forEach(display => {
      const statType = display.dataset.stat;
      if (statType && player[statType] !== undefined) {
        display.textContent = Math.round(player[statType]);
      }
    });
  }

  /**
   * Get skill color based on level
   */
  getSkillColor(level) {
    if (level >= 9) return '#28a745'; // Green
    if (level >= 7) return '#007bff'; // Blue
    if (level >= 5) return '#ffc107'; // Yellow
    if (level >= 3) return '#fd7e14'; // Orange
    return '#6c757d'; // Gray
  }

  /**
   * Get skill rank description
   */
  getSkillRank(level) {
    if (level >= 9) return "Expert";
    if (level >= 7) return "Advanced";
    if (level >= 5) return "Intermediate";
    if (level >= 3) return "Novice";
    if (level >= 1) return "Beginner";
    return "Untrained";
  }

  /**
   * Render tool upgrade button
   */
  renderToolUpgradeButton(toolType) {
    const tool = player.tools[toolType];
    const isAdvanced = tool === "advanced" || (typeof tool === 'object' && tool.quality >= 10);
    
    if (isAdvanced) {
      return '<p>Fully upgraded</p>';
    }
    
    const cost = this.getToolUpgradeCost(toolType);
    return `<button onclick="upgradeTools('${toolType}')">Upgrade ($${cost})</button>`;
  }

  /**
   * Get tool upgrade cost
   */
  getToolUpgradeCost(toolType) {
    const baseCosts = {
      pc: 500,
      mechanic: 200,
      carpenter: 150,
      cooking: 100,
      art: 75,
      music: 150,
      fitness: 100
    };
    
    return baseCosts[toolType] || 100;
  }

  /**
   * Get current time multiplier
   */
  getTimeMultiplier() {
    if (this.timeSystem && this.timeSystem.timeMultiplier) {
      return this.timeSystem.timeMultiplier;
    }
    return window.timeMultiplier || 1;
  }

  /**
   * Set time speed
   */
  setTimeSpeed(multiplier) {
    if (this.timeSystem && typeof this.timeSystem.setTimeMultiplier === 'function') {
      this.timeSystem.setTimeMultiplier(multiplier);
    } else if (typeof setTimeMultiplier === 'function') {
      setTimeMultiplier(multiplier);
    }
    
    // Re-render settings to update button states
    if (this.currentInterface === 'settings') {
      this.renderSettings();
    }
  }

  /**
   * Get current game time
   */
  getCurrentGameTime() {
    if (this.timeSystem && typeof this.timeSystem.getCurrentGameTime === 'function') {
      return this.timeSystem.getCurrentGameTime();
    }
    return '12:00 PM';
  }

  /**
   * Get PC learning activities
   */
  getPCLearningActivities() {
    return [
      {
        id: 'programming_basics',
        name: 'Programming Fundamentals',
        description: 'Learn basic programming concepts and syntax',
        skills: ['programming', 'tech'],
        duration: 2
      },
      {
        id: 'web_development',
        name: 'Web Development',
        description: 'Build websites and web applications',
        skills: ['programming', 'creativity'],
        duration: 3
      },
      {
        id: 'cybersecurity',
        name: 'Cybersecurity Basics',
        description: 'Learn about digital security and protection',
        skills: ['cybersecurity', 'tech'],
        duration: 2
      },
      {
        id: 'digital_art',
        name: 'Digital Art & Design',
        description: 'Create art using digital tools',
        skills: ['art', 'creativity'],
        duration: 2
      },
      {
        id: 'business_online',
        name: 'Online Business',
        description: 'Learn about e-commerce and digital marketing',
        skills: ['business', 'entrepreneurship'],
        duration: 3
      }
    ];
  }

  /**
   * Get PC performance percentage
   */
  getPCPerformance() {
    const pc = player.tools.pc;
    if (typeof pc === 'object') {
      return Math.min(100, pc.quality * 10);
    }
    
    const performanceMap = {
      'basic': 30,
      'intermediate': 60,
      'advanced': 100
    };
    
    return performanceMap[pc] || 30;
  }

  /**
   * Get PC learning bonus
   */
  getPCLearningBonus() {
    const performance = this.getPCPerformance();
    return Math.floor(performance / 10);
  }

  /**
   * Render PC upgrades
   */
  renderPCUpgrades() {
    const pc = player.tools.pc;
    const upgrades = [];
    
    if (pc === 'basic' || (typeof pc === 'object' && pc.quality < 5)) {
      upgrades.push({
        name: 'RAM Upgrade',
        cost: 200,
        description: 'Improve multitasking performance'
      });
    }
    
    if (typeof pc === 'object' && pc.quality < 8) {
      upgrades.push({
        name: 'Graphics Card Upgrade',
        cost: 500,
        description: 'Better graphics for creative work'
      });
    }
    
    if (upgrades.length === 0) {
      return '<p>No upgrades available at this time.</p>';
    }
    
    return upgrades.map(upgrade => `
      <div style="padding:15px; border:1px solid #e9ecef; border-radius:8px; margin:10px 0;">
        <h4>${upgrade.name} - $${upgrade.cost}</h4>
        <p style="color:#666; margin:5px 0;">${upgrade.description}</p>
        <button onclick="upgradePCComponent('${upgrade.name.toLowerCase().replace(' ', '_')}')" 
                ${player.money < upgrade.cost ? 'disabled' : ''} 
                style="padding:8px 15px; background:#007bff; color:white; border:none; border-radius:5px; cursor:pointer;">
          ${player.money < upgrade.cost ? 'Not enough money' : 'Upgrade'}
        </button>
      </div>
    `).join('');
  }

  // ===== INTERFACE ACTIONS =====

  /**
   * Show edit profile interface
   */
  showEditProfile() {
    this.modalManager.create('edit-profile', {
      title: 'Edit Profile',
      content: this.renderEditProfileForm(),
      options: { showCloseButton: true }
    });
  }

  renderEditProfileForm() {
    return `
      <div style="max-width:500px;">
        <div style="margin-bottom:15px;">
          <label style="display:block; margin-bottom:5px;"><strong>Name:</strong></label>
          <input type="text" id="editName" value="${player.name}" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px;">
        </div>
        
        <div style="margin-bottom:15px;">
          <label style="display:block; margin-bottom:5px;"><strong>Age:</strong></label>
          <input type="number" id="editAge" value="${player.age}" min="18" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px;">
        </div>
        
        <div style="margin-bottom:15px;">
          <label style="display:block; margin-bottom:5px;"><strong>Gender:</strong></label>
          <select id="editGender" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px;">
            <option value="Male" ${player.gender === 'Male' ? 'selected' : ''}>Male</option>
            <option value="Female" ${player.gender === 'Female' ? 'selected' : ''}>Female</option>
            <option value="Non-binary" ${player.gender === 'Non-binary' ? 'selected' : ''}>Non-binary</option>
            <option value="Other" ${player.gender === 'Other' ? 'selected' : ''}>Other</option>
          </select>
        </div>
        
        <div style="text-align:center; margin-top:20px;">
          <button onclick="uiRenderer.saveProfileEdits()" style="padding:10px 20px; background:#28a745; color:white; border:none; border-radius:5px; cursor:pointer; margin-right:10px;">
            Save Changes
          </button>
          <button onclick="uiRenderer.modalManager.closeAll()" style="padding:10px 20px; background:#6c757d; color:white; border:none; border-radius:5px; cursor:pointer;">
            Cancel
          </button>
        </div>
      </div>
    `;
  }

  saveProfileEdits() {
    // Get form values
    player.name = document.getElementById('editName')?.value || player.name;
    const inputAge = parseInt(document.getElementById('editAge')?.value) || 22;
    player.age = Math.max(18, inputAge);
    player.gender = document.getElementById('editGender')?.value || player.gender;
    
    // Close modal and show confirmation
    this.modalManager.closeAll();
    this.showMessage("Profile updated successfully!");
    
    // Re-render character profile
    this.renderCharacterProfile();
  }

  /**
   * Confirm game reset
   */
  confirmResetGame() {
    this.modalManager.create('confirm-reset', {
      title: 'Reset Game',
      content: `
        <div style="text-align:center;">
          <p><strong>Are you sure you want to reset your game?</strong></p>
          <p style="color:#dc3545;">This will delete all progress and cannot be undone!</p>
          <div style="margin-top:20px;">
            <button onclick="resetGame(); uiRenderer.modalManager.closeAll();" style="padding:10px 20px; background:#dc3545; color:white; border:none; border-radius:5px; cursor:pointer; margin-right:10px;">
              Yes, Reset Game
            </button>
            <button onclick="uiRenderer.modalManager.closeAll()" style="padding:10px 20px; background:#6c757d; color:white; border:none; border-radius:5px; cursor:pointer;">
              Cancel
            </button>
          </div>
        </div>
      `,
      options: { showCloseButton: true }
    });
  }

  /**
   * Return to previous interface or home
   */
  returnToPrevious() {
    if (this.locationSystem && typeof this.locationSystem.renderHome === 'function') {
      this.locationSystem.renderHome();
    } else if (typeof renderHome === 'function') {
      renderHome();
    }
  }

  // ===== LEGACY COMPATIBILITY WRAPPERS =====

  checkInventory() {
    this.renderInventory();
  }

  viewCharacterProfile() {
    this.renderCharacterProfile();
  }

  showSkills() {
    this.renderSkills();
  }

  showSettings() {
    this.renderSettings();
  }

  usePc() {
    this.renderPC();
  }

  /**
   * Show sleep options wrapper
   */
  sleep() {
    const fatigueLevel = this.timeSystem ? this.timeSystem.getFatigueLevel() : 0;
    const recommendedHours = fatigueLevel > 70 ? 10 : fatigueLevel > 40 ? 8 : 6;
    this.showSleepOptions(recommendedHours);
  }

  // ===== SAVE/LOAD SUPPORT =====

  getSaveData() {
    return {
      currentInterface: this.currentInterface,
      loadingVisible: this.loadingVisible
    };
  }

  loadSaveData(data) {
    if (data.currentInterface) this.currentInterface = data.currentInterface;
    if (data.loadingVisible) this.loadingVisible = data.loadingVisible;
  }

  // ===== DEBUG HELPERS =====

  getDebugInfo() {
    return {
      initialized: this.initialized,
      currentInterface: this.currentInterface,
      loadingVisible: this.loadingVisible,
      mainContainer: !!this.mainContainer
    };
  }
}

// ===== GLOBAL SCOPE INTEGRATION =====

// Export for ES6 modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = UIRenderer;
}

// Global scope registration
if (typeof window !== 'undefined') {
  window.UIRenderer = UIRenderer;
  
  // Create global instance when dependencies are ready
  window.initUIRenderer = function(gameStateManager, modalManager, timeSystem, locationSystem) {
    window.uiRenderer = new UIRenderer(gameStateManager, modalManager, timeSystem, locationSystem);
    window.uiRenderer.init();
    
    // Register functions globally for backward compatibility
    window.renderInventory = window.uiRenderer.renderInventory;
    window.renderSettings = window.uiRenderer.renderSettings;
    window.renderSkills = window.uiRenderer.renderSkills;
    window.renderCharacterProfile = window.uiRenderer.renderCharacterProfile;
    window.renderPC = window.uiRenderer.renderPC;
    window.showLoading = window.uiRenderer.showLoading;
    window.showLoadingCycling = window.uiRenderer.showLoadingCycling;
    window.hideLoading = window.uiRenderer.hideLoading;
    window.showMessage = window.uiRenderer.showMessage;
    window.showNotification = window.uiRenderer.showNotification;
    window.checkInventory = window.uiRenderer.checkInventory;
    window.viewCharacterProfile = window.uiRenderer.viewCharacterProfile;
    window.showSkills = window.uiRenderer.showSkills;
    window.showSettings = window.uiRenderer.showSettings;
    window.usePc = window.uiRenderer.usePc;
    window.sleep = window.uiRenderer.sleep;
    window.updateInterfaceStats = window.uiRenderer.updateInterfaceStats;
    
    // PC section functions
    window.showPCSection = window.uiRenderer.showPCSection.bind(window.uiRenderer);
    window.renderPCLearningSection = window.uiRenderer.renderPCLearningSection.bind(window.uiRenderer);
    window.renderPCJobsSection = window.uiRenderer.renderPCJobsSection.bind(window.uiRenderer);
    window.renderPCMessagesSection = window.uiRenderer.renderPCMessagesSection.bind(window.uiRenderer);
    window.renderPCSettingsSection = window.uiRenderer.renderPCSettingsSection.bind(window.uiRenderer);
    
    // Sleep functions
    window.showSleepOptions = window.uiRenderer.showSleepOptions.bind(window.uiRenderer);
    window.showSleepResults = window.uiRenderer.showSleepResults.bind(window.uiRenderer);
    
    console.log("UIRenderer functions registered globally");
    return window.uiRenderer;
  };
  
  console.log("UIRenderer ready for initialization");
}
