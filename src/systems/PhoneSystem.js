/**
 * PhoneSystem - Complete phone interface and app management system
 * Handles messaging, social media, contacts, gallery, calculator, calendar, and camera
 */

class PhoneSystem {
  constructor(gameStateManager, player, npcSystem, timeSystem) {
    this.gameStateManager = gameStateManager;
    this.player = player;
    this.npcSystem = npcSystem;
    this.timeSystem = timeSystem;
    
    // Phone state
    this.isOpen = false;
    this.currentApp = null;
    this.currentConversation = null;
    this.phoneOverlay = null;
    
    // Calculator state
    this.calculatorDisplay = '0';
    this.calculatorOperator = null;
    this.calculatorPrevious = null;
    this.calculatorWaitingForOperand = false;
    
    // Gallery storage
    this.playerImages = [];
    
    this.init();
  }
  
  init() {
    console.log("📱 PhoneSystem initialized");
    
    // Set up event listeners
    this.gameStateManager.on('npcUpdated', this.onNPCUpdated.bind(this));
    this.gameStateManager.on('newDay', this.onNewDay.bind(this));
    
    // Start random texting system
    this.startRandomTexting();
  }
  
  // === PHONE INTERFACE ===
  
  /**
   * Toggle phone visibility
   */
  togglePhone() {
    const existingOverlay = document.querySelector('.phone-overlay');
    if (existingOverlay) {
      document.body.removeChild(existingOverlay);
      this.isOpen = false;
      this.phoneOverlay = null;
      return;
    }
    
    const overlay = document.createElement('div');
    overlay.className = 'phone-overlay';
    overlay.innerHTML = this.renderPhoneHome();
    
    document.body.appendChild(overlay);
    this.phoneOverlay = overlay;
    this.isOpen = true;
  }
  
  /**
   * Render phone home screen
   */
  renderPhoneHome() {
    const npcs = this.npcSystem.npcs || [];
    const messagesCount = npcs.filter(p => p.hasPhoneNumber && p.unreadMessages > 0).length;
    const totalContacts = npcs.filter(p => p.hasPhoneNumber).length;
    
    return `
      <div class="phone-container">
        <div class="phone-notch"></div>
        <div class="phone-screen">
          <div class="phone-status-bar">
            <div>${this.getCurrentTime()}</div>
            <div>📶 📶 📶 100%</div>
          </div>
          <div class="phone-home-screen">
            <div class="phone-header">
              <h2>📱 Phone</h2>
              <button class="phone-close" onclick="phoneSystem.togglePhone()">×</button>
            </div>
            <div class="phone-apps-grid">
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('messages')">
                <div class="phone-app-icon app-messages">
                  💬
                  ${messagesCount > 0 ? `<div class="phone-notification-badge">${messagesCount}</div>` : ''}
                </div>
                <div class="phone-app-label">Messages</div>
              </div>
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('social')">
                <div class="phone-app-icon app-social">📱</div>
                <div class="phone-app-label">Social</div>
              </div>
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('contacts')">
                <div class="phone-app-icon app-contacts">
                  👥
                  <div class="phone-notification-badge" style="background:#28a745">${totalContacts}</div>
                </div>
                <div class="phone-app-label">Contacts</div>
              </div>
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('calculator')">
                <div class="phone-app-icon app-calculator">🧮</div>
                <div class="phone-app-label">Calculator</div>
              </div>
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('calendar')">
                <div class="phone-app-icon app-calendar">📅</div>
                <div class="phone-app-label">Calendar</div>
              </div>
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('gallery')">
                <div class="phone-app-icon app-gallery">🖼️</div>
                <div class="phone-app-label">Gallery</div>
              </div>
              <div class="phone-app" onclick="phoneSystem.openPhoneApp('camera')">
                <div class="phone-app-icon app-camera">📷</div>
                <div class="phone-app-label">Camera</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  /**
   * Open a specific phone app
   */
  openPhoneApp(appName) {
    this.currentApp = appName;
    const phoneScreen = document.querySelector('.phone-screen');
    
    if (!phoneScreen) return;
    
    switch(appName) {
      case 'messages':
        phoneScreen.innerHTML = this.renderMessagesApp();
        break;
      case 'social':
        phoneScreen.innerHTML = this.renderSocialApp();
        break;
      case 'contacts':
        phoneScreen.innerHTML = this.renderContactsApp();
        break;
      case 'calculator':
        phoneScreen.innerHTML = this.renderCalculatorApp();
        break;
      case 'calendar':
        phoneScreen.innerHTML = this.renderCalendarApp();
        break;
      case 'gallery':
        phoneScreen.innerHTML = this.renderGalleryApp();
        break;
      case 'camera':
        phoneScreen.innerHTML = this.renderCameraApp();
        break;
    }
  }
  
  /**
   * Go back to phone home screen
   */
  goBackToHome() {
    this.currentApp = null;
    this.currentConversation = null;
    const phoneScreen = document.querySelector('.phone-screen');
    
    if (!phoneScreen) return;
    
    const fullHTML = this.renderPhoneHome();
    const parser = new DOMParser();
    const doc = parser.parseFromString(fullHTML, 'text/html');
    const phoneScreenContent = doc.querySelector('.phone-screen');
    
    if (phoneScreenContent) {
      phoneScreen.innerHTML = phoneScreenContent.innerHTML;
    }
  }
  
  // === MESSAGES APP ===
  
  /**
   * Render messages app
   */
  renderMessagesApp() {
    const npcs = this.npcSystem.npcs || [];
    const conversationsWithMessages = npcs.filter(person => 
      person.hasPhoneNumber && person.conversationHistory && person.conversationHistory.length > 0
    );
    
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Messages</h3>
        </div>
        <div class="phone-app-content">
          ${conversationsWithMessages.length === 0 ? `
            <div style="text-align: center; color: #666; padding: 40px;">
              <h3>No Messages Yet</h3>
              <p>Start conversations with your contacts!</p>
              <button onclick="phoneSystem.openPhoneApp('contacts')" style="background:#007bff; color:white; border:none; padding:10px 20px; border-radius:20px; margin-top:10px;">View Contacts</button>
            </div>
          ` : `
            <div class="messages-conversation-list">
              ${conversationsWithMessages.map(person => {
                const lastMessage = person.conversationHistory[person.conversationHistory.length - 1];
                const timeAgo = this.formatTimeAgo(lastMessage.timestamp || Date.now());
                return `
                  <div class="conversation-item" onclick="phoneSystem.openConversation('${person.name}')">
                    <div class="conversation-avatar" style="background-image: url('${person.imageUrl}')"></div>
                    <div class="conversation-details">
                      <div class="conversation-name">${person.name}</div>
                      <div class="conversation-preview">
                        ${lastMessage.sender === 'player' ? 'You: ' : ''}${lastMessage.message.substring(0, 40)}${lastMessage.message.length > 40 ? '...' : ''}
                      </div>
                    </div>
                    <div class="conversation-meta">
                      <div class="conversation-time">${timeAgo}</div>
                      ${person.unreadMessages > 0 ? `<div class="conversation-unread">${person.unreadMessages}</div>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }
  
  /**
   * Open conversation with specific person
   */
  openConversation(personName) {
    const npcs = this.npcSystem.npcs || [];
    const person = npcs.find(p => p.name === personName);
    if (!person) return;
    
    // Enhance profile if not already done
    if (!person.isDetailedProfileGenerated) {
      this.npcSystem.enhanceNPCMemorySystem(person);
    }
    
    this.currentConversation = person;
    person.unreadMessages = 0; // Mark as read
    
    const phoneScreen = document.querySelector('.phone-screen');
    if (!phoneScreen) return;
    
    phoneScreen.innerHTML = `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-conversation">
        <div class="phone-conversation-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToMessages()">←</button>
          <div class="contact-avatar" style="background-image: url('${person.imageUrl}'); width: 35px; height: 35px; margin: 0 10px;"></div>
          <div style="flex: 1;">
            <div style="font-weight: bold; color: #333;">${person.name}</div>
            <div style="font-size: 12px; color: #666;">${person.mood || 'online'}</div>
          </div>
        </div>
        <div class="phone-conversation-messages" id="conversation-messages">
          ${this.renderConversationMessages(person)}
        </div>
        <div class="phone-conversation-input">
          <button class="attachment-btn" onclick="phoneSystem.sendPhoneImage()" title="Send Image">📷</button>
          <input type="text" class="phone-message-input" placeholder="Type a message..." 
                 onkeypress="if(event.key==='Enter') phoneSystem.sendPhoneMessage()" id="phone-message-input">
          <button class="phone-send-btn" onclick="phoneSystem.sendPhoneMessage()">➤</button>
        </div>
      </div>
    `;
  }
  
  /**
   * Go back to messages list
   */
  goBackToMessages() {
    this.currentConversation = null;
    this.openPhoneApp('messages');
  }
  
  /**
   * Render conversation messages
   */
  renderConversationMessages(person) {
    if (!person.conversationHistory || person.conversationHistory.length === 0) {
      return '<div style="text-align: center; color: #666; padding: 40px;">Start the conversation!</div>';
    }
    
    return person.conversationHistory.map(msg => {
      const timeStr = this.formatTimeAgo(msg.timestamp || Date.now());
      let messageContent = msg.message;
      
      // Handle image messages
      if (msg.type === 'image') {
        messageContent = `
          <div class="message-attachment">
            <img src="${msg.imageUrl}" class="message-image" onclick="phoneSystem.viewImage('${msg.imageUrl}')" alt="${msg.message || 'Image'}">
            ${msg.message ? `<div style="margin-top: 8px;">${msg.message}</div>` : ''}
          </div>
        `;
      }
      
      return `
        <div class="message-bubble ${msg.sender === 'player' ? 'player' : 'npc'}" 
             style="margin-bottom: 12px;">
          ${messageContent}
          <div class="phone-message-time">${timeStr}</div>
        </div>
      `;
    }).join('');
  }
  
  /**
   * Send phone message
   */
  async sendPhoneMessage() {
    const input = document.getElementById('phone-message-input');
    const message = input.value.trim();
    if (!message || !this.currentConversation) return;
    
    // Add player message
    if (!this.currentConversation.conversationHistory) {
      this.currentConversation.conversationHistory = [];
    }
    
    this.currentConversation.conversationHistory.push({
      sender: 'player',
      message: message,
      timestamp: Date.now()
    });
    
    // Clear input and update display
    input.value = '';
    this.updateConversationDisplay();
    
    // Show typing indicator
    this.showTypingIndicator();
    
    // Generate NPC response
    setTimeout(() => {
      this.generatePhoneResponse(this.currentConversation, message);
    }, 1500 + Math.random() * 2000);
  }
  
  /**
   * Send phone image
   */
  async sendPhoneImage() {
    const prompt = window.prompt("What would you like to send a picture of?");
    if (!prompt || !this.currentConversation) return;
    
    // Add player image message
    if (!this.currentConversation.conversationHistory) {
      this.currentConversation.conversationHistory = [];
    }
    
    // Generate image
    if (window.generateImage) {
      try {
        const imageUrl = await generateImage(prompt);
        if (imageUrl) {
          this.currentConversation.conversationHistory.push({
            sender: 'player',
            type: 'image',
            message: prompt,
            imageUrl: imageUrl,
            timestamp: Date.now()
          });
          
          // Add to gallery
          this.addImageToGallery(imageUrl, prompt, 'player');
          
          this.updateConversationDisplay();
          
          // Show typing indicator
          this.showTypingIndicator();
          
          // Generate NPC response to image
          setTimeout(() => {
            this.generatePhoneImageResponse(this.currentConversation, prompt);
          }, 2000 + Math.random() * 3000);
        }
      } catch (error) {
        console.error('Error generating image:', error);
      }
    }
  }
  
  /**
   * Show typing indicator
   */
  showTypingIndicator() {
    const messagesContainer = document.getElementById('conversation-messages');
    if (!messagesContainer) return;
    
    // Remove existing typing indicator
    const existingIndicator = messagesContainer.querySelector('.phone-typing-indicator');
    if (existingIndicator) {
      existingIndicator.remove();
    }
    
    // Add typing indicator
    const typingDiv = document.createElement('div');
    typingDiv.className = 'phone-typing-indicator';
    typingDiv.innerHTML = `
      <div class="phone-typing-dots">
        <span></span>
        <span></span>
        <span></span>
      </div>
    `;
    
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
  
  /**
   * Hide typing indicator
   */
  hideTypingIndicator() {
    const messagesContainer = document.getElementById('conversation-messages');
    if (!messagesContainer) return;
    
    const typingIndicator = messagesContainer.querySelector('.phone-typing-indicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }
  
  /**
   * Update conversation display
   */
  updateConversationDisplay() {
    const messagesContainer = document.getElementById('conversation-messages');
    if (messagesContainer && this.currentConversation) {
      messagesContainer.innerHTML = this.renderConversationMessages(this.currentConversation);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }
  
  /**
   * Generate phone response
   */
  async generatePhoneResponse(person, playerMessage) {
    const conversationContext = person.conversationHistory
      .slice(-6) // Last 6 messages for context
      .map(msg => `${msg.sender === 'player' ? 'Player' : person.name}: ${msg.type === 'image' ? `[sent image: ${msg.message}]` : msg.message}`)
      .join('\n');
    
    // Check if this might lead to NSFW content based on relationship
    const isIntimate = person.relationshipStatus === 'dating' && person.friendshipScore > 70;
    const isFriend = person.friendshipScore > 40;
    
    // Check for photo requests
    const photoRequestKeywords = [
      'pic', 'picture', 'photo', 'selfie', 'send me', 'show me',
      'what do you look like', 'see you', 'how do you look'
    ];
    
    const nsfwRequestKeywords = [
      'sexy', 'hot', 'beautiful', 'gorgeous', 'cute', 'body',
      'underwear', 'lingerie', 'bedroom', 'naked', 'nude'
    ];
    
    const messageWords = playerMessage.toLowerCase();
    const isPhotoRequest = photoRequestKeywords.some(keyword => messageWords.includes(keyword));
    const isNSFWRequest = isIntimate && nsfwRequestKeywords.some(keyword => messageWords.includes(keyword));
    
    // Determine if NPC should send a photo
    let shouldSendPhoto = false;
    let photoType = 'casual';
    
    if (isPhotoRequest) {
      if (isNSFWRequest && isIntimate) {
        shouldSendPhoto = Math.random() < 0.8; // 80% chance for NSFW if requested and intimate
        photoType = 'nsfw';
      } else if (isFriend) {
        shouldSendPhoto = Math.random() < 0.6; // 60% chance for casual selfie if friends
        photoType = 'selfie';
      } else {
        shouldSendPhoto = Math.random() < 0.3; // 30% chance if not close friends
        photoType = 'casual';
      }
    }
    
    let prompt = `You are ${person.name}, texting on a phone. Keep responses brief and casual like real texting (1-2 sentences max). 
    
Recent conversation:
${conversationContext}

Respond naturally to: "${playerMessage}"

Your personality: ${person.job} who is ${person.relationshipStatus || 'a friend'}. Current mood: ${person.mood || 'friendly'}.`;

    if (shouldSendPhoto) {
      if (photoType === 'nsfw') {
        prompt += `\n\nNote: You are comfortable sending intimate photos since you're in a close relationship. Mention that you'll send a photo in a flirty way.`;
      } else {
        prompt += `\n\nNote: You're happy to send a casual photo/selfie since they asked. Mention you'll send one.`;
      }
    } else if (isPhotoRequest && !isFriend) {
      prompt += `\n\nNote: They're asking for a photo but you're not close enough yet. Politely deflect or suggest getting to know each other better first.`;
    }
    
    try {
      if (window.generateText) {
        const response = await generateText(prompt);
        this.hideTypingIndicator();
        
        if (response && this.currentConversation === person) {
          person.conversationHistory.push({
            sender: 'npc',
            message: response,
            timestamp: Date.now()
          });
          
          person.lastMessage = response;
          this.updateConversationDisplay();
          
          // Update relationship
          if (this.npcSystem.updateRelationshipFromMessage) {
            this.npcSystem.updateRelationshipFromMessage(person, playerMessage);
          }
          
          // Send photo if determined earlier
          if (shouldSendPhoto) {
            setTimeout(() => {
              this.sendNPCImage(person, photoType);
            }, 2000 + Math.random() * 3000);
          }
        }
      }
    } catch (error) {
      console.error('Error generating phone response:', error);
      this.hideTypingIndicator();
    }
  }
  
  /**
   * Generate phone image response
   */
  async generatePhoneImageResponse(person, imagePrompt) {
    const prompt = `You are ${person.name}, responding to a photo that was just sent to you. The photo shows: "${imagePrompt}"
    
Keep your response brief and natural like a text message (1-2 sentences). React to what you see in the image.

Your personality: ${person.job} who is ${person.relationshipStatus || 'a friend'}. Current mood: ${person.mood || 'friendly'}.`;
    
    try {
      if (window.generateText) {
        const response = await generateText(prompt);
        this.hideTypingIndicator();
        
        if (response && this.currentConversation === person) {
          person.conversationHistory.push({
            sender: 'npc',
            message: response,
            timestamp: Date.now()
          });
          
          person.lastMessage = response;
          this.updateConversationDisplay();
        }
      }
    } catch (error) {
      console.error('Error generating image response:', error);
      this.hideTypingIndicator();
    }
  }
  
  /**
   * Send NPC image
   */
  async sendNPCImage(person, photoType = 'casual') {
    if (!this.currentConversation || this.currentConversation !== person) return;
    
    // Show typing indicator
    this.showTypingIndicator();
    
    // Generate image based on NPC's appearance and relationship level
    let imagePrompt = '';
    let messageText = '';
    
    if (photoType === 'nsfw' && person.relationshipStatus === 'dating' && person.friendshipScore > 70) {
      // NSFW content for intimate relationships
      imagePrompt = `An intimate, alluring photo of ${person.physicalDescription || `a ${person.age}-year-old ${person.gender} ${person.job}`}, attractive and seductive, bedroom setting, romantic lighting`;
      messageText = ['Here\'s something special for you 😘', 'Just for you baby 💕', 'Do you like what you see? 😉'][Math.floor(Math.random() * 3)];
    } else if (photoType === 'selfie') {
      // Regular selfie
      imagePrompt = `A cute selfie photo of ${person.physicalDescription || `a ${person.age}-year-old ${person.gender} ${person.job}`}, smiling at camera, good lighting, friendly expression`;
      messageText = ['Here\'s a pic! 😊', 'Selfie time! 📸', 'How do I look? 😄'][Math.floor(Math.random() * 3)];
    } else {
      // Casual photo
      imagePrompt = `A casual photo of ${person.physicalDescription || `a ${person.age}-year-old ${person.gender} ${person.job}`}, natural lighting, everyday setting`;
      messageText = ['Here you go! 📷', 'Quick pic 😊', 'Hope this works! 😄'][Math.floor(Math.random() * 3)];
    }
    
    try {
      if (window.generateImage) {
        const imageUrl = await generateImage(imagePrompt);
        this.hideTypingIndicator();
        
        if (imageUrl && this.currentConversation === person) {
          person.conversationHistory.push({
            sender: 'npc',
            type: 'image',
            message: messageText,
            imageUrl: imageUrl,
            timestamp: Date.now()
          });
          
          // Add to gallery
          this.addImageToGallery(imageUrl, messageText, person.name);
          
          this.updateConversationDisplay();
        }
      }
    } catch (error) {
      console.error('Error generating NPC image:', error);
      this.hideTypingIndicator();
    }
  }
  
  // === SOCIAL MEDIA APP ===
  
  /**
   * Render social media app
   */
  renderSocialApp() {
    const socialPosts = this.generateSocialPosts();
    
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Social Feed</h3>
        </div>
        <div class="phone-app-content">
          <div class="social-feed">
            ${socialPosts.map(post => `
              <div class="social-post">
                <div class="social-post-header">
                  <div class="social-post-avatar" style="background-image: url('${post.author.imageUrl}')"></div>
                  <div>
                    <div class="social-post-author">${post.author.name}</div>
                    <div class="social-post-time">${post.timeAgo}</div>
                  </div>
                </div>
                ${post.image ? `<div class="social-post-image" style="background-image: url('${post.image}')" onclick="phoneSystem.viewImage('${post.image}')"></div>` : ''}
                <div class="social-post-content">
                  <div class="social-post-caption">${post.caption}</div>
                </div>
                <div class="social-post-actions">
                  <button class="social-action-btn">❤️ ${post.likes}</button>
                  <button class="social-action-btn">💬 ${post.comments}</button>
                  <button class="social-action-btn">📤 Share</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }
  
  /**
   * Generate social media posts
   */
  generateSocialPosts() {
    const npcs = this.npcSystem.npcs || [];
    const contactsWithImages = npcs.filter(p => p.hasPhoneNumber && p.imageUrl);
    const posts = [];
    
    contactsWithImages.forEach(person => {
      // Generate 1-2 posts per person
      const numPosts = Math.random() < 0.7 ? 1 : 2;
      
      for (let i = 0; i < numPosts; i++) {
        const postTypes = ['selfie', 'activity', 'food', 'nature'];
        const postType = postTypes[Math.floor(Math.random() * postTypes.length)];
        
        let caption = '';
        switch(postType) {
          case 'selfie':
            caption = person.gender === 'female' ? 
              ['Feeling cute today! ✨', 'New haircut! What do you think? 💇‍♀️', 'Just woke up like this 😘'][Math.floor(Math.random() * 3)] :
              ['Good morning world! ☀️', 'Gym selfie 💪', 'Weekend vibes 😎'][Math.floor(Math.random() * 3)];
            break;
          case 'activity':
            caption = [`At work doing ${person.job} things! 💼`, 'Having such a great day! 🎉', 'Trying something new today! 🌟'][Math.floor(Math.random() * 3)];
            break;
          case 'food':
            caption = ['Lunch time! 🍽️', 'Trying this new place 😋', 'Homemade cooking tonight 👨‍🍳'][Math.floor(Math.random() * 3)];
            break;
          case 'nature':
            caption = ['Beautiful day outside! 🌞', 'Love this weather 🌸', 'Nature walk vibes 🌲'][Math.floor(Math.random() * 3)];
            break;
        }
        
        posts.push({
          author: person,
          image: person.imageUrl,
          caption: caption,
          timeAgo: this.formatTimeAgo(Date.now() - Math.random() * 86400000 * 3), // Random time in last 3 days
          likes: Math.floor(Math.random() * 50) + 5,
          comments: Math.floor(Math.random() * 20) + 1
        });
      }
    });
    
    return posts.sort((a, b) => Math.random() - 0.5); // Shuffle
  }
  
  // === CONTACTS APP ===
  
  /**
   * Render contacts app
   */
  renderContactsApp() {
    const npcs = this.npcSystem.npcs || [];
    const contacts = npcs.filter(person => person.hasPhoneNumber);
    
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Contacts</h3>
        </div>
        <div class="phone-app-content">
          ${contacts.length === 0 ? `
            <div style="text-align: center; color: #666; padding: 40px;">
              <h3>No Contacts Yet</h3>
              <p>Build relationships with people to get their phone numbers!</p>
              <p style="font-size: 12px; margin-top: 20px;">💡 Tip: Having good conversations can lead to contact exchanges</p>
            </div>
          ` : `
            <div class="contact-list">
              ${contacts.map(person => `
                <div class="contact-item" onclick="phoneSystem.openContactProfile('${person.name}')">
                  <div class="contact-avatar" style="background-image: url('${person.imageUrl}')"></div>
                  <div class="contact-info">
                    <div class="contact-name">${person.name}</div>
                    <div class="contact-status">${person.relationshipStatus || 'friend'} • ${person.mood || 'neutral'}</div>
                    <div class="contact-last-message">Friendship: ${Math.round(person.friendshipScore || 0)}/100</div>
                  </div>
                  <button onclick="event.stopPropagation(); phoneSystem.openConversation('${person.name}')" style="background:#007bff; color:white; border:none; padding:8px 16px; border-radius:20px; font-size:12px;">Message</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }
  
  /**
   * Open contact profile
   */
  openContactProfile(personName) {
    const npcs = this.npcSystem.npcs || [];
    const person = npcs.find(p => p.name === personName);
    if (!person) return;
    
    const phoneScreen = document.querySelector('.phone-screen');
    if (!phoneScreen) return;
    
    phoneScreen.innerHTML = `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.openPhoneApp('contacts')">←</button>
          <h3 class="phone-app-title">${person.name}</h3>
        </div>
        <div class="phone-app-content">
          <div style="text-align: center; padding: 20px;">
            <div style="width: 120px; height: 120px; background-image: url('${person.imageUrl}'); background-size: cover; background-position: center; border-radius: 50%; margin: 0 auto 20px; border: 4px solid #007bff;"></div>
            <h2 style="margin: 0 0 10px 0;">${person.name}</h2>
            <p style="color: #666; margin: 0 0 20px 0;">${person.job}</p>
            
            <div style="background: white; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: left;">
              <h4 style="margin: 0 0 15px 0;">Profile Information</h4>
              <div style="margin: 10px 0;"><strong>Age:</strong> ${person.age}</div>
              <div style="margin: 10px 0;"><strong>Gender:</strong> ${person.gender}</div>
              <div style="margin: 10px 0;"><strong>Relationship:</strong> ${person.relationshipStatus || 'friend'}</div>
              <div style="margin: 10px 0;"><strong>Friendship:</strong> ${Math.round(person.friendshipScore || 0)}/100</div>
              <div style="margin: 10px 0;"><strong>Mood:</strong> ${person.mood || 'neutral'}</div>
              ${person.physicalDescription ? `<div style="margin: 10px 0;"><strong>Appearance:</strong> ${person.physicalDescription}</div>` : ''}
            </div>
            
            <div style="display: flex; gap: 10px; margin-top: 20px;">
              <button onclick="phoneSystem.openConversation('${person.name}')" style="flex: 1; background: #007bff; color: white; border: none; padding: 12px; border-radius: 8px;">💬 Message</button>
              <button onclick="phoneSystem.editContactInfo('${person.name}')" style="flex: 1; background: #28a745; color: white; border: none; padding: 12px; border-radius: 8px;">✏️ Edit</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  /**
   * Edit contact info
   */
  editContactInfo(personName) {
    const npcs = this.npcSystem.npcs || [];
    const person = npcs.find(p => p.name === personName);
    if (!person) return;
    
    const newInfo = prompt(`Edit ${person.name}'s information:\n\nCurrent: ${person.physicalDescription || 'No description'}\n\nEnter new description:`, person.physicalDescription || '');
    
    if (newInfo !== null) {
      person.physicalDescription = newInfo;
      this.openContactProfile(personName); // Refresh the view
    }
  }
  
  // === GALLERY APP ===
  
  /**
   * Render gallery app
   */
  renderGalleryApp() {
    const images = this.getPlayerImages();
    
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Gallery</h3>
        </div>
        <div class="phone-app-content">
          ${images.length === 0 ? `
            <div style="text-align: center; color: #666; padding: 40px;">
              <h3>No Photos Yet</h3>
              <p>Photos you send and receive will appear here!</p>
            </div>
          ` : `
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px;">
              ${images.map(img => `
                <div style="aspect-ratio: 1; background-image: url('${img.url}'); background-size: cover; background-position: center; border-radius: 8px; cursor: pointer;" onclick="phoneSystem.viewImage('${img.url}')"></div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }
  
  /**
   * Get player images from conversations
   */
  getPlayerImages() {
    const images = [];
    const npcs = this.npcSystem.npcs || [];
    
    npcs.forEach(person => {
      if (person.conversationHistory) {
        person.conversationHistory.forEach(msg => {
          if (msg.type === 'image' && msg.imageUrl) {
            images.push({
              url: msg.imageUrl,
              sender: msg.sender,
              person: person.name,
              timestamp: msg.timestamp || Date.now()
            });
          }
        });
      }
    });
    
    // Add images from player gallery
    this.playerImages.forEach(img => {
      images.push(img);
    });
    
    return images.sort((a, b) => b.timestamp - a.timestamp);
  }
  
  /**
   * Add image to gallery
   */
  addImageToGallery(imageUrl, description, sender) {
    this.playerImages.push({
      url: imageUrl,
      description: description,
      sender: sender,
      timestamp: Date.now()
    });
  }
  
  /**
   * View image in full screen
   */
  viewImage(imageUrl) {
    // Create photo viewer overlay
    const overlay = document.createElement('div');
    overlay.className = 'photo-viewer-overlay';
    overlay.innerHTML = `
      <div class="photo-viewer">
        <img src="${imageUrl}" alt="Photo" style="max-width: 90vw; max-height: 90vh; object-fit: contain;">
        <button onclick="this.parentElement.parentElement.remove()" class="close-photo-btn">✕</button>
      </div>
    `;
    
    document.body.appendChild(overlay);
  }
  
  // === CAMERA APP ===
  
  /**
   * Render camera app
   */
  renderCameraApp() {
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Camera</h3>
        </div>
        <div class="phone-app-content">
          <div style="text-align: center; padding: 40px;">
            <h3>📷 Camera</h3>
            <p style="margin: 20px 0; color: #666;">Take a photo to share with your contacts!</p>
            <input type="text" id="camera-prompt" placeholder="What would you like to take a photo of?" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; margin: 15px 0;">
            <br>
            <button onclick="phoneSystem.takePhoto()" style="background: #007bff; color: white; border: none; padding: 15px 30px; border-radius: 25px; font-size: 16px; margin-top: 15px;">📸 Take Photo</button>
          </div>
        </div>
      </div>
    `;
  }
  
  /**
   * Take photo
   */
  async takePhoto() {
    const prompt = document.getElementById('camera-prompt').value.trim();
    if (!prompt) {
      alert('Please describe what you want to photograph!');
      return;
    }
    
    try {
      if (window.generateImage) {
        const imageUrl = await generateImage(prompt);
        if (imageUrl) {
          this.addImageToGallery(imageUrl, prompt, 'player');
          alert('Photo taken! You can now send it in messages.');
          this.goBackToHome();
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      alert('Error taking photo. Please try again.');
    }
  }
  
  // === CALCULATOR APP ===
  
  /**
   * Render calculator app
   */
  renderCalculatorApp() {
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Calculator</h3>
        </div>
        <div class="phone-app-content">
          <div class="calculator">
            <div class="calculator-display" id="calc-display">${this.calculatorDisplay}</div>
            <div class="calculator-buttons">
              <button class="calculator-btn" onclick="phoneSystem.calculatorClear()">C</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorClearEntry()">CE</button>
              <button class="calculator-btn operator" onclick="phoneSystem.calculatorPercent()">%</button>
              <button class="calculator-btn operator" onclick="phoneSystem.calculatorOperator('÷')">÷</button>
              
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('7')">7</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('8')">8</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('9')">9</button>
              <button class="calculator-btn operator" onclick="phoneSystem.calculatorOperator('×')">×</button>
              
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('4')">4</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('5')">5</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('6')">6</button>
              <button class="calculator-btn operator" onclick="phoneSystem.calculatorOperator('-')">-</button>
              
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('1')">1</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('2')">2</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('3')">3</button>
              <button class="calculator-btn operator" onclick="phoneSystem.calculatorOperator('+')">+</button>
              
              <button class="calculator-btn" onclick="phoneSystem.calculatorNumber('0')" style="grid-column: span 2;">0</button>
              <button class="calculator-btn" onclick="phoneSystem.calculatorDecimal()">.</button>
              <button class="calculator-btn equals" onclick="phoneSystem.calculatorEquals()">=</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  // Calculator methods
  calculatorNumber(num) {
    const display = document.getElementById('calc-display');
    if (this.calculatorWaitingForOperand) {
      this.calculatorDisplay = num;
      this.calculatorWaitingForOperand = false;
    } else {
      this.calculatorDisplay = this.calculatorDisplay === '0' ? num : this.calculatorDisplay + num;
    }
    if (display) display.textContent = this.calculatorDisplay;
  }
  
  calculatorOperator(nextOperator) {
    const inputValue = parseFloat(this.calculatorDisplay);
    
    if (this.calculatorPrevious === null) {
      this.calculatorPrevious = inputValue;
    } else if (this.calculatorOperator) {
      const currentValue = this.calculatorPrevious || 0;
      const newValue = this.calculate(currentValue, inputValue, this.calculatorOperator);
      
      this.calculatorDisplay = String(newValue);
      this.calculatorPrevious = newValue;
      
      const display = document.getElementById('calc-display');
      if (display) display.textContent = this.calculatorDisplay;
    }
    
    this.calculatorWaitingForOperand = true;
    this.calculatorOperator = nextOperator;
  }
  
  calculatorEquals() {
    const inputValue = parseFloat(this.calculatorDisplay);
    
    if (this.calculatorPrevious !== null && this.calculatorOperator) {
      const newValue = this.calculate(this.calculatorPrevious, inputValue, this.calculatorOperator);
      this.calculatorDisplay = String(newValue);
      this.calculatorPrevious = null;
      this.calculatorOperator = null;
      this.calculatorWaitingForOperand = true;
      
      const display = document.getElementById('calc-display');
      if (display) display.textContent = this.calculatorDisplay;
    }
  }
  
  calculatorClear() {
    this.calculatorDisplay = '0';
    this.calculatorPrevious = null;
    this.calculatorOperator = null;
    this.calculatorWaitingForOperand = false;
    
    const display = document.getElementById('calc-display');
    if (display) display.textContent = this.calculatorDisplay;
  }
  
  calculatorClearEntry() {
    this.calculatorDisplay = '0';
    const display = document.getElementById('calc-display');
    if (display) display.textContent = this.calculatorDisplay;
  }
  
  calculatorDecimal() {
    if (this.calculatorWaitingForOperand) {
      this.calculatorDisplay = '0.';
      this.calculatorWaitingForOperand = false;
    } else if (this.calculatorDisplay.indexOf('.') === -1) {
      this.calculatorDisplay += '.';
    }
    
    const display = document.getElementById('calc-display');
    if (display) display.textContent = this.calculatorDisplay;
  }
  
  calculatorPercent() {
    const value = parseFloat(this.calculatorDisplay) / 100;
    this.calculatorDisplay = String(value);
    const display = document.getElementById('calc-display');
    if (display) display.textContent = this.calculatorDisplay;
  }
  
  calculate(firstOperand, secondOperand, operator) {
    switch (operator) {
      case '+':
        return firstOperand + secondOperand;
      case '-':
        return firstOperand - secondOperand;
      case '×':
        return firstOperand * secondOperand;
      case '÷':
        return firstOperand / secondOperand;
      default:
        return secondOperand;
    }
  }
  
  // === CALENDAR APP ===
  
  /**
   * Render calendar app
   */
  renderCalendarApp() {
    const gameTime = this.timeSystem.gameTime || { year: 2024, month: 1, day: 1 };
    const currentMonth = gameTime.month - 1; // JavaScript months are 0-indexed
    const currentYear = gameTime.year;
    const currentDay = gameTime.day;
    
    // Get first day of the month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = this.getDaysInMonth(currentYear, gameTime.month);
    const daysInPrevMonth = currentMonth === 0 ? 
      this.getDaysInMonth(currentYear - 1, 12) : 
      this.getDaysInMonth(currentYear, currentMonth);
    
    // Generate calendar grid
    let calendarDays = [];
    
    // Previous month's trailing days
    for (let i = firstDay - 1; i >= 0; i--) {
      calendarDays.push({
        day: daysInPrevMonth - i,
        isCurrentMonth: false,
        isToday: false
      });
    }
    
    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push({
        day: day,
        isCurrentMonth: true,
        isToday: day === currentDay
      });
    }
    
    // Next month's leading days
    const remainingCells = 42 - calendarDays.length; // 6 weeks * 7 days
    for (let day = 1; day <= remainingCells; day++) {
      calendarDays.push({
        day: day,
        isCurrentMonth: false,
        isToday: false
      });
    }
    
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    
    return `
      <div class="phone-status-bar">
        <div>${this.getCurrentTime()}</div>
        <div>📶 📶 📶 100%</div>
      </div>
      <div class="phone-app-screen">
        <div class="phone-app-header">
          <button class="phone-back-btn" onclick="phoneSystem.goBackToHome()">←</button>
          <h3 class="phone-app-title">Calendar</h3>
        </div>
        <div class="phone-app-content">
          <div class="calendar-container">
            
            <!-- Current Time Display -->
            <div class="current-time-display">
              <div class="current-date">${this.getCurrentDate()}</div>
              <div class="current-time">${this.getCurrentTime()}</div>
              <div style="font-size: 14px; color: #666; margin-top: 5px;">${this.getCurrentDayOfWeek()}</div>
            </div>
            
            <!-- Calendar Header -->
            <div class="calendar-header">
              <button class="calendar-nav-btn" onclick="phoneSystem.changeCalendarMonth(-1)">‹</button>
              <div class="calendar-month-year">${months[currentMonth]} ${currentYear}</div>
              <button class="calendar-nav-btn" onclick="phoneSystem.changeCalendarMonth(1)">›</button>
            </div>
            
            <!-- Calendar Grid -->
            <div class="calendar-grid">
              <!-- Day headers -->
              <div class="calendar-day-header">Sun</div>
              <div class="calendar-day-header">Mon</div>
              <div class="calendar-day-header">Tue</div>
              <div class="calendar-day-header">Wed</div>
              <div class="calendar-day-header">Thu</div>
              <div class="calendar-day-header">Fri</div>
              <div class="calendar-day-header">Sat</div>
              
              <!-- Calendar days -->
              ${calendarDays.map(dayObj => `
                <div class="calendar-day ${dayObj.isCurrentMonth ? '' : 'other-month'} ${dayObj.isToday ? 'current-day' : ''}"
                     onclick="phoneSystem.selectCalendarDay(${dayObj.day}, ${dayObj.isCurrentMonth})">
                  ${dayObj.day}
                </div>
              `).join('')}
            </div>
            
            <!-- Calendar Info -->
            <div class="calendar-info">
              <strong>Time System Info:</strong><br>
              • Time flows naturally as you play<br>
              • Activities advance time realistically<br>
              • Sleep when you're ready - no forced schedule<br>
              • Manage your energy and sleep debt<br>
              <br>
              <strong>Current Stats:</strong><br>
              Sleep Debt: ${Math.round(this.player.timeSystem?.sleepDebt || 0)} hours<br>
              Fatigue: ${Math.round(this.player.timeSystem?.fatigueLevel || 0)}%<br>
              Last Sleep: ${this.player.timeSystem?.lastSleepTime ? 
                this.formatTimeAgo(this.player.timeSystem.lastSleepTime) : 'Never'}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  // Calendar helper methods
  changeCalendarMonth(direction) {
    // This function can be expanded later for month navigation
    if (window.showMessage) {
      showMessage("Calendar navigation not yet implemented");
    }
  }
  
  selectCalendarDay(day, isCurrentMonth) {
    if (isCurrentMonth) {
      if (window.showMessage) {
        showMessage(`Selected ${this.getCurrentDate().split(',')[0]} ${day}, ${this.timeSystem.gameTime?.year || 2024}`);
      }
    }
  }
  
  getDaysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }
  
  // === UTILITY FUNCTIONS ===
  
  /**
   * Get current time string
   */
  getCurrentTime() {
    if (this.timeSystem && this.timeSystem.getCurrentGameTime) {
      return this.timeSystem.getCurrentGameTime();
    }
    return new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  }
  
  /**
   * Get current date string
   */
  getCurrentDate() {
    if (this.timeSystem && this.timeSystem.getCurrentGameDate) {
      return this.timeSystem.getCurrentGameDate();
    }
    return new Date().toLocaleDateString();
  }
  
  /**
   * Get current day of week
   */
  getCurrentDayOfWeek() {
    if (this.timeSystem && this.timeSystem.getCurrentDayOfWeek) {
      return this.timeSystem.getCurrentDayOfWeek();
    }
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  }
  
  /**
   * Format time ago
   */
  formatTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return `${days}d`;
  }
  
  // === RANDOM TEXTING SYSTEM ===
  
  /**
   * Start random texting system
   */
  startRandomTexting() {
    setInterval(() => {
      // Random chance for an NPC to text the player
      if (Math.random() < 0.1) { // 10% chance every interval
        const npcs = this.npcSystem.npcs || [];
        const availableNPCs = npcs.filter(p => 
          p.hasPhoneNumber && 
          (!p.conversationHistory || p.conversationHistory.length === 0 || 
           (Date.now() - (p.conversationHistory[p.conversationHistory.length - 1].timestamp || 0)) > 1800000) // 30 min
        );
        
        if (availableNPCs.length > 0) {
          const randomNPC = availableNPCs[Math.floor(Math.random() * availableNPCs.length)];
          this.sendRandomMessage(randomNPC);
        }
      }
    }, 300000); // Check every 5 minutes
  }
  
  /**
   * Send random message from NPC
   */
  async sendRandomMessage(npc) {
    const randomMessages = [
      "Hey! How's your day going?",
      "Just thinking about you 😊",
      "What are you up to?",
      "Hope you're having a good day!",
      "Wanna hang out later?",
      "Did you see what happened today?",
      "I'm so bored... entertain me! 😄",
      "Missing our conversations",
      "How's life treating you?"
    ];
    
    const message = randomMessages[Math.floor(Math.random() * randomMessages.length)];
    
    if (!npc.conversationHistory) {
      npc.conversationHistory = [];
    }
    
    npc.conversationHistory.push({
      sender: 'npc',
      message: message,
      timestamp: Date.now()
    });
    
    npc.unreadMessages = (npc.unreadMessages || 0) + 1;
    npc.lastMessage = message;
    
    // Emit notification event
    this.gameStateManager.emit('phoneNotification', {
      type: 'message',
      from: npc.name,
      preview: message
    });
  }
  
  // === EVENT HANDLERS ===
  
  /**
   * Handle NPC updates
   */
  onNPCUpdated(data) {
    // Update phone interface if needed
    if (this.isOpen && this.currentConversation && data.npc.id === this.currentConversation.id) {
      this.updateConversationDisplay();
    }
  }
  
  /**
   * Handle new day events
   */
  onNewDay(data) {
    // Clear unread messages for inactive conversations
    const npcs = this.npcSystem.npcs || [];
    npcs.forEach(npc => {
      if (npc.hasPhoneNumber && Math.random() < 0.3) {
        npc.unreadMessages = 0; // Some NPCs start fresh each day
      }
    });
    
    console.log(`📱 Phone system updated for new day: ${data.date}`);
  }
  
  // === GLOBAL FUNCTIONS ===
  
  /**
   * Get all functions that should be globally accessible
   */
  getGlobalFunctions() {
    return {
      // Core phone functions
      togglePhone: this.togglePhone.bind(this),
      openPhoneApp: this.openPhoneApp.bind(this),
      goBackToHome: this.goBackToHome.bind(this),
      
      // Messaging
      openConversation: this.openConversation.bind(this),
      sendPhoneMessage: this.sendPhoneMessage.bind(this),
      sendPhoneImage: this.sendPhoneImage.bind(this),
      
      // Contacts
      openContactProfile: this.openContactProfile.bind(this),
      editContactInfo: this.editContactInfo.bind(this),
      
      // Gallery
      viewImage: this.viewImage.bind(this),
      addImageToGallery: this.addImageToGallery.bind(this),
      
      // Camera
      takePhoto: this.takePhoto.bind(this),
      
      // Calculator
      calculatorNumber: this.calculatorNumber.bind(this),
      calculatorOperator: this.calculatorOperator.bind(this),
      calculatorEquals: this.calculatorEquals.bind(this),
      calculatorClear: this.calculatorClear.bind(this),
      calculatorClearEntry: this.calculatorClearEntry.bind(this),
      calculatorDecimal: this.calculatorDecimal.bind(this),
      calculatorPercent: this.calculatorPercent.bind(this),
      
      // Calendar
      changeCalendarMonth: this.changeCalendarMonth.bind(this),
      selectCalendarDay: this.selectCalendarDay.bind(this),
      
      // Utility
      formatTimeAgo: this.formatTimeAgo.bind(this),
      getCurrentTime: this.getCurrentTime.bind(this),
      getCurrentDate: this.getCurrentDate.bind(this),
      getCurrentDayOfWeek: this.getCurrentDayOfWeek.bind(this)
    };
  }
  
  /**
   * Get debug information
   */
  getDebugInfo() {
    const npcs = this.npcSystem.npcs || [];
    return {
      isOpen: this.isOpen,
      currentApp: this.currentApp,
      currentConversation: this.currentConversation ? this.currentConversation.name : null,
      totalContacts: npcs.filter(p => p.hasPhoneNumber).length,
      unreadMessages: npcs.filter(p => p.hasPhoneNumber && p.unreadMessages > 0).length,
      galleryImages: this.playerImages.length
    };
  }
  
  /**
   * Get save data
   */
  getSaveData() {
    return {
      playerImages: this.playerImages,
      calculatorState: {
        display: this.calculatorDisplay,
        operator: this.calculatorOperator,
        previous: this.calculatorPrevious,
        waitingForOperand: this.calculatorWaitingForOperand
      }
    };
  }
  
  /**
   * Load save data
   */
  loadSaveData(data) {
    if (data.playerImages) {
      this.playerImages = data.playerImages;
    }
    
    if (data.calculatorState) {
      this.calculatorDisplay = data.calculatorState.display || '0';
      this.calculatorOperator = data.calculatorState.operator || null;
      this.calculatorPrevious = data.calculatorState.previous || null;
      this.calculatorWaitingForOperand = data.calculatorState.waitingForOperand || false;
    }
    
    console.log("📱 PhoneSystem data loaded");
  }
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PhoneSystem;
} else {
  window.PhoneSystem = PhoneSystem;
}
