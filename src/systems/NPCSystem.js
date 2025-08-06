/**
 * NPCSystem - Comprehensive NPC management and interaction system
 * Handles character generation, AI conversations, relationships, dating, and photo sharing
 */

class NPCSystem {
  constructor(gameStateManager, player, timeSystem) {
    this.gameStateManager = gameStateManager;
    this.player = player;
    this.timeSystem = timeSystem;
    
    // NPC management
    this.npcs = [];
    this.currentNPC = null;
    this.conversationHistory = new Map(); // Store conversation history per NPC
    
    // AI and messaging
    this.messageIntents = {
      photo: ['photo', 'picture', 'pic', 'selfie', 'image', 'show me', 'send me'],
      contact: ['number', 'phone', 'contact', 'call', 'text'],
      date: ['date', 'hang out', 'meet up', 'dinner', 'coffee'],
      intimate: ['love', 'kiss', 'hug', 'intimate', 'romantic']
    };
    
    this.init();
  }
  
  init() {
    console.log("👥 NPCSystem initialized");
    
    // Set up event listeners
    this.gameStateManager.on('locationChange', this.onLocationChange.bind(this));
    this.gameStateManager.on('newDay', this.onNewDay.bind(this));
  }
  
  // === NPC MANAGEMENT ===
  
  /**
   * Add an NPC to the system
   */
  addNPC(npcData) {
    const npc = {
      id: npcData.id || Date.now(),
      name: npcData.name,
      gender: npcData.gender,
      age: npcData.age,
      job: npcData.job,
      personality: npcData.personality || [],
      interests: npcData.interests || [],
      location: npcData.location || 'City',
      
      // Relationship data
      friendshipScore: npcData.friendshipScore || 0,
      romanceScore: npcData.romanceScore || 0,
      relationshipStatus: npcData.relationshipStatus || 'stranger',
      mood: npcData.mood || 'neutral',
      
      // Appearance and profile
      imageUrl: npcData.imageUrl || null,
      physicalDescription: npcData.physicalDescription || null,
      background: npcData.background || null,
      
      // Conversation tracking
      conversationHistory: [],
      lastInteraction: null,
      
      // Photo and content
      photoGallery: [],
      tags: npcData.tags || [],
      
      // Generation flags
      enhanced: false,
      imageGenerated: false
    };
    
    this.npcs.push(npc);
    this.conversationHistory.set(npc.id, []);
    
    return npc;
  }
  
  /**
   * Find NPC by ID
   */
  getNPCById(npcId) {
    return this.npcs.find(npc => npc.id === npcId);
  }
  
  /**
   * Get NPCs at specific location
   */
  getNPCsAtLocation(location) {
    return this.npcs.filter(npc => npc.location === location);
  }
  
  /**
   * Update NPC data
   */
  updateNPC(npcId, updates) {
    const npc = this.getNPCById(npcId);
    if (npc) {
      Object.assign(npc, updates);
      
      // Emit update event
      this.gameStateManager.emit('npcUpdated', { npc, updates });
    }
  }
  
  // === IMAGE GENERATION ===
  
  /**
   * Generate image for an NPC
   */
  async generateNPCImage(npc) {
    if (npc.imageUrl) return npc.imageUrl;
    
    const prompt = npc.physicalDescription ? 
      `Portrait photo of a ${npc.gender}, ${npc.physicalDescription}` :
      `Headshot portrait of a ${npc.gender} named ${npc.name}, who works as a ${npc.job} and is ${npc.personality ? npc.personality.join(', ') : 'friendly'}`;
    
    try {
      if (window.showLoading) {
        showLoading(`Generating image for ${npc.name}...`);
      }
      
      if (window.generateImage) {
        npc.imageUrl = await generateImage(prompt);
        npc.imageGenerated = true;
        
        // Add to photo gallery
        this.addToGallery(npc, npc.imageUrl, 'Profile Photo', 'profile');
        
        // Update UI if this NPC is currently being viewed
        this.refreshNPCImageInUI(npc);
      }
      
      if (window.hideLoading) {
        hideLoading();
      }
      
      return npc.imageUrl;
    } catch (error) {
      console.error(`Failed to generate image for NPC ${npc.name}:`, error);
      if (window.hideLoading) {
        hideLoading();
      }
      return null;
    }
  }
  
  /**
   * Generate NPC image in background
   */
  async generateNPCImageBackground(npc) {
    if (!npc || npc.imageUrl) return npc.imageUrl;
    
    try {
      console.log(`Generating image for ${npc.name}...`);
      await this.generateNPCImage(npc);
      console.log(`Image generated for ${npc.name}`);
      return npc.imageUrl;
    } catch (error) {
      console.error(`Failed to generate background image for NPC ${npc.name}:`, error);
      return null;
    }
  }
  
  /**
   * Refresh NPC image in current UI
   */
  refreshNPCImageInUI(npc) {
    // Update profile avatars if this NPC is currently being viewed
    const avatars = document.querySelectorAll('.profile-avatar, .npc-avatar, .contact-avatar');
    avatars.forEach(avatar => {
      if (avatar.dataset.npcId === npc.id.toString()) {
        avatar.style.backgroundImage = `url('${npc.imageUrl}')`;
        avatar.style.backgroundColor = '';
        avatar.innerHTML = '';
      }
    });
  }
  
  // === CONVERSATION SYSTEM ===
  
  /**
   * Generate AI response for NPC
   */
  async generateNPCResponse(npc, playerMessage, interactionType = 'conversation') {
    // Detect special intents in player message
    const messageIntent = await this.detectMessageIntent(playerMessage);
    
    // Only handle special requests if confidence is high enough
    if (messageIntent.requestType === 'photo' && messageIntent.confidence > 0.6) {
      return await this.handlePhotoRequest(npc, playerMessage, messageIntent);
    } else if (messageIntent.requestType === 'contact' && messageIntent.confidence > 0.7) {
      return await this.handleContactRequest(npc, playerMessage, messageIntent);
    }
    
    // Build enhanced conversation context
    const enhancedContext = this.buildEnhancedNPCContext(npc, playerMessage);
    
    const prompt = `
You are ${npc.name}, engaged in natural conversation. Here's your complete context:

ABOUT YOU:
${enhancedContext.personalitySection}

ABOUT THE PERSON YOU'RE TALKING TO:
${enhancedContext.playerContext}

CONVERSATION HISTORY:
${enhancedContext.conversationHistory}

CURRENT SITUATION:
- Location: ${enhancedContext.currentLocation}
- Relationship status with this person: ${npc.relationshipStatus.replace('_', ' ')}
- Your current mood: ${npc.mood}
- Time of conversation: ${this.timeSystem ? this.timeSystem.getCurrentGameTime() : 'afternoon'}

The person just said: "${playerMessage}"

RESPONSE GUIDELINES:
- Respond naturally as ${npc.name} with your unique speech patterns
- Reference conversation history when it makes sense
- Don't unnecessarily mention your job or interests unless contextually relevant
- Keep responses conversational (1-3 sentences typically)
- Show personality through word choice and tone, not constant self-reference
- React authentically to what was said

Respond as ${npc.name}:
`;

    try {
      const npcThinkingMessages = [
        "Considering their words",
        "Processing the conversation",
        "Thinking of a response",
        "Reflecting on the question",
        "Choosing what to say",
        "Gathering their thoughts"
      ];
      
      if (typeof showLoadingCycling === 'function') {
        showLoadingCycling(npcThinkingMessages, 1000);
      }
      
      const response = await window.generateText(prompt);
      
      // Add both messages to conversation history with enhanced metadata
      npc.conversationHistory = npc.conversationHistory || [];
      npc.conversationHistory.push({
        sender: "player",
        message: playerMessage,
        timestamp: new Date(),
        intent: messageIntent,
        playerMood: this.determinePlayerMood(playerMessage),
        contextualInfo: this.extractContextualInfo(playerMessage)
      });
      npc.conversationHistory.push({
        sender: "npc",
        message: response.trim(),
        timestamp: new Date(),
        npcMood: npc.mood,
        topicReferences: this.extractTopicReferences(response.trim())
      });
      
      // Analyze conversation for memory updates
      this.analyzeConversationForMemory(npc, playerMessage, response.trim());
      
      // Keep conversation history manageable but preserve important context
      if (npc.conversationHistory.length > 25) {
        npc.conversationHistory = npc.conversationHistory.slice(-25);
      }
      
      if (typeof hideLoading === 'function') {
        hideLoading();
      }
      return response.trim();
    } catch (error) {
      console.error("Failed to generate NPC response:", error);
      if (typeof hideLoading === 'function') {
        hideLoading();
      }
      return "Sorry, I'm having trouble thinking of what to say right now.";
    }
  }
  
  /**
   * Generate fallback response when AI is not available
   */
  generateFallbackResponse(npc, playerMessage) {
    const responses = [
      `That's interesting! What made you think of that?`,
      `I can see why you'd say that. Tell me more.`,
      `${playerMessage}... that reminds me of something.`,
      `Hmm, I hadn't thought about it that way before.`,
      `You always have such unique perspectives!`
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  /**
   * Determine relationship level based on scores
   */
  determineRelationshipLevel(npc) {
    const friendship = npc.friendshipScore || 0;
    const romance = npc.romanceScore || 0;
    
    if (romance >= 50) return 'romantic';
    if (friendship >= 60) return 'close_friend';
    if (friendship >= 20) return 'friend';
    if (friendship >= 5) return 'acquaintance';
    return 'stranger';
  }
  
  /**
   * Add photo to conversation history and interface
   */
  addPhotoToConversation(npc, photoUrl, responseText, explicitness) {
    if (!photoUrl) return;
    
    // Add to conversation history
    npc.conversationHistory = npc.conversationHistory || [];
    npc.conversationHistory.push({
      sender: "npc",
      message: responseText,
      timestamp: new Date(),
      type: "photo",
      photoUrl: photoUrl,
      explicitness: explicitness
    });
    
    // Add to chat interface
    this.addPhotoMessageToChat(npc.name, responseText, photoUrl, false, explicitness);
  }
  
  /**
   * Add photo message to chat interface
   */
  addPhotoMessageToChat(senderName, message, photoUrl, isPlayer = false, explicitness = 'sfw') {
    // Try both chat interface types
    const chatHistory = document.getElementById('chatHistory');
    const chatMessages = document.getElementById('chatMessages');
    
    const container = chatMessages || chatHistory;
    if (!container) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isPlayer ? 'player-message' : 'npc-message'}`;
    
    // Add blur filter for NSFW content
    const blurClass = explicitness === 'nsfw' ? 'nsfw-content' : '';
    
    messageDiv.innerHTML = `
      <div class="message-header">
        <strong>${senderName}</strong>
        <span class="message-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
      </div>
      <div class="message-content">
        <p>${message}</p>
        <img src="${photoUrl}" alt="Photo from ${senderName}" class="chat-photo ${blurClass}" 
             onclick="this.classList.toggle('revealed')" 
             style="max-width: 200px; max-height: 200px; border-radius: 8px; cursor: pointer;">
      </div>
    `;
    
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
  }
  
  /**
   * Detect message intent using sophisticated pattern analysis
   */
  async detectMessageIntent(message) {
    const lowerMessage = message.toLowerCase();
    
    // Photo/image request patterns
    const photoPatterns = [
      /send me a photo|send me a picture|send me a pic/i,
      /can i see a photo|can i see a picture|can i see a pic/i,
      /show me what you look like|show me a photo|show me a picture/i,
      /nude|naked|nsfw|sexy photo|sexy picture/i,
      /selfie|take a selfie/i
    ];
    
    // More specific contact request patterns - must be direct requests
    const contactPatterns = [
      /can i get your number|can i have your number|what's your number/i,
      /give me your number|share your number/i,
      /can we exchange numbers|want to exchange numbers/i,
      /can i text you|can i call you|can we text/i,
      /how can i contact you|how do i reach you/i,
      /what's your contact info|can i get your contact/i
    ];
    
    // Date/meetup request patterns
    const datePatterns = [
      /want to go on a date|would you like to go out|want to hang out/i,
      /dinner together|coffee together|movie together/i,
      /meet up sometime|get together sometime/i
    ];
    
    let requestType = 'conversation';
    let urgency = 'low';
    let explicitness = 'sfw';
    
    // Check for photo requests - must be direct requests
    if (photoPatterns.some(pattern => pattern.test(message))) {
      requestType = 'photo';
      if (/nude|naked|nsfw|sexy/i.test(message)) {
        explicitness = 'nsfw';
        urgency = 'high';
      } else if (/selfie|cute|beautiful|pretty/i.test(message)) {
        urgency = 'medium';
      }
    }
    
    // Check for contact requests - must be direct and specific
    else if (contactPatterns.some(pattern => pattern.test(message))) {
      // Additional check: make sure it's actually asking for contact info
      // and not just mentioning contact in passing
      const isDirectRequest = /\b(can|could|may|might|would|will)\s+.*(number|contact|text|call)/i.test(message) ||
                             /\b(what|give|share|exchange)\s+.*(number|contact)/i.test(message) ||
                             /\bhow\s+.*(contact|reach|text|call)/i.test(message);
      
      if (isDirectRequest) {
        requestType = 'contact';
        urgency = 'medium';
      }
    }
    
    // Check for date requests
    else if (datePatterns.some(pattern => pattern.test(message))) {
      requestType = 'date';
      urgency = 'medium';
    }
    
    return {
      requestType,
      urgency,
      explicitness,
      originalMessage: message,
      confidence: this.calculateConfidenceAdvanced(message, requestType),
      debug: {
        photoPatterns: photoPatterns.map(p => p.test(message)),
        contactPatterns: contactPatterns.map(p => p.test(message)),
        datePatterns: datePatterns.map(p => p.test(message)),
        lowerMessage: lowerMessage
      }
    };
  }
  
  /**
   * Calculate confidence score for message intent (advanced version)
   */
  calculateConfidenceAdvanced(message, requestType) {
    const patterns = {
      photo: /send me a photo|send me a picture|show me what you look like|take a selfie|nude|naked/gi,
      contact: /can i get your number|what's your number|can we exchange numbers|can i text you|how can i contact you/gi,
      date: /want to go on a date|would you like to go out|want to hang out|dinner together|meet up sometime/gi,
      conversation: /.*/gi
    };
    
    const matches = (message.match(patterns[requestType]) || []).length;
    
    // Higher confidence for more specific patterns
    if (requestType === 'contact' || requestType === 'photo') {
      return Math.min(1.0, matches * 0.5 + 0.3); // Start at 30%, add 50% per match
    } else if (requestType === 'date') {
      return Math.min(1.0, matches * 0.4 + 0.2);
    }
    
    return Math.min(1.0, matches * 0.1 + 0.1);
  }

  /**
   * Calculate confidence score for message intent (legacy version for compatibility)
   */
  calculateConfidence(message, keywords) {
    const lowerMessage = message.toLowerCase();
    let score = 0;
    let wordCount = message.split(' ').length;
    
    for (const keyword of keywords) {
      if (lowerMessage.includes(keyword)) {
        // Base score for keyword match
        score += 0.3;
        
        // Bonus for exact word match (not just substring)
        const regex = new RegExp(`\\b${keyword}\\b`, 'i');
        if (regex.test(message)) {
          score += 0.2;
        }
      }
    }
    
    // Normalize by message length (shorter messages with keywords are more confident)
    return Math.min(1.0, score * (10 / wordCount));
  }
  
  /**
   * Build enhanced context for NPC conversation
   */
  buildEnhancedNPCContext(npc, playerMessage) {
    // Ensure NPC has enhanced memory system
    this.enhanceNPCMemorySystem(npc);
    
    // Get recent conversation history
    const conversationHistory = this.conversationHistory.get(npc.id) || [];
    const recentHistory = conversationHistory.slice(-12); // Last 12 messages
    
    // Format conversation history with timestamps
    let historyText = "No previous conversation.";
    if (recentHistory.length > 0) {
      historyText = recentHistory.map(msg => {
        const timeAgo = Math.round((Date.now() - msg.timestamp) / (1000 * 60));
        const timeStr = timeAgo < 1 ? 'just now' : `${timeAgo}m ago`;
        return `${msg.sender} (${timeStr}): ${msg.message}`;
      }).join('\n');
      
      // Add conversation mood context
      const playerMessages = recentHistory.filter(msg => msg.sender === this.player.name);
      if (playerMessages.length > 0) {
        const recentPlayerMood = playerMessages[playerMessages.length - 1].playerMood || 'neutral';
        historyText += `\n\n[Recent conversation mood: ${recentPlayerMood}]`;
      }
    }
    
    // Build enhanced personality section with speech patterns
    const speechPatterns = npc.speechPattern;
    const personalitySection = `
Name: ${npc.name}
Occupation: ${npc.job}
Personality Traits: ${npc.personality.join(', ')}
Interests & Hobbies: ${npc.interests.join(', ')}
Background: ${npc.background || 'Standard background'}

SPEECH STYLE: 
- Formality: ${speechPatterns.formalityLevel} 
- Emotion level: ${speechPatterns.emotionLevel}
- Verbosity: ${speechPatterns.verbosity}
- Humor frequency: ${speechPatterns.humor}
- Directness: ${speechPatterns.directness}
- Supportiveness: ${speechPatterns.supportiveness}

IMPORTANT: You naturally embody these traits through your speech patterns and responses. Don't constantly reference your job or interests unless the conversation specifically calls for it. Speak like a real person who happens to have these qualities, not like you're reading from a character sheet.
`;
    
    // Build enhanced player context with memory insights
    const memoryContext = this.buildMemoryContext(npc);
    const playerContext = `
BASIC INFO:
Name: ${this.player.name}
Age: ${this.player.age}
Gender: ${this.player.gender}
Physical Description: Height: ${this.player.appearance.height}, Build: ${this.player.appearance.build}, Hair: ${this.player.appearance.hairColor}, Eyes: ${this.player.appearance.eyeColor}, Skin: ${this.player.appearance.skinTone}
Style: ${this.player.appearance.style}
Background: ${this.player.background}
Current Traits: ${this.player.traits.join(', ') || 'None observed yet'}

${memoryContext}

RELATIONSHIP AWARENESS:
You ${npc.contextAwareness.knowsPlayerName ? 'know their name is ' + this.player.name : 'may not know their name yet'}.
You've been talking for ${Math.floor(conversationHistory.length / 2)} exchanges.
Current relationship level: ${npc.relationshipStatus.replace('_', ' ')}
`;
    
    return {
      personalitySection,
      playerContext,
      conversationHistory: historyText,
      currentLocation: this.gameStateManager.getState('currentLocation') || 'somewhere'
    };
  }
  
  /**
   * Get speech pattern for NPC based on personality
   */
  getSpeechPattern(npc, patternType) {
    // This could be enhanced with more sophisticated personality analysis
    const personality = npc.personality || [];
    
    switch (patternType) {
      case 'formality':
        return personality.includes('professional') || personality.includes('serious') ? 'formal' : 'casual';
      case 'emotion':
        return personality.includes('passionate') || personality.includes('dramatic') ? 'high' : 'moderate';
      case 'verbosity':
        return personality.includes('chatty') || personality.includes('verbose') ? 'high' : 'moderate';
      case 'humor':
        return personality.includes('funny') || personality.includes('witty') ? 'frequent' : 'occasional';
      case 'directness':
        return personality.includes('blunt') || personality.includes('direct') ? 'very direct' : 'diplomatic';
      case 'supportiveness':
        return personality.includes('caring') || personality.includes('supportive') ? 'very supportive' : 'neutral';
      default:
        return 'moderate';
    }
  }
  
  // === ENHANCED MEMORY SYSTEM ===
  
  /**
   * Initialize enhanced memory system for NPC
   */
  enhanceNPCMemorySystem(npc) {
    if (!npc.enhancedMemory) {
      npc.enhancedMemory = {
        personalityInsights: [],
        topicPreferences: {},
        emotionalHistory: [],
        importantEvents: [],
        relationshipMilestones: [],
        conversationPatterns: {},
        physicalDetails: {},
        lastConversationTopics: []
      };
    }
    
    if (!npc.speechPattern) {
      npc.speechPattern = this.generateSpeechPattern(npc.personality, npc.background);
    }
    
    if (!npc.contextAwareness) {
      npc.contextAwareness = {
        knowsPlayerName: false,
        knowsPlayerAge: false,
        knowsPlayerJob: false,
        remembersFirstMeeting: true,
        relationshipAwareness: 'stranger'
      };
    }
  }
  
  /**
   * Generate speech pattern based on personality
   */
  generateSpeechPattern(personality, background) {
    let patterns = {
      formalityLevel: 'medium',
      emotionLevel: 'medium',
      verbosity: 'medium',
      humor: 'occasional',
      directness: 'medium',
      supportiveness: 'medium'
    };
    
    // Adjust based on personality
    if (personality.includes('shy') || personality.includes('reserved')) {
      patterns.verbosity = 'brief';
      patterns.directness = 'indirect';
    }
    
    if (personality.includes('outgoing') || personality.includes('social')) {
      patterns.verbosity = 'verbose';
      patterns.emotionLevel = 'high';
    }
    
    if (personality.includes('funny') || personality.includes('playful')) {
      patterns.humor = 'frequent';
    }
    
    if (personality.includes('serious') || personality.includes('professional')) {
      patterns.formalityLevel = 'high';
      patterns.humor = 'rare';
    }
    
    if (personality.includes('caring') || personality.includes('empathetic')) {
      patterns.supportiveness = 'high';
      patterns.emotionLevel = 'high';
    }
    
    if (personality.includes('confident') || personality.includes('bold')) {
      patterns.directness = 'direct';
    }
    
    return patterns;
  }
  
  /**
   * Analyze conversation for memory updates
   */
  analyzeConversationForMemory(npc, playerMessage, npcResponse) {
    this.enhanceNPCMemorySystem(npc);
    
    const analysis = {
      playerMood: this.determinePlayerMood(playerMessage),
      topics: this.extractContextualInfo(playerMessage),
      emotionalTone: this.analyzeEmotionalTone(playerMessage),
      personalInfo: this.extractPersonalInfo(playerMessage),
      relationshipCues: this.extractRelationshipCues(playerMessage, npcResponse)
    };
    
    this.updateNPCMemory(npc, analysis, playerMessage, npcResponse);
    return analysis;
  }
  
  /**
   * Extract personal information from player message
   */
  extractPersonalInfo(message) {
    const info = {};
    
    const namePattern = /my name is (\w+)|i'm (\w+)|call me (\w+)/i;
    const nameMatch = message.match(namePattern);
    if (nameMatch) {
      info.name = nameMatch[1] || nameMatch[2] || nameMatch[3];
    }
    
    const agePattern = /i'm (\d+)|i am (\d+)|(\d+) years old/i;
    const ageMatch = message.match(agePattern);
    if (ageMatch) {
      info.age = parseInt(ageMatch[1] || ageMatch[2] || ageMatch[3]);
    }
    
    const jobPattern = /i work as|i'm a|i am a|my job is|i do (.+?) for/i;
    const jobMatch = message.match(jobPattern);
    if (jobMatch) {
      info.job = jobMatch[1];
    }
    
    const relationshipPattern = /i'm (single|married|dating|in a relationship)/i;
    const relationshipMatch = message.match(relationshipPattern);
    if (relationshipMatch) {
      info.relationshipStatus = relationshipMatch[1];
    }
    
    return info;
  }
  
  /**
   * Analyze emotional tone of message
   */
  analyzeEmotionalTone(message) {
    let tone = { emotion: 'neutral', intensity: 0.5 };
    
    if (/love|amazing|awesome|fantastic|wonderful|excited|happy|great|perfect/i.test(message)) {
      tone.emotion = 'positive';
      tone.intensity = 0.8;
    } else if (/good|nice|cool|okay|alright|fine/i.test(message)) {
      tone.emotion = 'positive';
      tone.intensity = 0.6;
    }
    
    if (/hate|terrible|awful|horrible|angry|frustrated|upset|sad|depressed/i.test(message)) {
      tone.emotion = 'negative';
      tone.intensity = 0.8;
    } else if (/bad|not good|disappointed|annoyed|worried/i.test(message)) {
      tone.emotion = 'negative';
      tone.intensity = 0.6;
    }
    
    if (/!{2,}|wow|omg|amazing|incredible/i.test(message)) {
      tone.intensity = Math.min(1.0, tone.intensity + 0.3);
    }
    
    if (/\?+/.test(message)) {
      tone.curiosity = true;
    }
    
    return tone;
  }
  
  /**
   * Extract contextual information from message
   */
  extractContextualInfo(message) {
    const topics = [];
    
    const topicPatterns = {
      work: /work|job|career|office|business/i,
      hobby: /hobby|interest|like|enjoy|love|passion/i,
      food: /food|eat|cooking|restaurant|dinner|lunch/i,
      music: /music|song|band|artist|concert/i,
      movies: /movie|film|tv|show|watch/i,
      sports: /sport|game|team|play|exercise/i,
      travel: /travel|trip|vacation|visit|country/i
    };
    
    for (const [topic, pattern] of Object.entries(topicPatterns)) {
      if (pattern.test(message)) {
        topics.push(topic);
      }
    }
    
    return topics;
  }
  
  /**
   * Extract relationship cues from conversation
   */
  extractRelationshipCues(playerMessage, npcResponse) {
    const cues = {
      flirtation: 0,
      friendship: 0,
      intimacy: 0,
      conflict: 0,
      interest: 0
    };
    
    const lowerPlayer = playerMessage.toLowerCase();
    
    if (/cute|beautiful|hot|sexy|attractive|gorgeous/i.test(playerMessage)) cues.flirtation += 0.3;
    if (/wink|😉|😘|💕|❤️|😍/i.test(playerMessage)) cues.flirtation += 0.2;
    
    if (/friend|buddy|pal|hang out|spend time/i.test(playerMessage)) cues.friendship += 0.3;
    if (/help|support|care|worried/i.test(playerMessage)) cues.friendship += 0.2;
    
    if (/tell me|what do you|how do you|why do you/i.test(playerMessage)) cues.interest += 0.2;
    if (/interesting|fascinating|cool|wow/i.test(playerMessage)) cues.interest += 0.1;
    
    if (/wrong|stupid|don't like|annoying|whatever/i.test(playerMessage)) cues.conflict += 0.3;
    
    return cues;
  }
  
  /**
   * Update NPC memory with conversation analysis
   */
  updateNPCMemory(npc, analysis, playerMessage, npcResponse) {
    const memory = npc.enhancedMemory;
    const timestamp = new Date();
    
    // Update personal information
    if (analysis.personalInfo.name && !memory.knowsPlayerName) {
      memory.personalInfo = memory.personalInfo || {};
      memory.personalInfo.name = analysis.personalInfo.name;
      npc.contextAwareness.knowsPlayerName = true;
    }
    
    // Update topic preferences
    analysis.topics.forEach(topic => {
      if (!memory.topicPreferences[topic]) {
        memory.topicPreferences[topic] = { mentions: 0, positive: 0, negative: 0 };
      }
      memory.topicPreferences[topic].mentions++;
      
      if (analysis.emotionalTone.emotion === 'positive') {
        memory.topicPreferences[topic].positive++;
      } else if (analysis.emotionalTone.emotion === 'negative') {
        memory.topicPreferences[topic].negative++;
      }
    });
    
    // Store emotional moments
    if (analysis.emotionalTone.intensity > 0.7) {
      memory.emotionalHistory.push({
        timestamp,
        message: playerMessage,
        emotion: analysis.emotionalTone.emotion,
        intensity: analysis.emotionalTone.intensity,
        context: analysis.topics
      });
      
      if (memory.emotionalHistory.length > 10) {
        memory.emotionalHistory = memory.emotionalHistory.slice(-10);
      }
    }
    
    // Update relationship cues
    Object.keys(analysis.relationshipCues).forEach(cueType => {
      if (!memory.relationshipCues) memory.relationshipCues = {};
      if (!memory.relationshipCues[cueType]) memory.relationshipCues[cueType] = 0;
      memory.relationshipCues[cueType] += analysis.relationshipCues[cueType];
    });
    
    // Update conversation patterns
    const messageLength = playerMessage.split(' ').length;
    if (!memory.conversationPatterns.averageMessageLength) {
      memory.conversationPatterns.averageMessageLength = messageLength;
      memory.conversationPatterns.messageCount = 1;
    } else {
      const count = memory.conversationPatterns.messageCount;
      memory.conversationPatterns.averageMessageLength = 
        (memory.conversationPatterns.averageMessageLength * count + messageLength) / (count + 1);
      memory.conversationPatterns.messageCount++;
    }
    
    // Update recent topics
    memory.lastConversationTopics = analysis.topics.concat(memory.lastConversationTopics).slice(0, 8);
  }
  
  /**
   * Build comprehensive memory context for AI prompt
   */
  buildMemoryContext(npc) {
    this.enhanceNPCMemorySystem(npc);
    const memory = npc.enhancedMemory;
    
    let memoryContext = "";
    
    // Personal information about player
    if (memory.personalInfo && Object.keys(memory.personalInfo).length > 0) {
      memoryContext += "\nWhat you remember about them:\n";
      Object.entries(memory.personalInfo).forEach(([key, value]) => {
        memoryContext += `- ${key}: ${value}\n`;
      });
    }
    
    // Topic preferences
    const topTopics = Object.entries(memory.topicPreferences || {})
      .sort((a, b) => b[1].mentions - a[1].mentions)
      .slice(0, 5);
    
    if (topTopics.length > 0) {
      memoryContext += "\nTheir interests based on previous conversations:\n";
      topTopics.forEach(([topic, data]) => {
        const sentiment = data.positive > data.negative ? "enjoys" : 
                         data.negative > data.positive ? "dislikes" : "discusses";
        memoryContext += `- ${sentiment} talking about ${topic} (mentioned ${data.mentions} times)\n`;
      });
    }
    
    // Emotional history
    if (memory.emotionalHistory && memory.emotionalHistory.length > 0) {
      const recentEmotions = memory.emotionalHistory.slice(-3);
      memoryContext += "\nRecent emotional moments you remember:\n";
      recentEmotions.forEach(emotion => {
        memoryContext += `- They seemed ${emotion.emotion} when discussing ${emotion.context.join(', ')}\n`;
      });
    }
    
    // Relationship insights
    if (memory.relationshipCues) {
      const cues = memory.relationshipCues;
      memoryContext += "\nRelationship dynamics you've noticed:\n";
      if (cues.flirtation > 0.5) memoryContext += "- They seem to flirt with you\n";
      if (cues.friendship > 0.5) memoryContext += "- They appear interested in friendship\n";
      if (cues.interest > 0.5) memoryContext += "- They show genuine interest in you\n";
      if (cues.conflict > 0.3) memoryContext += "- There have been some tense moments\n";
    }
    
    return memoryContext;
  }
  
  /**
   * Determine player mood from message
   */
  determinePlayerMood(message) {
    if (/!+|excited|amazing|awesome|great/i.test(message)) return 'excited';
    if (/\?+|curious|wonder|think/i.test(message)) return 'curious';
    if (/sad|upset|down|bad/i.test(message.toLowerCase())) return 'sad';
    if (/angry|mad|annoyed|frustrated/i.test(message.toLowerCase())) return 'angry';
    if (/happy|good|nice|pleasant/i.test(message.toLowerCase())) return 'happy';
    return 'neutral';
  }
  
  // === CONVERSATION HISTORY ===
  
  /**
   * Add message to conversation history with enhanced metadata
   */
  addToConversationHistory(npc, playerMessage, npcResponse) {
    // Analyze conversation for memory insights
    this.analyzeConversationForMemory(npc, playerMessage, npcResponse);
    
    const history = this.conversationHistory.get(npc.id) || [];
    
    // Add player message with metadata
    history.push({
      sender: this.player.name,
      message: playerMessage,
      timestamp: Date.now(),
      playerMood: this.determinePlayerMood(playerMessage),
      contextualInfo: this.extractContextualInfo(playerMessage)
    });
    
    // Add NPC response with metadata
    history.push({
      sender: npc.name,
      message: npcResponse,
      timestamp: Date.now(),
      npcMood: npc.mood,
      topicReferences: this.extractTopicReferences(npcResponse)
    });
    
    // Keep only last 25 messages for memory efficiency
    if (history.length > 25) {
      history.splice(0, history.length - 25);
    }
    
    this.conversationHistory.set(npc.id, history);
    
    // Update NPC's conversation history for save data (shorter version)
    npc.conversationHistory = history.slice(-10);
  }
  
  /**
   * Extract topic references from NPC response
   */
  extractTopicReferences(response) {
    const topics = [];
    
    if (/work|job|career/i.test(response)) topics.push('work');
    if (/hobby|interest|enjoy/i.test(response)) topics.push('interests');
    if (/food|cooking|eat/i.test(response)) topics.push('food');
    if (/music|song/i.test(response)) topics.push('music');
    
    return topics;
  }
  
  /**
   * Get conversation history for NPC
   */
  getConversationHistory(npcId) {
    return this.conversationHistory.get(npcId) || [];
  }
  
  // === RELATIONSHIP MANAGEMENT ===
  
  /**
   * Update relationship based on message content
   */
  updateRelationshipFromMessage(npc, playerMessage) {
    // Simple relationship update logic
    // This could be enhanced with sentiment analysis
    
    const messageLength = playerMessage.length;
    const isQuestion = playerMessage.includes('?');
    const isCompliment = /nice|good|great|amazing|wonderful|beautiful|smart|funny/i.test(playerMessage);
    const isRude = /stupid|dumb|ugly|hate|awful|terrible/i.test(playerMessage);
    
    let friendshipChange = 0;
    let romanceChange = 0;
    
    // Base interaction bonus
    friendshipChange += 1;
    
    // Length bonus (more effort = better relationship)
    if (messageLength > 50) friendshipChange += 1;
    
    // Question bonus (showing interest)
    if (isQuestion) friendshipChange += 1;
    
    // Compliment bonus
    if (isCompliment) {
      friendshipChange += 3;
      if (npc.friendshipScore > 30) {
        romanceChange += 1;
      }
    }
    
    // Rude penalty
    if (isRude) {
      friendshipChange -= 5;
      romanceChange -= 2;
    }
    
    // Apply changes
    npc.friendshipScore = Math.max(0, Math.min(100, npc.friendshipScore + friendshipChange));
    npc.romanceScore = Math.max(0, Math.min(100, npc.romanceScore + romanceChange));
    
    // Update relationship status based on scores
    this.updateRelationshipStatus(npc);
    
    // Emit relationship change event
    if (friendshipChange !== 0 || romanceChange !== 0) {
      this.gameStateManager.emit('relationshipChange', {
        npc,
        friendshipChange,
        romanceChange
      });
    }
  }
  
  /**
   * Update relationship status based on scores
   */
  updateRelationshipStatus(npc) {
    const friendship = npc.friendshipScore;
    const romance = npc.romanceScore;
    
    if (romance > 70 && friendship > 60) {
      npc.relationshipStatus = 'romantic_partner';
    } else if (romance > 40 && friendship > 40) {
      npc.relationshipStatus = 'dating';
    } else if (friendship > 70) {
      npc.relationshipStatus = 'close_friend';
    } else if (friendship > 40) {
      npc.relationshipStatus = 'friend';
    } else if (friendship > 15) {
      npc.relationshipStatus = 'acquaintance';
    } else {
      npc.relationshipStatus = 'stranger';
    }
  }
  
  // === PHOTO SYSTEM ===
  
  /**
   * Handle photo requests from player
   */
  async handlePhotoRequest(npc, playerMessage, intent) {
    const relationshipLevel = this.getRelationshipLevel(npc);
    
    // Check if NPC should send photo
    if (!this.shouldNPCSendPhoto(npc, intent, relationshipLevel)) {
      return this.generatePhotoRejection(npc, intent, relationshipLevel);
    }
    
    // Generate photo context
    const context = await this.generatePhotoContext(npc, intent, relationshipLevel);
    
    // Generate photo
    const photoUrl = await this.generateNPCPhoto(npc, context);
    
    if (photoUrl) {
      // Add to gallery
      this.addToGallery(npc, photoUrl, context.description, context.category);
      
      // Generate response
      const response = this.generatePhotoResponse(npc, intent, context);
      
      return {
        type: 'photo_response',
        message: response,
        photoUrl: photoUrl,
        context: context
      };
    } else {
      return this.generatePhotoRejection(npc, intent, 'technical_issue');
    }
  }
  
  /**
   * Check if NPC should send photo based on relationship and request type
   */
  shouldNPCSendPhoto(npc, intent, relationshipLevel) {
    const friendship = npc.friendshipScore || 0;
    const romance = npc.romanceScore || 0;
    const personality = npc.personality || [];
    
    // Base willingness factors
    let willingness = 0.3; // Base 30% chance
    
    // Relationship adjustments
    if (relationshipLevel === 'stranger') willingness -= 0.4;
    if (relationshipLevel === 'friend') willingness += 0.2;
    if (relationshipLevel === 'close_friend') willingness += 0.4;
    if (relationshipLevel === 'romantic_partner') willingness += 0.5;
    
    // Personality adjustments
    if (personality.includes('outgoing') || personality.includes('confident')) willingness += 0.3;
    if (personality.includes('shy') || personality.includes('reserved')) willingness -= 0.3;
    if (personality.includes('flirty') || personality.includes('playful')) willingness += 0.2;
    if (personality.includes('conservative') || personality.includes('serious')) willingness -= 0.2;
    
    // NSFW content handling
    if (intent.explicitness === 'nsfw') {
      willingness -= 0.6; // Much less likely for NSFW
      if (romance < 30) willingness -= 0.5; // Need significant romance
      if (friendship < 20) willingness -= 0.5; // Need decent friendship
      if (personality.includes('conservative')) willingness -= 0.8;
      if (personality.includes('flirty')) willingness += 0.3;
    }
    
    const finalWillingness = Math.max(0, Math.min(1, willingness));
    const willing = Math.random() < finalWillingness;
    
    let reason = 'general_comfort';
    if (!willing) {
      if (relationshipLevel === 'stranger') reason = 'dont_know_well';
      else if (intent.explicitness === 'nsfw' && romance < 30) reason = 'not_intimate_enough';
      else if (personality.includes('shy')) reason = 'too_shy';
      else if (personality.includes('conservative')) reason = 'not_comfortable';
      else reason = 'not_in_mood';
    }
    
    return { willing, reason, willingness: finalWillingness };
  }
  
  /**
   * Generate photo context based on request
   */
  async generatePhotoContext(npc, intent, relationshipLevel) {
    const timeOfDay = this.timeSystem ? this.timeSystem.getCurrentGameTime() : 'afternoon';
    const location = this.gameStateManager.getState('currentLocation') || 'unknown';
    
    let photoType = 'casual';
    let setting = 'indoors';
    let mood = 'friendly';
    
    if (intent.explicitness === 'nsfw') {
      photoType = 'intimate';
      setting = 'private';
      mood = 'seductive';
    } else if (/selfie|cute/i.test(intent.originalMessage)) {
      photoType = 'selfie';
      mood = 'cheerful';
    } else if (/outfit|wearing/i.test(intent.originalMessage)) {
      photoType = 'outfit';
      mood = 'confident';
    }
    
    return {
      photoType,
      setting,
      mood,
      timeOfDay,
      location,
      relationshipLevel,
      description: `${photoType} photo of ${npc.name}`
    };
  }
  
  /**
   * Generate NPC photo
   */
  async generateNPCPhoto(npc, context) {
    if (!window.generateImage) return null;
    
    try {
      let prompt = `Professional portrait photo of ${npc.physicalDescription || `a ${npc.gender}`}, `;
      
      // Add context-specific elements
      switch (context.photoType) {
        case 'selfie':
          prompt += 'taking a selfie, smiling warmly, close-up shot, ';
          break;
        case 'outfit':
          prompt += 'showing off outfit, full body shot, confident pose, ';
          break;
        case 'intimate':
          prompt += 'intimate bedroom setting, romantic lighting, ';
          break;
        default:
          prompt += 'casual portrait, natural lighting, ';
      }
      
      prompt += `${context.mood} expression, ${context.setting} setting, high quality photo, realistic`;
      
      return await generateImage(prompt);
    } catch (error) {
      console.error('Error generating NPC photo:', error);
      return null;
    }
  }
  
  /**
   * Generate photo response message
   */
  generatePhotoResponse(npc, intent, context) {
    const responses = {
      selfie: [
        "Here's a quick selfie for you! 😊",
        "Snapped this just now!",
        "Hope you like it! 📸",
        "Fresh selfie, just for you!"
      ],
      outfit: [
        "What do you think of my outfit?",
        "Wearing this today, like it?",
        "Just put this together, thoughts?",
        "Today's look! 💫"
      ],
      casual: [
        "Here's a photo of me!",
        "Hope this is what you wanted to see!",
        "There you go! 📷",
        "As requested! 😄"
      ],
      intimate: [
        "Just for you... 😏",
        "Hope you enjoy this...",
        "Something special for you 💕",
        "Since you asked so nicely..."
      ]
    };
    
    const responseArray = responses[context.photoType] || responses.casual;
    return responseArray[Math.floor(Math.random() * responseArray.length)];
  }
  
  /**
   * Generate photo rejection message
   */
  generatePhotoRejection(npc, intent, reason) {
    const rejections = {
      dont_know_well: [
        "I don't really send photos to people I just met, sorry!",
        "Maybe when we know each other better?",
        "I'm not comfortable sharing photos yet."
      ],
      not_intimate_enough: [
        "That's a bit too personal for me right now...",
        "I'm not ready for that kind of photo yet.",
        "Maybe we should get to know each other better first?"
      ],
      too_shy: [
        "I'm way too shy for photos! 😳",
        "I don't really like taking pictures of myself...",
        "Photos make me nervous, sorry!"
      ],
      not_comfortable: [
        "I'm not really comfortable with that...",
        "That's not really my thing, sorry.",
        "I'd rather not, if that's okay."
      ],
      not_in_mood: [
        "Not really in the mood for photos right now.",
        "Maybe another time?",
        "Ask me again later!"
      ]
    };
    
    const rejectArray = rejections[reason] || rejections.not_comfortable;
    return rejectArray[Math.floor(Math.random() * rejectArray.length)];
  }
  
  /**
   * Handle contact info requests
   */
  async handleContactRequest(npc, playerMessage, intent) {
    const relationshipLevel = this.getRelationshipLevel(npc);
    const friendship = npc.friendshipScore || 0;
    
    if (npc.hasPhoneNumber) {
      return "You already have my number silly! 😊";
    }
    
    // Determine willingness to share contact
    let willingness = 0.2; // Base 20%
    
    if (friendship >= 15) willingness += 0.4;
    if (friendship >= 30) willingness += 0.3;
    if (relationshipLevel >= 2) willingness += 0.2; // friend level
    if (relationshipLevel >= 3) willingness += 0.4; // close friend level
    
    // Personality factors
    const personality = npc.personality || [];
    if (personality.includes('outgoing') || personality.includes('social')) willingness += 0.3;
    if (personality.includes('shy') || personality.includes('reserved')) willingness -= 0.2;
    
    const willShare = Math.random() < willingness;
    
    if (willShare) {
      npc.hasPhoneNumber = true;
      npc.unreadMessages = 0;
      
      const positiveResponses = [
        "Sure! Let me give you my number.",
        "Of course! Here's my contact info.",
        "I'd love to stay in touch! Here's my number.",
        "Absolutely! Let's exchange numbers."
      ];
      
      return positiveResponses[Math.floor(Math.random() * positiveResponses.length)];
    } else {
      const rejections = [
        "I don't give out my number to people I just met, sorry.",
        "Maybe when we know each other better?",
        "I'm pretty private with my contact info.",
        "Let's talk a bit more first, okay?"
      ];
      
      return rejections[Math.floor(Math.random() * rejections.length)];
    }
  }
  
  /**
   * Add photo to NPC's gallery
   */
  addToGallery(npc, imageUrl, description, category = 'general') {
    if (!npc.photoGallery) {
      npc.photoGallery = [];
    }
    
    npc.photoGallery.push({
      url: imageUrl,
      description: description,
      category: category,
      timestamp: Date.now(),
      shared: true
    });
  }
  
  /**
   * Get relationship level as number (0-4)
   */
  getRelationshipLevel(npc) {
    const status = npc.relationshipStatus;
    
    switch (status) {
      case 'stranger': return 0;
      case 'acquaintance': return 1;
      case 'friend': return 2;
      case 'close_friend': return 3;
      case 'dating': return 3;
      case 'romantic_partner': return 4;
      default: return 0;
    }
  }
  
  // === EVENT HANDLERS ===
  
  /**
   * Handle location changes
   */
  onLocationChange(data) {
    // Update NPC locations or behavior based on location changes
    console.log(`NPCs responding to location change: ${data.location}`);
  }
  
  /**
   * Handle new day events
   */
  onNewDay(data) {
    // Daily NPC updates - mood changes, location migrations, etc.
    this.npcs.forEach(npc => {
      // Random mood change
      const moods = ['happy', 'neutral', 'tired', 'excited', 'busy'];
      if (Math.random() < 0.3) {
        npc.mood = moods[Math.floor(Math.random() * moods.length)];
      }
    });
    
    console.log(`NPCs updated for new day: ${data.date}`);
  }
  
  // === UI FUNCTIONS ===
  
  /**
   * Add a message to the chat interface
   */
  addMessageToChat(senderName, message, isPlayer = false) {
    const messagesContainer = document.getElementById('messagesContainer');
    if (!messagesContainer) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isPlayer ? 'player-message' : 'npc-message'}`;
    
    messageDiv.innerHTML = `
      <div class="message-header">
        <strong>${senderName}</strong>
        <span class="message-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
      </div>
      <div class="message-content">${message}</div>
    `;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
  
  /**
   * Show typing indicator
   */
  showTypingIndicator() {
    const messagesContainer = document.getElementById('messagesContainer');
    if (!messagesContainer) return;
    
    // Remove existing typing indicator
    const existingIndicator = document.getElementById('typingIndicator');
    if (existingIndicator) {
      existingIndicator.remove();
    }
    
    const typingDiv = document.createElement('div');
    typingDiv.id = 'typingIndicator';
    typingDiv.className = 'message npc-message typing';
    typingDiv.innerHTML = `
      <div class="message-content">
        <div class="typing-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    `;
    
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
  
  /**
   * Hide typing indicator
   */
  hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }
  
  /**
   * Generate NPC response without loading overlay
   */
  async generateNPCResponseWithoutLoading(npc, playerMessage, interactionType) {
    // Use the existing generateNPCResponse but handle loading differently
    return await this.generateNPCResponse(npc, playerMessage, interactionType);
  }
  
  /**
   * Update interface stats display
   */
  updateInterfaceStats(npc) {
    // Update stats bar
    const statsBar = document.getElementById('statsBarCtn');
    if (statsBar && typeof player !== 'undefined') {
      statsBar.innerHTML = `
        <div>Money: $${player.money}</div>
        <div>Energy: ${player.energy}/100</div>
        <div>Happiness: ${player.happiness}/100</div>
      `;
    }
    
    // Update relationship bars
    const friendshipFill = document.querySelector('.relationship-bar .progress-fill');
    const romanceFill = document.querySelector('.relationship-bar:nth-child(2) .progress-fill');
    
    if (friendshipFill) {
      friendshipFill.style.width = `${npc.friendshipScore || 0}%`;
      const friendshipLabel = friendshipFill.closest('.relationship-bar').querySelector('.relationship-label span:last-child');
      if (friendshipLabel) {
        friendshipLabel.textContent = `${npc.friendshipScore || 0}/100`;
      }
    }
    
    if (romanceFill) {
      romanceFill.style.width = `${npc.romanceScore || 0}%`;
      const romanceLabel = romanceFill.closest('.relationship-bar').querySelector('.relationship-label span:last-child');
      if (romanceLabel) {
        romanceLabel.textContent = `${npc.romanceScore || 0}/100`;
      }
    }
  }

  /**
   * Send a message to an NPC
   */
  async sendMessage(npcId) {
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    if (!messageInput || !sendBtn) return;
    
    const message = messageInput.value.trim();
    if (message === '') return;
    
    const npc = this.getNPCById(npcId);
    if (!npc) return;
    
    // Disable input and button
    messageInput.disabled = true;
    sendBtn.disabled = true;
    
    // Add player message
    this.addMessageToChat('You', message, true);
    
    // Clear input and reset height
    messageInput.value = '';
    messageInput.style.height = 'auto';
    
    // Show typing indicator
    this.showTypingIndicator();
    
    // Energy cost for social interaction
    if (typeof player !== 'undefined') {
      player.energy = Math.max(0, player.energy - 5);
    }
    
    try {
      // Generate AI response without the loading overlay
      const response = await this.generateNPCResponseWithoutLoading(npc, message, 'custom');
      
      // Hide typing indicator
      this.hideTypingIndicator();
      
      // Add NPC response
      this.addMessageToChat(npc.name, response, false);
      
      // Speak NPC response
      if (typeof speakText === 'function') {
        speakText(response);
      }
      
      // Update relationship scores (now async with AI analysis)
      await this.updateRelationshipFromMessage(npc, message);
      
      // Update stats and relationship display
      this.updateInterfaceStats(npc);
      
    } catch (error) {
      console.error("Failed to generate NPC response:", error);
      this.hideTypingIndicator();
      this.addMessageToChat(npc.name, "Sorry, I'm having trouble thinking of what to say right now.", false);
    }
    
    // Re-enable input and button
    messageInput.disabled = false;
    sendBtn.disabled = false;
    messageInput.focus();
    
    // Advance time
    if (typeof advanceTime === 'function') {
      advanceTime(0.5);
    }
  }
  
  /**
   * Toggle quick response menu
   */
  toggleQuickMenu(npcId) {
    const toggle = document.getElementById('quickMenuToggle');
    const grid = document.getElementById('quickOptionsGrid');
    
    if (!toggle || !grid) return;
    
    const isExpanded = grid.classList.contains('expanded');
    
    if (isExpanded) {
      // Collapse
      grid.classList.remove('expanded');
      toggle.classList.remove('expanded');
      toggle.classList.add('collapsed');
      toggle.innerHTML = '💬 Quick Actions <span class="toggle-icon">▼</span>';
    } else {
      // Expand
      grid.classList.add('expanded');
      toggle.classList.remove('collapsed');
      toggle.classList.add('expanded');
      toggle.innerHTML = '💬 Quick Actions <span class="toggle-icon">▲</span>';
    }
  }
  
  /**
   * Ask for contact info
   */
  async askForContact(npcId) {
    const npc = this.getNPCById(npcId);
    if (!npc) return;
    
    if (npc.hasPhoneNumber) {
      // Already have contact
      const messages = [
        "I already have your number! 😊",
        "We're already connected!",
        "You already have my contact info!",
        "We can already text each other!"
      ];
      
      const randomMessage = messages[Math.floor(Math.random() * messages.length)];
      this.addMessageToChat(npc.name, randomMessage, false);
      return;
    }
    
    // Handle contact request
    await this.handleContactRequest(npc, "Can I get your phone number?", "contact");
  }
  
  /**
   * Send a quick response message
   */
  async sendQuickResponse(npcId, responseType) {
    const npc = this.getNPCById(npcId);
    if (!npc) return;
    
    const quickMessages = {
      casual: ["How's your day going?", "What have you been up to?", "Nice weather today, isn't it?"],
      joke: ["Why don't scientists trust atoms? Because they make up everything!", "I told my wife she was drawing her eyebrows too high. She looked surprised.", "What do you call a fish wearing a crown? A king fish!", "Why did the scarecrow win an award? Because he was outstanding in his field!"],
      deep: ["What do you think is the meaning of life?", "Do you ever wonder about your place in the universe?", "What's something you're passionate about?", "How do you define success?"],
      personal: ["What's your biggest dream?", "Tell me about your family.", "What makes you happy?", "What are your hobbies?"],
      flirt: ["You have such beautiful eyes.", "I really enjoy spending time with you.", "You always make me smile.", "I can't help but notice how attractive you are."],
      suggestive: ["You look absolutely stunning today.", "I can't stop thinking about you.", "Want to go somewhere more private?", "You have no idea what you do to me."]
    };
    
    const messages = quickMessages[responseType] || ["Hello!"];
    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    
    // Set the message in the input and send it
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
      messageInput.value = randomMessage;
      await this.sendMessage(npcId);
    }
    
    // Auto-collapse menu after sending
    setTimeout(() => {
      const grid = document.getElementById('quickOptionsGrid');
      const toggle = document.getElementById('quickMenuToggle');
      if (grid && toggle) {
        grid.classList.remove('expanded');
        toggle.classList.remove('expanded');
        toggle.classList.add('collapsed');
        toggle.innerHTML = '💬 Quick Actions <span class="toggle-icon">▼</span>';
      }
    }, 500);
  }

  // === CORE INTERACTION FUNCTIONS ===
  
  /**
   * Main interaction function for NPCs
   */
  async interactWithNPC(npcId) {
    const npc = this.getNPCById(parseInt(npcId));
    if (!npc) {
      console.error(`NPC with ID ${npcId} not found`);
      return;
    }
    
    // Save location context for returning after interaction
    if (typeof currentDistrict !== 'undefined' && currentDistrict) {
      npc.lastDistrict = currentDistrict;
      npc.lastSubLocation = currentSubLocation;
    } else if (typeof currentLocation !== 'undefined' && currentLocation) {
      npc.lastLocation = currentLocation;
    }
    
    // First interaction: Generate both detailed profile and image
    if (!npc.isDetailedProfileGenerated) {
      // Show loading message specifically about first-time character generation
      if (typeof showLoading === 'function') {
        showLoading("Creating character profile and image. This only happens the first time you meet someone.");
      }
      
      try {
        // Generate full profile with physical description first
        if (typeof enhanceNPCProfile === 'function') {
          await enhanceNPCProfile(npc);
        }
        
        // Now that we have the physical description, generate the image
        if (!npc.imageUrl && npc.imagePrompt) {
          npc.imageUrl = await this.generateNPCImage(npc);
          
          // Add to gallery
          if (typeof addToGallery === 'function') {
            addToGallery(npc, npc.imageUrl, 'Profile Photo', 'profile');
          }
        }
        
        if (typeof hideLoading === 'function') {
          hideLoading();
        }
      } catch (error) {
        console.error("Error generating NPC profile or image:", error);
        if (typeof hideLoading === 'function') {
          hideLoading();
        }
      }
    }
    
    // Render the NPC interaction screen
    this.renderNPCInteraction(npcId);
  }
  
  /**
   * Talk to NPC with specific interaction type
   */
  async talkToNPC(npcId, interactionType) {
    const npc = this.getNPCById(npcId);
    if (!npc) return;
    
    // Enhance profile if not already done
    if (!npc.isDetailedProfileGenerated && typeof enhanceNPCProfile === 'function') {
      await enhanceNPCProfile(npc);
    }
    
    // Energy cost for social interaction
    if (typeof player !== 'undefined' && player.energy !== undefined) {
      player.energy = Math.max(0, player.energy - 5);
    }
    
    let successChance = 0.5 + ((typeof player !== 'undefined' && player.skills ? player.skills.social : 0) / 20); // Base 50% + up to 50% from social skill
    let friendshipGain = 0;
    let romanceGain = 0;
    let resultText = "";
    
    // Modify success chance based on personality compatibility
    if (npc.personality.includes("shy") && interactionType === "casual") successChance += 0.1;
    if (npc.personality.includes("outgoing") && interactionType === "deep") successChance += 0.1;
    if (npc.personality.includes("flirty") && interactionType === "flirt") successChance += 0.2;
    if (npc.personality.includes("serious") && interactionType === "joke") successChance -= 0.1;
    if (npc.personality.includes("funny") && interactionType === "joke") successChance += 0.2;
    
    const success = Math.random() < successChance;
    
    // Generate AI interaction description
    let playerAction = "";
    switch(interactionType) {
      case "casual": playerAction = "had a casual conversation with"; break;
      case "deep": playerAction = "had a deep, philosophical conversation with"; break;
      case "joke": playerAction = "told a joke to"; break;
      case "personal": playerAction = "asked personal questions to"; break;
      case "flirt": playerAction = "flirted with"; break;
      case "suggestive": playerAction = "made a suggestive comment to"; break;
      case "intimate": playerAction = "made an intimate proposal to"; break;
    }
    
    // Create the prompt for the AI
    const prompt = `
The player ${playerAction} ${npc.name}, who is a ${npc.gender} with a ${npc.personality.join(", ")} personality.
${npc.name} works as a ${npc.job} and is interested in ${npc.interests.join(", ")}.
Their friendship level is ${npc.friendshipScore}/100 and romance level is ${npc.romanceScore}/100.

The interaction was ${success ? "successful" : "unsuccessful"}.

Write a short, specific description (1-3 sentences) of what the player said and how ${npc.name} responded.
Then write ${npc.name}'s exact words in quotation marks.
Keep it PG-13 even if the interaction was suggestive or intimate.
    `;
    
    try {
      const interactionMessages = [
        "Reading the room",
        "Choosing words carefully",
        "Gauging their reaction", 
        "Building rapport",
        "Finding common ground",
        "Processing emotions",
        "Crafting response"
      ];
      
      if (typeof showLoadingCycling === 'function') {
        showLoadingCycling(interactionMessages, 1300);
      }
      
      resultText = await window.generateText(prompt);
      
      if (typeof hideLoading === 'function') {
        hideLoading();
      }
    } catch (error) {
      console.error("Failed to generate interaction text:", error);
      if (typeof hideLoading === 'function') {
        hideLoading();
      }
      
      // Fallback to basic text
      if (success) {
        // Success results
        switch(interactionType) {
          case "casual":
            resultText = `${npc.name} enjoys your casual conversation about everyday topics.`;
            break;
          case "deep":
            resultText = `Your thoughtful discussion with ${npc.name} creates a deeper connection.`;
            break;
          case "joke":
            resultText = `${npc.name} laughs at your joke, brightening their mood.`;
            break;
          case "personal":
            resultText = `${npc.name} appreciates your interest in their personal life and opens up to you.`;
            break;
          case "flirt":
            resultText = `${npc.name} blushes at your flirtatious comment and seems interested.`;
            break;
          case "suggestive":
            resultText = `${npc.name}'s eyes widen at your suggestive comment. They seem excited by your boldness.`;
            break;
          case "intimate":
            resultText = `${npc.name} eagerly accepts your intimate proposal. Your relationship has reached a new level.`;
            break;
        }
      } else {
        // Failure results based on interaction type (truncated for brevity)
        resultText = `${npc.name} doesn't seem interested in that type of interaction right now.`;
      }
    }
    
    // Process relationship changes and other effects here
    this.processInteractionResults(npc, interactionType, success);
    
    return resultText;
  }
  
  /**
   * Process the results of an interaction with an NPC
   */
  processInteractionResults(npc, interactionType, success) {
    let friendshipGain = 0;
    let romanceGain = 0;
    
    if (success) {
      switch(interactionType) {
        case "casual":
          friendshipGain = Math.floor(Math.random() * 3) + 1; // 1-3 points
          break;
        case "deep":
          friendshipGain = Math.floor(Math.random() * 4) + 2; // 2-5 points
          break;
        case "joke":
          friendshipGain = Math.floor(Math.random() * 2) + 1; // 1-2 points
          break;
        case "personal":
          friendshipGain = Math.floor(Math.random() * 3) + 2; // 2-4 points
          break;
        case "flirt":
          romanceGain = Math.floor(Math.random() * 3) + 1; // 1-3 points
          friendshipGain = Math.floor(Math.random() * 2) + 1; // 1-2 points
          break;
        case "suggestive":
          romanceGain = Math.floor(Math.random() * 4) + 2; // 2-5 points
          break;
        case "intimate":
          romanceGain = Math.floor(Math.random() * 5) + 3; // 3-7 points
          break;
      }
    }
    
    // Apply gains
    npc.friendshipScore = Math.min(100, (npc.friendshipScore || 0) + friendshipGain);
    npc.romanceScore = Math.min(100, (npc.romanceScore || 0) + romanceGain);
    
    // Update relationship status based on scores
    this.updateRelationshipStatus(npc);
  }

  // === ANALYSIS HELPERS ===
  
  /**
   * Determine player mood from message content
   */
  determinePlayerMood(message) {
    const lowerMessage = message.toLowerCase();
    if (/!+|excited|amazing|awesome|great/i.test(message)) return 'excited';
    if (/\?+|curious|wonder|think/i.test(message)) return 'curious';
    if (/sad|upset|down|bad/i.test(lowerMessage)) return 'sad';
    if (/angry|mad|annoyed|frustrated/i.test(lowerMessage)) return 'angry';
    if (/happy|good|nice|pleasant/i.test(lowerMessage)) return 'happy';
    return 'neutral';
  }
  
  /**
   * Extract contextual information from player message
   */
  extractContextualInfo(message) {
    // Extract topics, interests, or important information from player message
    const topics = [];
    const lowerMessage = message.toLowerCase();
    
    // Common topics
    const topicPatterns = {
      work: /work|job|career|office|business/i,
      hobby: /hobby|interest|like|enjoy|love|passion/i,
      food: /food|eat|cooking|restaurant|dinner|lunch/i,
      music: /music|song|band|artist|concert/i,
      movies: /movie|film|tv|show|watch/i,
      sports: /sport|game|team|play|exercise/i,
      travel: /travel|trip|vacation|visit|country/i
    };
    
    for (const [topic, pattern] of Object.entries(topicPatterns)) {
      if (pattern.test(message)) {
        topics.push(topic);
      }
    }
    
    return topics;
  }
  
  /**
   * Extract topic references from NPC response
   */
  extractTopicReferences(response) {
    // Extract what topics the NPC referenced in their response
    const topics = [];
    const lowerResponse = response.toLowerCase();
    
    if (/work|job|career/i.test(response)) topics.push('work');
    if (/hobby|interest|enjoy/i.test(response)) topics.push('interests');
    if (/food|cooking|eat/i.test(response)) topics.push('food');
    if (/music|song/i.test(response)) topics.push('music');
    
    return topics;
  }
  
  /**
   * Generate physical description for NPC
   */
  generatePhysicalDescription(npc) {
    const heights = ['tall', 'average height', 'petite'];
    const builds = ['athletic', 'slim', 'average build', 'curvy', 'stocky'];
    const hairColors = ['blonde', 'brown', 'black', 'red', 'auburn', 'gray'];
    const eyeColors = ['blue', 'brown', 'green', 'hazel', 'gray'];
    
    const height = heights[Math.floor(Math.random() * heights.length)];
    const build = builds[Math.floor(Math.random() * builds.length)];
    const hairColor = hairColors[Math.floor(Math.random() * hairColors.length)];
    const eyeColor = eyeColors[Math.floor(Math.random() * eyeColors.length)];
    
    return `${height} with a ${build}, ${hairColor} hair, and ${eyeColor} eyes`;
  }
  
  /**
   * Generate background story for NPC
   */
  generateNPCBackground(job, personality) {
    const backgrounds = {
      chef: "grew up in a family that loved cooking and learned traditional recipes from their grandmother",
      teacher: "always loved helping others learn and decided to pursue education after volunteering as a tutor",
      nurse: "wanted to help people and make a difference in their community",
      engineer: "was fascinated by how things work from a young age and loved building things",
      artist: "discovered their passion for art in high school and pursued it despite family pressure",
      musician: "started playing music as a child and never stopped loving the creative expression",
      default: "has an interesting background that shaped who they are today"
    };
    
    const personalityInfluence = personality.includes('shy') ? " and tends to be more reserved in new situations" :
                               personality.includes('outgoing') ? " and loves meeting new people" :
                               personality.includes('serious') ? " and approaches life with dedication" :
                               "";
    
    return (backgrounds[job.toLowerCase()] || backgrounds.default) + personalityInfluence;
  }
  
  /**
   * Upgrade existing NPCs with enhanced memory system
   */
  upgradeNPCsWithEnhancedMemory() {
    this.npcs.forEach(npc => {
      this.enhanceNPCMemorySystem(npc);
      
      // Add any missing properties for better conversations
      if (!npc.physicalDescription) {
        npc.physicalDescription = this.generatePhysicalDescription(npc);
      }
      
      if (!npc.background && npc.job) {
        npc.background = this.generateNPCBackground(npc.job, npc.personality);
      }
    });
  }
  
  /**
   * Extract personal information from player message
   */
  extractPersonalInfo(message) {
    const info = {};
    const lowerMessage = message.toLowerCase();
    
    // Extract name mentions
    const namePattern = /my name is (\w+)|i'm (\w+)|call me (\w+)/i;
    const nameMatch = message.match(namePattern);
    if (nameMatch) {
      info.name = nameMatch[1] || nameMatch[2] || nameMatch[3];
    }
    
    // Extract age mentions
    const agePattern = /i'm (\d+)|i am (\d+)|(\d+) years old/i;
    const ageMatch = message.match(agePattern);
    if (ageMatch) {
      info.age = parseInt(ageMatch[1] || ageMatch[2] || ageMatch[3]);
    }
    
    // Extract job mentions
    const jobPattern = /i work as|i'm a|i am a|my job is|i do (.+?) for/i;
    const jobMatch = message.match(jobPattern);
    if (jobMatch) {
      info.job = jobMatch[1];
    }
    
    // Extract relationship status
    const relationshipPattern = /i'm (single|married|dating|in a relationship)/i;
    const relationshipMatch = message.match(relationshipPattern);
    if (relationshipMatch) {
      info.relationshipStatus = relationshipMatch[1];
    }
    
    return info;
  }
  
  /**
   * Analyze emotional tone of message
   */
  analyzeEmotionalTone(message) {
    const lowerMessage = message.toLowerCase();
    let tone = { emotion: 'neutral', intensity: 0.5 };
    
    // Positive emotions
    if (/love|amazing|awesome|fantastic|wonderful|excited|happy|great|perfect/i.test(message)) {
      tone.emotion = 'positive';
      tone.intensity = 0.8;
    } else if (/good|nice|cool|okay|alright|fine/i.test(message)) {
      tone.emotion = 'positive';
      tone.intensity = 0.6;
    }
    
    // Negative emotions
    if (/hate|terrible|awful|horrible|angry|frustrated|upset|sad|depressed/i.test(message)) {
      tone.emotion = 'negative';
      tone.intensity = 0.8;
    } else if (/bad|not good|disappointed|annoyed|worried/i.test(message)) {
      tone.emotion = 'negative';
      tone.intensity = 0.6;
    }
    
    // Excitement/enthusiasm
    if (/!{2,}|wow|omg|amazing|incredible/i.test(message)) {
      tone.intensity = Math.min(1.0, tone.intensity + 0.3);
    }
    
    return tone;
  }

  // === UTILITY METHODS ===
  
  /**
   * Get all functions that should be globally accessible
   */
  getGlobalFunctions() {
    return {
      // Core NPC management
      addNPC: this.addNPC.bind(this),
      getNPCById: this.getNPCById.bind(this),
      updateNPC: this.updateNPC.bind(this),
      getNPCsAtLocation: this.getNPCsAtLocation.bind(this),
      
      // Core interactions
      interactWithNPC: this.interactWithNPC.bind(this),
      talkToNPC: this.talkToNPC.bind(this),
      
      // Image generation
      generateNPCImage: this.generateNPCImage.bind(this),
      generateNPCImageBackground: this.generateNPCImageBackground.bind(this),
      
      // Conversation
      generateNPCResponse: this.generateNPCResponse.bind(this),
      detectMessageIntent: this.detectMessageIntent.bind(this),
      buildEnhancedNPCContext: this.buildEnhancedNPCContext.bind(this),
      
      // Memory system
      enhanceNPCMemorySystem: this.enhanceNPCMemorySystem.bind(this),
      analyzeConversationForMemory: this.analyzeConversationForMemory.bind(this),
      buildMemoryContext: this.buildMemoryContext.bind(this),
      
      // Analysis helpers
      determinePlayerMood: this.determinePlayerMood.bind(this),
      extractContextualInfo: this.extractContextualInfo.bind(this),
      extractTopicReferences: this.extractTopicReferences.bind(this),
      extractPersonalInfo: this.extractPersonalInfo.bind(this),
      analyzeEmotionalTone: this.analyzeEmotionalTone.bind(this),
      
      // Relationship helpers
      determineRelationshipLevel: this.determineRelationshipLevel.bind(this),
      
      // Photo and conversation helpers
      addPhotoToConversation: this.addPhotoToConversation.bind(this),
      addPhotoMessageToChat: this.addPhotoMessageToChat.bind(this),
      
      // Profile generation
      generatePhysicalDescription: this.generatePhysicalDescription.bind(this),
      generateNPCBackground: this.generateNPCBackground.bind(this),
      upgradeNPCsWithEnhancedMemory: this.upgradeNPCsWithEnhancedMemory.bind(this),
      
      // Photo handling
      handlePhotoRequest: this.handlePhotoRequest.bind(this),
      shouldNPCSendPhoto: this.shouldNPCSendPhoto.bind(this),
      generatePhotoContext: this.generatePhotoContext.bind(this),
      generateNPCPhoto: this.generateNPCPhoto.bind(this),
      addToGallery: this.addToGallery.bind(this),
      
      // Contact handling
      handleContactRequest: this.handleContactRequest.bind(this),
      
      // Relationship
      updateRelationshipFromMessage: this.updateRelationshipFromMessage.bind(this),
      updateRelationshipStatus: this.updateRelationshipStatus.bind(this),
      getRelationshipLevel: this.getRelationshipLevel.bind(this),
      
      // Analysis functions
      extractPersonalInfo: this.extractPersonalInfo.bind(this),
      analyzeEmotionalTone: this.analyzeEmotionalTone.bind(this),
      extractContextualInfo: this.extractContextualInfo.bind(this),
      extractRelationshipCues: this.extractRelationshipCues.bind(this),
      determinePlayerMood: this.determinePlayerMood.bind(this),
      
      // Utility
      getConversationHistory: this.getConversationHistory.bind(this),
      generateSpeechPattern: this.generateSpeechPattern.bind(this),
      
      // UI Functions (migrated from index.html)
      sendMessage: this.sendMessage.bind(this),
      toggleQuickMenu: this.toggleQuickMenu.bind(this),
      askForContact: this.askForContact.bind(this),
      sendQuickResponse: this.sendQuickResponse.bind(this),
      openDatePlanner: this.openDatePlanner.bind(this),
      closeDatePlanner: this.closeDatePlanner.bind(this),
      selectActivity: this.selectActivity.bind(this),
      confirmDate: this.confirmDate.bind(this),
      renderDateActivities: this.renderDateActivities.bind(this),
      calculateDateCompatibility: this.calculateDateCompatibility.bind(this),
      handleMessageKeyDown: this.handleMessageKeyDown.bind(this),
      renderNPCInteraction: this.renderNPCInteraction.bind(this),
      loadConversationHistory: this.loadConversationHistory.bind(this),
      
      // New migrated functions
      updateInterfaceStats: this.updateInterfaceStats.bind(this),
      renderNPCList: this.renderNPCList.bind(this),
      startConversation: this.startConversation.bind(this),
      giveGift: this.giveGift.bind(this),
      generateGiftResponse: this.generateGiftResponse.bind(this),
      getGiftResponseText: this.getGiftResponseText.bind(this),
      
      // NPC Generation functions
      enhanceNPCProfile: this.enhanceNPCProfile.bind(this),
      parseCharacterProfile: this.parseCharacterProfile.bind(this),
      generateEnhancedNPC: this.generateEnhancedNPC.bind(this),
      generateRandomName: this.generateRandomName.bind(this),
      generateBasicPhysicalDescription: this.generateBasicPhysicalDescription.bind(this),
      getRandomPersonality: this.getRandomPersonality.bind(this),
      getRandomInterests: this.getRandomInterests.bind(this),
      getRandomMood: this.getRandomMood.bind(this),
      getRandomFears: this.getRandomFears.bind(this),
      getRandomTraits: this.getRandomTraits.bind(this),
      generateEnhancedPhysicalDescription: this.generateEnhancedPhysicalDescription.bind(this),
      getRandomJob: this.getRandomJob.bind(this),
      getRandomLocation: this.getRandomLocation.bind(this),
      generateRandomBirthday: this.generateRandomBirthday.bind(this)
    };
  }
  
  /**
   * Get debug information
   */
  getDebugInfo() {
    return {
      npcCount: this.npcs.length,
      conversationHistories: this.conversationHistory.size,
      currentNPC: this.currentNPC ? this.currentNPC.name : null,
      npcLocations: this.npcs.reduce((acc, npc) => {
        acc[npc.location] = (acc[npc.location] || 0) + 1;
        return acc;
      }, {})
    };
  }
  
  /**
   * Get save data
   */
  getSaveData() {
    return {
      npcs: this.npcs,
      conversationHistory: Object.fromEntries(this.conversationHistory)
    };
  }
  
  /**
   * Load save data
   */
  loadSaveData(data) {
    if (data.npcs) {
      this.npcs = data.npcs;
    }
    
    if (data.conversationHistory) {
      this.conversationHistory = new Map(Object.entries(data.conversationHistory));
    }
    
    console.log("👥 NPCSystem data loaded");
  }

  /**
   * Open the date planner for an NPC
   */
  openDatePlanner(npcId) {
    const npc = this.getNPCById(npcId);
    if (!npc) return;
    
    // Auto-collapse quick menu first
    const grid = document.getElementById('quickOptionsGrid');
    const toggle = document.getElementById('quickMenuToggle');
    if (grid && toggle) {
      grid.classList.remove('expanded');
      toggle.classList.remove('expanded');
      toggle.classList.add('collapsed');
      toggle.innerHTML = '💬 Quick Actions <span class="toggle-icon">▼</span>';
    }
    
    // Create date planner overlay
    const overlay = document.createElement('div');
    overlay.className = 'date-overlay';
    overlay.innerHTML = `
      <div class="date-planner">
        <button class="date-close" onclick="closeDatePlanner()">×</button>
        <div class="date-header">
          <h2>Plan a Date with ${npc.name}</h2>
          <p>Choose an activity that matches both your interests!</p>
        </div>
        
        <div class="date-activities-grid" id="dateActivitiesGrid">
          ${this.renderDateActivities(npc)}
        </div>
        
        <div class="date-actions">
          <button class="date-confirm-btn" id="confirmDateBtn" onclick="confirmDate(${npcId})" disabled>
            Ask ${npc.name} on This Date
          </button>
          <button class="date-cancel-btn" onclick="closeDatePlanner()">
            Cancel
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    window.currentDateOverlay = overlay;
    window.selectedActivity = null;
  }

  /**
   * Close the date planner
   */
  closeDatePlanner() {
    if (window.currentDateOverlay) {
      document.body.removeChild(window.currentDateOverlay);
      window.currentDateOverlay = null;
      window.selectedActivity = null;
    }
  }

  /**
   * Render date activities with compatibility scoring
   */
  renderDateActivities(npc) {
    // Default date activities if not available globally
    const activities = window.dateActivities || [
      {
        id: 'coffee',
        name: 'Coffee Date',
        description: 'A relaxed chat over coffee',
        cost: 15,
        duration: 2,
        mood: 'casual',
        location: 'Local Café',
        personalityBonus: { 'intellectual': 2, 'calm': 1 },
        interests: ['conversation', 'coffee', 'books']
      },
      {
        id: 'movie',
        name: 'Movie Night',
        description: 'Watch a film together',
        cost: 25,
        duration: 3,
        mood: 'romantic',
        location: 'Cinema',
        personalityBonus: { 'creative': 2, 'romantic': 2 },
        interests: ['movies', 'entertainment', 'popcorn']
      },
      {
        id: 'park',
        name: 'Walk in the Park',
        description: 'A peaceful stroll together',
        cost: 0,
        duration: 2,
        mood: 'peaceful',
        location: 'City Park',
        personalityBonus: { 'nature-loving': 3, 'calm': 1 },
        interests: ['nature', 'walking', 'fresh air']
      }
    ];

    return activities.map(activity => {
      const compatibility = this.calculateDateCompatibility(npc, activity);
      const compatibilityClass = compatibility.score >= 70 ? 'compatibility-high' : 
                                compatibility.score >= 40 ? 'compatibility-medium' : 'compatibility-low';
      
      return `
        <div class="date-activity-card" onclick="selectActivity('${activity.id}', ${npc.id})" id="activity-${activity.id}">
          <div class="activity-name">${activity.name}</div>
          <div class="activity-description">${activity.description}</div>
          
          <div class="activity-details">
            <span class="activity-cost">$${activity.cost}</span>
            <span class="activity-duration">${activity.duration}h</span>
            <span class="activity-mood">${activity.mood}</span>
          </div>
          
          <div class="activity-compatibility ${compatibilityClass}">
            Compatibility: ${compatibility.score}% - ${compatibility.reason}
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Calculate how compatible an activity is with an NPC
   */
  calculateDateCompatibility(npc, activity) {
    let score = 50; // Base compatibility
    let reasons = [];
    
    // Check personality matches
    if (activity.personalityBonus) {
      for (let personality in activity.personalityBonus) {
        if (npc.personality && npc.personality.includes(personality)) {
          score += activity.personalityBonus[personality] * 10;
          reasons.push(`${npc.name} is ${personality}`);
        }
      }
    }
    
    // Check interest matches
    if (activity.interests && npc.interests) {
      const matchingInterests = activity.interests.filter(interest => 
        npc.interests.some(npcInterest => 
          npcInterest.toLowerCase().includes(interest.toLowerCase()) ||
          interest.toLowerCase().includes(npcInterest.toLowerCase())
        )
      );
      
      score += matchingInterests.length * 15;
      if (matchingInterests.length > 0) {
        reasons.push(`loves ${matchingInterests.join(', ')}`);
      }
    }
    
    // Relationship level bonus
    if (npc.romanceScore > 50 && activity.mood === 'romantic') {
      score += 20;
      reasons.push('romantic chemistry');
    } else if (npc.friendshipScore > 60 && activity.mood === 'fun') {
      score += 15;
      reasons.push('strong friendship');
    }
    
    // Ensure score is within bounds
    score = Math.max(10, Math.min(100, score));
    
    const reason = reasons.length > 0 ? reasons.slice(0, 2).join(' & ') : 'general compatibility';
    
    return { score: Math.round(score), reason };
  }

  /**
   * Select an activity for the date
   */
  selectActivity(activityId, npcId) {
    // Remove previous selection
    document.querySelectorAll('.date-activity-card').forEach(card => {
      card.classList.remove('selected');
    });
    
    // Select new activity
    const activityCard = document.getElementById(`activity-${activityId}`);
    if (activityCard) {
      activityCard.classList.add('selected');
      window.selectedActivity = activityId;
      
      // Enable confirm button
      const confirmBtn = document.getElementById('confirmDateBtn');
      if (confirmBtn) {
        confirmBtn.disabled = false;
      }
    }
  }

  /**
   * Confirm the date with selected activity
   */
  async confirmDate(npcId) {
    if (!window.selectedActivity) return;
    
    const npc = this.getNPCById(npcId);
    const activities = window.dateActivities || [];
    const activity = activities.find(a => a.id === window.selectedActivity);
    
    if (!npc || !activity) return;
    
    // Check if player has enough money (assuming global player object)
    if (window.player && window.player.money < activity.cost) {
      alert(`You need $${activity.cost} for this date, but you only have $${window.player.money}.`);
      return;
    }
    
    // Check if player has enough energy
    if (window.player && window.player.energy < (activity.energyCost || 20)) {
      alert(`This date requires ${activity.energyCost || 20} energy, but you only have ${window.player.energy}.`);
      return;
    }
    
    // Close planner
    this.closeDatePlanner();
    
    // For now, just add a message about the date plan
    // This could be expanded to include a full date experience
    const message = `Great idea! I'd love to go on a ${activity.name.toLowerCase()} with you. When should we plan it?`;
    
    // Add NPC response
    this.addMessageToChat(npc.id, message, false);
    
    // Update relationship scores
    npc.friendshipScore = Math.min(100, (npc.friendshipScore || 0) + 5);
    npc.romanceScore = Math.min(100, (npc.romanceScore || 0) + 8);
    
    // Update UI
    this.updateInterfaceStats();
    
    // Deduct costs if player object exists
    if (window.player) {
      window.player.money -= activity.cost;
      window.player.energy -= (activity.energyCost || 20);
    }
  }

  /**
   * Handle Enter key in message input
   */
  handleMessageKeyDown(event, npcId) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage(npcId);
    }
  }

  /**
   * Render the NPC interaction interface
   */
  async renderNPCInteraction(npcId) {
    let npc = this.getNPCById(npcId);
    if (!npc) return;

    // Get main container (assuming it exists globally)
    const mainContainer = document.getElementById('mainContainer') || document.body;
    
    // Note: Profile enhancement (including image generation) is handled by interactWithNPC
    
    let interactionHtml = `
      <div id="npcInteractionCtn" style="padding: 20px;">
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:10px; background:#f0f0f0; border-radius:5px;">
          <div>Money: $${window.player ? window.player.money : 0}</div>
          <div>Energy: ${window.player ? window.player.energy : 100}/100</div>
          <div>Happiness: ${window.player ? window.player.happiness : 100}/100</div>
        </div>
        
        <div class="chat-container">
          <!-- Sidebar with profile and relationship info -->
          <div class="chat-sidebar">
            <div class="profile-section">
              <div class="profile-avatar" data-npc-id="${npc.id}" style="background-image:url('${npc.imageUrl || ''}'); ${!npc.imageUrl ? 'background-color:#f0f0f0; display:flex; align-items:center; justify-content:center; color:#666; font-style:italic; font-size:12px;' : ''}">
                ${!npc.imageUrl ? 'Loading...' : ''}
              </div>
              <div class="profile-name">${npc.name}</div>
              <div class="profile-job">${npc.job}${npc.age ? ` • ${npc.age}` : ''}</div>
            </div>
            
            <div class="relationship-bars">
              <div class="relationship-bar">
                <div class="relationship-label">
                  <span>Friendship</span>
                  <span>${npc.friendshipScore || 0}/100</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${npc.friendshipScore || 0}%"></div>
                </div>
              </div>
              
              <div class="relationship-bar">
                <div class="relationship-label">
                  <span>Romance</span>
                  <span>${npc.romanceScore || 0}/100</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill romance" style="width: ${npc.romanceScore || 0}%"></div>
                </div>
              </div>
              
              <div style="margin-top:15px; padding:8px; background:#e8f4fd; border-radius:8px; text-align:center;">
                <div style="font-size:12px; color:#666; margin-bottom:2px;">Relationship Status</div>
                <div style="font-weight:bold; color:#1976d2; text-transform:capitalize;">
                  ${npc.relationshipStatus ? npc.relationshipStatus.replace('_', ' ') : 'Stranger'}
                </div>
              </div>
            </div>
            
            <!-- Profile Tabs -->
            <div class="profile-tabs">
              <button class="profile-tab active" onclick="switchProfileTab('info', this)">Info</button>
              <button class="profile-tab" onclick="switchProfileTab('details', this)">Details</button>
              <button class="profile-tab" onclick="switchProfileTab('gallery', this)">Gallery</button>
            </div>
            
            <!-- Tab Content -->
            <div class="profile-tab-content" id="profileTabContent">
              <!-- Info Tab (Default) -->
              <div id="infoTab">
                <div class="personality-traits">
                  <div class="section-title">Personality</div>
                  ${npc.personality ? npc.personality.map(trait => `<span class="trait-tag">${trait}</span>`).join('') : '<span class="trait-tag">mysterious</span>'}
                </div>
                
                <div class="interests-list">
                  <div class="section-title">Interests</div>
                  ${npc.interests ? npc.interests.map(interest => `<span class="interest-tag">${interest}</span>`).join('') : '<span class="interest-tag">various things</span>'}
                </div>
                
                ${npc.currentRelationshipStatus ? `
                <div style="margin-top:15px; padding:8px; background:#fff3cd; border-radius:8px;">
                  <div class="detail-title">Relationship Status</div>
                  <div class="detail-content">${npc.currentRelationshipStatus}</div>
                </div>
                ` : ''}
              </div>
            </div>
          </div>
          
          <!-- Main chat area -->
          <div class="chat-main">
            <div class="chat-header">
              <div class="npc-avatar" style="background-image:url('${npc.imageUrl || ''}'); ${!npc.imageUrl ? 'background-color:#f0f0f0;' : ''}"></div>
              <div>
                <h3 style="margin:0; color:#333;">${npc.name}</h3>
                <div style="font-size:14px; color:#666;">Online</div>
              </div>
            </div>
            
            <div class="chat-messages" id="chatMessages">
              <!-- Messages will be added here -->
            </div>
            
            <div class="chat-input-area">
              <!-- Collapsible Quick Actions Menu -->
              <div class="quick-responses" id="quickResponses">
                <button class="quick-menu-toggle collapsed" id="quickMenuToggle" onclick="toggleQuickMenu(${npcId})">
                  💬 Quick Actions <span class="toggle-icon">▼</span>
                </button>
                <div class="quick-options-grid" id="quickOptionsGrid">
                  <button class="quick-response-btn" onclick="sendQuickResponse('casual', ${npcId})">💬 Chat</button>
                  <button class="quick-response-btn" onclick="sendQuickResponse('joke', ${npcId})">😄 Joke</button>
                  <button class="quick-response-btn" onclick="sendQuickResponse('deep', ${npcId})">🤔 Deep Talk</button>
                  ${(npc.friendshipScore || 0) > 20 ? `<button class="quick-response-btn" onclick="sendQuickResponse('personal', ${npcId})">❤️ Personal</button>` : ''}
                  ${(npc.friendshipScore || 0) > 40 ? `<button class="quick-response-btn" onclick="sendQuickResponse('flirt', ${npcId})">😉 Flirt</button>` : ''}
                  ${(npc.romanceScore || 0) > 30 && window.player && window.player.nsfwEnabled ? `<button class="quick-response-btn" onclick="sendQuickResponse('suggestive', ${npcId})">🔥 Suggestive</button>` : ''}
                  ${!npc.hasPhoneNumber ? `<button class="quick-response-btn contact" onclick="askForContact(${npcId})">📱 Get Contact</button>` : `<button class="quick-response-btn contact" onclick="askForContact(${npcId})">📱 Already Connected</button>`}
                  ${(npc.friendshipScore || 0) > 25 ? `<button class="quick-response-btn" onclick="openDatePlanner(${npcId})">💕 Ask on Date</button>` : ''}
                </div>
              </div>
              
              <!-- Message input -->
              <div class="message-input-container">
                <textarea class="message-input" id="messageInput" placeholder="Type a message..." rows="1" onkeydown="handleMessageKeyDown(event, ${npcId})"></textarea>
                <button class="send-btn" id="sendBtn" onclick="sendMessage(${npcId})">➤</button>
              </div>
            </div>
          </div>
        </div>
        
        <button onclick="returnToLocation()" style="margin-top:20px;">← Back to ${window.currentLocation || 'Location'}</button>
      </div>
    `;
    
    mainContainer.innerHTML = interactionHtml;
    if (window.gameState) {
      window.gameState = "relationship";
    }
    
    // Auto-resize textarea
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
      messageInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 100) + 'px';
      });
    }

    // Load existing conversation history if available
    this.loadConversationHistory(npcId);
  }

  /**
   * Load conversation history for an NPC into the chat interface
   */
  loadConversationHistory(npcId) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    const history = this.getConversationHistory(npcId);
    if (!history || history.length === 0) return;
    
    // Clear existing messages
    chatMessages.innerHTML = '';
    
    // Add each message to the chat
    history.forEach(msg => {
      this.addMessageToChat(npcId, msg.content, msg.isPlayer, false);
    });
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Generate NPC appearance using AI
  async generateNPCImage(npc) {
    if (npc.imageUrl) return npc.imageUrl;
    
    const prompt = `Headshot portrait of a ${npc.gender} named ${npc.name}, who works as a ${npc.job} and is ${npc.personality.join(', ')}`;
    
    try {
      showLoading(`Generating image for ${npc.name}...`);
      npc.imageUrl = await generateImage(prompt);
      hideLoading();
      return npc.imageUrl;
    } catch (error) {
      console.error(`Failed to generate image for NPC ${npc.name}:`, error);
      hideLoading();
      return null;
    }
  }

  // Generate NPC image in the background
  async generateNPCImageBackground(npc) {
    if (!npc) return null;
    if (npc.imageUrl) return npc.imageUrl;
    
    // Use detailed physical description if available, otherwise generate basic prompt
    const prompt = npc.physicalDescription ? 
      `Portrait photo of a ${npc.gender}, ${npc.physicalDescription}` :
      `Headshot portrait of a ${npc.gender} named ${npc.name}, who works as a ${npc.job} and is ${npc.personality ? npc.personality.join(', ') : 'friendly'}`;
    
    try {
      console.log(`Generating image for ${npc.name}...`);
      npc.imageUrl = await generateImage(prompt);
      console.log(`Image generated for ${npc.name}`);
      
      // Add profile picture to gallery
      addToGallery(npc, npc.imageUrl, 'Profile Photo', 'profile');
      
      // Refresh the current view if we're looking at this NPC
      if (gameState === "relationship") {
        const currentNpcElement = document.querySelector('.profile-name');
        if (currentNpcElement && currentNpcElement.textContent === npc.name) {
          // Update profile avatar
          const avatars = document.querySelectorAll('.profile-avatar, .npc-avatar, .contact-avatar');
          avatars.forEach(avatar => {
            avatar.style.backgroundImage = `url('${npc.imageUrl}')`;
            avatar.style.backgroundColor = '';
            avatar.innerHTML = '';
          });
        }
      }
      
      return npc.imageUrl;
    } catch (error) {
      console.error(`Failed to generate image for NPC ${npc.name}:`, error);
      return null;
    }
  }

  // Handle photo requests intelligently
  async handlePhotoRequest(npc, playerMessage, intent) {
    const relationshipLevel = this.determineRelationshipLevel(npc);
    const willSendPhoto = this.shouldNPCSendPhoto(npc, intent, relationshipLevel);
    
    if (!willSendPhoto.willing) {
      return this.generatePhotoRejection(npc, intent, willSendPhoto.reason);
    }
    
    // Generate and send photo
    const photoContext = await this.generatePhotoContext(npc, intent, relationshipLevel);
    const photoUrl = await this.generateNPCPhoto(npc, photoContext);
    
    // Create photo message with contextual response
    const responseText = this.generatePhotoResponse(npc, intent, photoContext);
    
    // Add photo to conversation
    this.addPhotoToConversation(npc, photoUrl, responseText, intent.explicitness);
    
    return responseText;
  }

  // Determine if NPC should send a photo
  shouldNPCSendPhoto(npc, intent, relationshipLevel) {
    const friendship = npc.friendshipScore || 0;
    const romance = npc.romanceScore || 0;
    const personality = npc.personality || [];
    
    // Base willingness factors
    let willingness = 0.3; // Base 30% chance
    
    // Relationship adjustments
    if (relationshipLevel === 'stranger') willingness -= 0.4;
    if (relationshipLevel === 'friend') willingness += 0.2;
    if (relationshipLevel === 'close_friend') willingness += 0.4;
    if (relationshipLevel === 'romantic') willingness += 0.5;
    
    // Personality adjustments
    if (personality.includes('outgoing') || personality.includes('confident')) willingness += 0.3;
    if (personality.includes('shy') || personality.includes('reserved')) willingness -= 0.3;
    if (personality.includes('flirty') || personality.includes('playful')) willingness += 0.2;
    if (personality.includes('conservative') || personality.includes('serious')) willingness -= 0.2;
    
    // NSFW content handling
    if (intent.explicitness === 'nsfw') {
      willingness -= 0.6; // Much less likely for NSFW
      if (romance < 30) willingness -= 0.5; // Need significant romance
      if (friendship < 20) willingness -= 0.5; // Need decent friendship
      if (personality.includes('conservative')) willingness -= 0.8;
      if (personality.includes('flirty')) willingness += 0.3;
    }
    
    const finalWillingness = Math.max(0, Math.min(1, willingness));
    const willing = Math.random() < finalWillingness;
    
    let reason = 'general_comfort';
    if (!willing) {
      if (relationshipLevel === 'stranger') reason = 'dont_know_well';
      else if (intent.explicitness === 'nsfw' && romance < 30) reason = 'not_intimate_enough';
      else if (personality.includes('shy')) reason = 'too_shy';
      else if (personality.includes('conservative')) reason = 'not_comfortable';
      else reason = 'not_in_mood';
    }
    
    return { willing, reason, willingness: finalWillingness };
  }

  // Generate contextual photo prompt
  async generatePhotoContext(npc, intent, relationshipLevel) {
    const timeOfDay = getCurrentGameTime();
    const location = locationSystem ? locationSystem.getCurrentLocationDisplay() : 'Unknown';
    
    let photoType = 'casual';
    let setting = 'indoors';
    let mood = 'friendly';
    
    if (intent.explicitness === 'nsfw') {
      photoType = 'intimate';
      setting = 'private';
      mood = 'seductive';
    } else if (/selfie|cute/i.test(intent.originalMessage)) {
      photoType = 'selfie';
      mood = 'cheerful';
    } else if (/outfit|wearing/i.test(intent.originalMessage)) {
      photoType = 'outfit';
      mood = 'confident';
    }
    
    return {
      photoType,
      setting,
      mood,
      timeOfDay,
      location,
      relationshipLevel
    };
  }

  // Generate NPC photo using AI
  async generateNPCPhoto(npc, context) {
    const nsfwFlag = context.photoType === 'intimate' ? 'nsfw' : 'sfw';
    
    let prompt = `Professional portrait photo of ${npc.description || 'an attractive person'}, `;
    
    // Add physical characteristics
    if (npc.physicalDescription) {
      prompt += npc.physicalDescription + ', ';
    }
    
    // Add context-specific elements
    switch (context.photoType) {
      case 'selfie':
        prompt += 'taking a selfie, smiling warmly, close-up shot, ';
        break;
      case 'outfit':
        prompt += 'showing off outfit, full body shot, confident pose, ';
        break;
      case 'intimate':
        prompt += 'intimate bedroom setting, romantic lighting, ';
        break;
      default:
        prompt += 'casual portrait, natural lighting, ';
    }
    
    prompt += `${context.mood} expression, ${context.setting} setting, high quality photo, realistic`;
    
    try {
      const imageUrl = await generateImage(prompt);
      return imageUrl;
    } catch (error) {
      console.error("Failed to generate NPC photo:", error);
      return null;
    }
  }

  // Enhanced NPC Context Engineering - Intelligent Memory System
  enhanceNPCMemorySystem(npc) {
    // Initialize enhanced memory if it doesn't exist
    if (!npc.enhancedMemory) {
      npc.enhancedMemory = {
        personalityInsights: [], // What NPC has learned about player
        topicPreferences: {}, // Player's interests in different topics
        emotionalHistory: [], // Emotional moments in conversation
        importantEvents: [], // Significant conversation events
        relationshipMilestones: [], // Key relationship moments
        conversationPatterns: {}, // Player's conversation habits
        physicalDetails: {}, // Remembered physical descriptions
        lastConversationTopics: [] // Recent topics discussed
      };
    }
    
    // Initialize speech patterns if not present
    if (!npc.speechPattern) {
      npc.speechPattern = this.generateSpeechPattern(npc.personality, npc.background);
    }
    
    // Initialize context awareness
    if (!npc.contextAwareness) {
      npc.contextAwareness = {
        knowsPlayerName: false,
        knowsPlayerAge: false,
        knowsPlayerJob: false,
        remembersFirstMeeting: true,
        relationshipAwareness: 'stranger'
      };
    }
  }

  // Generate speech pattern based on personality
  generateSpeechPattern(personality, background) {
    let patterns = {
      formalityLevel: 'medium', // low, medium, high
      emotionLevel: 'medium', // low, medium, high
      verbosity: 'medium', // brief, medium, verbose
      humor: 'occasional', // rare, occasional, frequent
      directness: 'medium', // indirect, medium, direct
      supportiveness: 'medium' // low, medium, high
    };
    
    // Adjust based on personality
    if (personality.includes('shy') || personality.includes('reserved')) {
      patterns.verbosity = 'brief';
      patterns.directness = 'indirect';
    }
    
    if (personality.includes('outgoing') || personality.includes('social')) {
      patterns.verbosity = 'verbose';
      patterns.emotionLevel = 'high';
    }
    
    if (personality.includes('funny') || personality.includes('playful')) {
      patterns.humor = 'frequent';
    }
    
    if (personality.includes('serious') || personality.includes('professional')) {
      patterns.formalityLevel = 'high';
      patterns.humor = 'rare';
    }
    
    if (personality.includes('caring') || personality.includes('empathetic')) {
      patterns.supportiveness = 'high';
      patterns.emotionLevel = 'high';
    }
    
    if (personality.includes('confident') || personality.includes('bold')) {
      patterns.directness = 'direct';
    }
    
    return patterns;
  }

  // Update relationship scores from message
  async updateRelationshipFromMessage(npc, playerMessage) {
    // Store message in conversation history
    const timestamp = new Date();
    npc.conversationHistory.push({
      sender: "player",
      message: playerMessage,
      timestamp: timestamp,
      friendshipBefore: npc.friendshipScore,
      romanceBefore: npc.romanceScore
    });
    
    // Keep conversation history manageable (last 20 messages)
    if (npc.conversationHistory.length > 20) {
      npc.conversationHistory = npc.conversationHistory.slice(-20);
    }
    
    // Use AI to analyze the message for relationship impact
    try {
      const analysisPrompt = `
Analyze this message for its impact on a relationship between two people who ${npc.relationshipStatus === 'stranger' ? 'just met' : npc.relationshipStatus === 'acquaintance' ? 'are getting to know each other' : 'are friends'}.

Message: "${playerMessage}"

Consider:
- Tone (friendly, rude, flirty, aggressive, etc.)
- Content appropriateness for relationship level
- Whether it's repetitive or generic
- If it shows genuine interest or is dismissive
- Overall emotional impact

Rate the relationship impact from -10 to +10:
- Negative numbers (-10 to -1): Rude, inappropriate, hurtful, or very off-putting
- Zero (0): Neutral, boring, or generic small talk
- Positive numbers (+1 to +10): Friendly, interesting, thoughtful, or charming

Also rate romance impact separately from -5 to +5 (only positive if message has romantic/flirty undertones appropriate for relationship level).

IMPORTANT: Your response must start with exactly two numbers separated by a space, like "3 1" or "-2 0" or "5 2". No other text.

friendship_impact romance_impact:`;

      const analysisResult = await window.generateText(analysisPrompt);
      
      // Parse the AI response more robustly
      const firstLine = analysisResult.split('\n')[0].trim();
      const numberRegex = /-?\d+/g;
      const numbers = firstLine.match(numberRegex);
      
      let friendshipImpact = 0;
      let romanceImpact = 0;
      
      if (numbers && numbers.length >= 2) {
        friendshipImpact = parseInt(numbers[0]) || 0;
        romanceImpact = parseInt(numbers[1]) || 0;
      } else if (numbers && numbers.length === 1) {
        friendshipImpact = parseInt(numbers[0]) || 0;
      } else {
        // Fallback parsing - look for any numbers in the text
        console.log("Failed to parse AI response, using fallback:", analysisResult);
        // Simple fallback based on message characteristics
        if (playerMessage.toLowerCase().includes('hate', 'stupid', 'ugly', 'annoying')) {
          friendshipImpact = -3;
        } else if (playerMessage.toLowerCase().includes('love', 'beautiful', 'amazing', 'wonderful')) {
          friendshipImpact = 3;
          romanceImpact = 1;
        } else if (playerMessage.length > 20) {
          friendshipImpact = 1; // Longer messages show effort
        }
      }
      
      // Clamp values to reasonable ranges
      friendshipImpact = Math.max(-10, Math.min(10, friendshipImpact));
      romanceImpact = Math.max(-5, Math.min(5, romanceImpact));
      
      // Adjust based on personality compatibility
      if (npc.personality.includes("flirty") && playerMessage.toLowerCase().includes("beautiful", "cute", "hot")) {
        romanceImpact += 1;
      }
      if (npc.personality.includes("funny") && (playerMessage.includes("haha") || playerMessage.includes("lol"))) {
        friendshipImpact += 1;
      }
      if (npc.personality.includes("serious") && playerMessage.length < 10) {
        friendshipImpact -= 1; // Serious people don't like one-word responses
      }
      
      // Apply relationship changes
      const oldFriendship = npc.friendshipScore;
      const oldRomance = npc.romanceScore;
      
      npc.friendshipScore = Math.max(0, Math.min(100, npc.friendshipScore + friendshipImpact));
      npc.romanceScore = Math.max(0, Math.min(100, npc.romanceScore + romanceImpact));
      
      // Show visual feedback for relationship changes
      if (friendshipImpact !== 0 || romanceImpact !== 0) {
        this.showRelationshipChange(friendshipImpact, romanceImpact);
      }
      
      // Update relationship status based on scores
      this.updateRelationshipStatus(npc);
      
      // Store the impact in conversation history
      const lastMessage = npc.conversationHistory[npc.conversationHistory.length - 1];
      lastMessage.friendshipImpact = friendshipImpact;
      lastMessage.romanceImpact = romanceImpact;
      
      console.log(`Relationship update for ${npc.name}: Friendship ${friendshipImpact > 0 ? '+' : ''}${friendshipImpact}, Romance ${romanceImpact > 0 ? '+' : ''}${romanceImpact}`);
      
      // Try to get phone number after positive interactions (lowered threshold)
      if (friendshipImpact > 0 && npc.friendshipScore >= 15) {
        this.tryGetPhoneNumber(npc);
      }
      
    } catch (error) {
      console.error("Failed to analyze message impact:", error);
      // Fallback to basic system
      let friendshipGain = 2; // Reduced default gain
      if (playerMessage.length > 50) friendshipGain += 1;
      npc.friendshipScore = Math.min(100, npc.friendshipScore + friendshipGain);
    }
    
    // Improve social skill
    if (window.player) {
      window.player.skills.social += 0.05;
      window.player.skills.social = Math.min(10, window.player.skills.social);
    }
  }

  // Update relationship status based on scores
  updateRelationshipStatus(npc) {
    const friendship = npc.friendshipScore;
    const romance = npc.romanceScore;
    
    if (romance > 70) {
      npc.relationshipStatus = "dating";
    } else if (romance > 40) {
      npc.relationshipStatus = "romantic_interest";
    } else if (friendship > 80) {
      npc.relationshipStatus = "close_friend";
    } else if (friendship > 40) {
      npc.relationshipStatus = "friend";
    } else if (friendship > 15) {
      npc.relationshipStatus = "acquaintance";
    } else {
      npc.relationshipStatus = "stranger";
    }
  }

  // Show visual feedback for relationship changes
  showRelationshipChange(friendshipImpact, romanceImpact) {
    // Create floating notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(0,0,0,0.8);
      color: white;
      padding: 10px 15px;
      border-radius: 5px;
      z-index: 1000;
      font-size: 14px;
      pointer-events: none;
    `;
    
    let text = '';
    if (friendshipImpact > 0) text += `Friendship +${friendshipImpact} `;
    if (friendshipImpact < 0) text += `Friendship ${friendshipImpact} `;
    if (romanceImpact > 0) text += `Romance +${romanceImpact}`;
    if (romanceImpact < 0) text += `Romance ${romanceImpact}`;
    
    notification.textContent = text.trim();
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
      if (notification.parentElement) {
        notification.parentElement.removeChild(notification);
      }
    }, 3000);
  }

  // Try to get phone number after positive interactions
  tryGetPhoneNumber(npc) {
    if (npc.hasPhoneNumber) return;
    
    const willingness = Math.min(0.8, (npc.friendshipScore - 10) / 50); // 0% at 10 friendship, 80% at 60+
    
    if (Math.random() < willingness) {
      npc.hasPhoneNumber = true;
      npc.unreadMessages = 0;
      
      // Show notification
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        top: 60px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 12px 18px;
        border-radius: 8px;
        z-index: 1000;
        font-size: 14px;
        pointer-events: none;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
      `;
      notification.innerHTML = `📱 ${npc.name} gave you their phone number!`;
      document.body.appendChild(notification);
      
      setTimeout(() => {
        if (notification.parentElement) {
          notification.parentElement.removeChild(notification);
        }
      }, 4000);
    }
  }

  // Generate NPC response without loading overlay (enhanced version)
  async generateNPCResponseWithoutLoading(npc, playerMessage, interactionType) {
    // Detect special intents in player message
    const messageIntent = await this.detectMessageIntent(playerMessage);
    
    // Only handle special requests if confidence is high enough
    if (messageIntent.requestType === 'photo' && messageIntent.confidence > 0.6) {
      return await this.handlePhotoRequest(npc, playerMessage, messageIntent);
    } else if (messageIntent.requestType === 'contact' && messageIntent.confidence > 0.7) {
      return await this.handleContactRequest(npc, playerMessage, messageIntent);
    }
    
    // Build enhanced conversation context
    const enhancedContext = this.buildEnhancedNPCContext(npc, playerMessage);
    
    // Add current message to history for NPC response generation
    npc.conversationHistory = npc.conversationHistory || [];
    npc.conversationHistory.push({
      sender: "player",
      message: playerMessage,
      timestamp: new Date(),
      intent: messageIntent,
      playerMood: this.determinePlayerMood(playerMessage),
      contextualInfo: this.extractContextualInfo(playerMessage)
    });
    
    const prompt = `
You are ${npc.name}, engaged in natural conversation. Here's your complete context:

ABOUT YOU:
${enhancedContext.personalitySection}

ABOUT THE PERSON YOU'RE TALKING TO:
${enhancedContext.playerContext}

CONVERSATION HISTORY:
${enhancedContext.conversationHistory}

CURRENT SITUATION:
- Location: ${enhancedContext.currentLocation}
- Relationship status with this person: ${npc.relationshipStatus.replace('_', ' ')}
- Your current mood: ${npc.mood}
- Time of conversation: ${getCurrentGameTime()}

The person just said: "${playerMessage}"

RESPONSE GUIDELINES:
- Respond naturally as ${npc.name} with your unique speech patterns
- Reference conversation history when it makes sense
- Don't unnecessarily mention your job or interests unless contextually relevant
- Keep responses conversational (1-3 sentences typically)
- Show personality through word choice and tone, not constant self-reference
- React authentically to what was said

Respond as ${npc.name}:
`;

    try {
      const response = await window.generateText(prompt);
      
      // Add NPC response to conversation history with enhanced metadata
      npc.conversationHistory.push({
        sender: "npc",
        message: response.trim(),
        timestamp: new Date(),
        npcMood: npc.mood,
        topicReferences: this.extractTopicReferences(response.trim())
      });
      
      // Analyze conversation for memory updates
      this.analyzeConversationForMemory(npc, playerMessage, response.trim());
      
      // Keep conversation history manageable but preserve important context
      if (npc.conversationHistory.length > 25) {
        npc.conversationHistory = npc.conversationHistory.slice(-25);
      }
      
      return response.trim();
    } catch (error) {
      console.error("Failed to generate NPC response:", error);
      return "Sorry, I'm not sure how to respond to that.";
    }
  }

  // Generate phone message response
  generatePhoneResponse(person, playerMessage) {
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
    
    // Random chance for NPCs to send photos without being asked (intimate relationships)
    const mightSendRandomPhoto = isIntimate && Math.random() < 0.2 && (
      messageWords.includes('miss you') ||
      messageWords.includes('thinking of you') ||
      messageWords.includes('bored') ||
      messageWords.includes('home alone')
    );
    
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
    } else if (mightSendRandomPhoto) {
      prompt += `\n\nNote: You might want to send a flirty photo since you're in an intimate relationship and feeling playful.`;
    }
    
    window.generateText(prompt).then(response => {
      if (window.hideTypingIndicator) window.hideTypingIndicator();
      
      if (response && window.currentConversation === person) {
        person.conversationHistory.push({
          sender: 'npc',
          message: response,
          timestamp: Date.now()
        });
        
        person.lastMessage = response;
        if (window.updateConversationDisplay) window.updateConversationDisplay();
        this.updateRelationshipFromMessage(person, playerMessage, response);
        
        // Send photo if determined earlier OR if response indicates they'll send one
        const responseIndicatesPhoto = response.toLowerCase().includes('send') && 
          (response.toLowerCase().includes('pic') || response.toLowerCase().includes('photo'));
        
        if (shouldSendPhoto || responseIndicatesPhoto || mightSendRandomPhoto) {
          setTimeout(() => {
            this.sendNPCImage(person, photoType);
          }, 2000 + Math.random() * 3000);
        }
      }
    });
  }

  // Send NPC image in phone conversation
  sendNPCImage(person, photoType = 'casual') {
    if (!window.currentConversation || window.currentConversation !== person) return;
    
    // Show typing indicator
    if (window.showTypingIndicator) window.showTypingIndicator();
    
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
    
    window.generateImage(imagePrompt).then(imageUrl => {
      if (window.hideTypingIndicator) window.hideTypingIndicator();
      
      if (imageUrl && window.currentConversation === person) {
        person.conversationHistory.push({
          sender: 'npc',
          type: 'image',
          message: messageText,
          imageUrl: imageUrl,
          timestamp: Date.now()
        });
        
        if (window.updateConversationDisplay) window.updateConversationDisplay();
      }
    }).catch(error => {
      console.error("Failed to generate NPC image:", error);
      if (window.hideTypingIndicator) window.hideTypingIndicator();
    });
  }

  // Send random NPC message
  sendRandomNPCMessage(person) {
    if (!person.conversationHistory) {
      person.conversationHistory = [];
    }
    
    const greetings = [
      "Hey! How's your day going? 😊",
      "Thinking of you! What are you up to?",
      "Hope you're having a great day! 🌟",
      "Random question: what's your favorite thing about today?",
      "Just wanted to say hi! 👋",
      "Missing our conversations! How have you been?"
    ];
    
    const message = greetings[Math.floor(Math.random() * greetings.length)];
    
    person.conversationHistory.push({
      sender: 'npc',
      message: message,
      timestamp: Date.now()
    });
    
    person.unreadMessages = (person.unreadMessages || 0) + 1;
    person.lastMessage = message;
    
    // Update phone home screen if it's currently open
    if (window.updatePhoneHomeIfOpen) window.updatePhoneHomeIfOpen();
  }

  // Render NSFW content (if enabled)
  async renderNSFWContent(npcId) {
    if (!window.player || !window.player.nsfwEnabled) {
      alert("NSFW content is disabled. Enable it in settings to view this content.");
      return;
    }
    
    let npc = window.npcs.find(n => n.id === npcId);
    if (!npc) return;
    
    // Enhance profile if not already done
    if (!npc.isDetailedProfileGenerated) {
      await this.enhanceNPCProfile(npc);
    }
    
    // Generate NSFW image for NPC if not already generated
    if (!npc.nsfwImageURL && npc.romanceScore > 50) {
      try {
        const privatePhotoMessages = [
          "Setting up lighting",
          "Adjusting camera settings",
          "Creating artistic composition",
          "Capturing the moment",
          "Processing images",
          "Adding final touches"
        ];
        if (window.showLoadingCycling) window.showLoadingCycling(privatePhotoMessages, 1400);
        
        // This is just a placeholder - in a real app, you'd need to ensure this is appropriate and legal
        const nsfwPrompt = `Artistic portrait of a ${npc.gender} with clothes, tasteful boudoir photography style, elegant lighting`;
        npc.nsfwImageURL = await window.generateImage(nsfwPrompt);
        
        if (window.hideLoading) window.hideLoading();
      } catch (error) {
        console.error("Failed to generate NSFW image:", error);
        if (window.hideLoading) window.hideLoading();
      }
    }
    
    let nsfwHtml = `
      <div id="nsfwContentCtn">
        <h1>Private Photos - ${npc.name}</h1>
        
        <div id="nsfwImagesCtn" style="display:flex; flex-wrap:wrap; gap:20px; justify-content:center;">
          ${npc.romanceScore > 50 && npc.nsfwImageURL ? 
            `<div style="width:300px; height:400px; background-image:url('${npc.nsfwImageURL}'); background-size:cover; background-position:center;"></div>` : 
            npc.romanceScore > 50 ?
            `<div style="width:300px; height:400px; background:#ddd; display:flex; justify-content:center; align-items:center;">
              <p>Suggestive Photo</p>
            </div>` : ''
          }
          
          ${npc.romanceScore < 50 ? 
            `<p>Your relationship with ${npc.name} isn't close enough yet for them to share private photos.</p>` : ''
          }
        </div>
        
        <button onclick="showMessages(${npcId})" style="margin-top:20px;">Back to Messages</button>
      </div>
    `;
    
    if (window.mainContainer) {
      window.mainContainer.innerHTML = nsfwHtml;
    }
  }

  // View NSFW content
  viewNSFWContent(npcId) {
    this.renderNSFWContent(npcId);
  }

  // Render messages with a specific NPC
  async renderMessages(npcId) {
    let npc = window.npcs.find(n => n.id === npcId);
    if (!npc) return;
    
    // Enhance profile if not already done
    if (!npc.isDetailedProfileGenerated) {
      await this.enhanceNPCProfile(npc);
    }
    
    // Note: Image generation is now handled by enhanceNPCProfile
    
    // Generate some fake messages based on relationship level
    let messages = [];
    let messageCount = Math.floor(npc.friendshipScore / 10) + 1;
    
    for (let i = 0; i < messageCount; i++) {
      let isPlayer = i % 2 === 0;
      let messageTime = window.getRandomTime ? window.getRandomTime() : "12:00 PM";
      
      let messageContent = "";
      if (isPlayer) {
        messageContent = this.getRandomPlayerMessage(npc);
      } else {
        messageContent = this.getRandomNPCMessage(npc);
      }
      
      messages.push({
        sender: isPlayer ? "You" : npc.name,
        content: messageContent,
        time: messageTime
      });
    }
    
    let messagesHtml = `
      <div id="messagesCtn">
        <h1>Messages with ${npc.name}</h1>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:10px; background:#f0f0f0; border-radius:5px;">
          <div>Money: $${window.player.money}</div>
          <div>Energy: ${window.player.energy}/100</div>
          <div>Happiness: ${window.player.happiness}/100</div>
        </div>
        
        <div style="display:flex; gap:20px; margin-bottom:20px;">
          <div style="width:80px;">
            ${npc.imageUrl ? 
              `<div class="npc-image" data-npc-id="${npc.id}" style="background-image:url('${npc.imageUrl}'); width:80px; height:80px;"></div>` :
              `<div class="npc-image" data-npc-id="${npc.id}" style="background:#f0f0f0; width:80px; height:80px; display:flex; justify-content:center; align-items:center; color:#666; font-style:italic; font-size:10px; text-align:center;">
                Loading...
              </div>`
            }
          </div>
          <div>
            <h2>${npc.name}</h2>
            <p>Friendship: ${npc.friendshipScore}/100 | Romance: ${npc.romanceScore}/100</p>
          </div>
        </div>
        
        <div id="chatHistoryCtn" style="height:400px; overflow-y:auto; background:#f8f8f8; padding:15px; border-radius:5px; margin-bottom:20px;">
          ${messages.map(msg => 
            `<div style="margin:10px 0; ${msg.sender === 'You' ? 'text-align:right;' : ''}">
              <div style="display:inline-block; max-width:70%; background:${msg.sender === 'You' ? '#DCF8C6' : 'white'}; padding:10px; border-radius:10px;">
                <p style="margin:0; font-weight:bold;">${msg.sender}</p>
                <p style="margin:0;">${msg.content}</p>
                <p style="margin:0; font-size:0.8em; color:#888; text-align:right;">${msg.time}</p>
              </div>
            </div>`
          ).join('')}
        </div>
        
        <div id="messagingControlsCtn" style="display:flex; gap:10px;">
          <input type="text" id="messageInput" style="flex:1; padding:10px; border-radius:5px; border:1px solid #ddd;" placeholder="Type a message...">
          <button onclick="sendAIMessage(${npcId})">Send</button>
        </div>
        
        <button onclick="returnToPC()" style="margin-top:20px;">Back to PC</button>
      </div>
    `;
    
    if (window.mainContainer) {
      window.mainContainer.innerHTML = messagesHtml;
      
      // Scroll to bottom of chat history
      const chatHistoryCtn = document.getElementById('chatHistoryCtn');
      if (chatHistoryCtn) {
        chatHistoryCtn.scrollTop = chatHistoryCtn.scrollHeight;
      }
    }
  }

  // Send message with AI response
  async sendAIMessage(npcId) {
    const npc = window.npcs.find(n => n.id === npcId);
    if (!npc) return;
    
    // Enhance profile if not already done
    if (!npc.isDetailedProfileGenerated) {
      await this.enhanceNPCProfile(npc);
    }
    
    const messageInput = document.getElementById('messageInput');
    const chatHistoryCtn = document.getElementById('chatHistoryCtn');
    if (!messageInput || !chatHistoryCtn) return;
    
    const messageText = messageInput.value.trim();
    if (messageText === "") return;
    
    // Add player message to chat
    const playerMsgHtml = `
      <div style="margin:10px 0; text-align:right;">
        <div style="display:inline-block; max-width:70%; background:#DCF8C6; padding:10px; border-radius:10px;">
          <p style="margin:0; font-weight:bold;">You</p>
          <p style="margin:0;">${messageText}</p>
          <p style="margin:0; font-size:0.8em; color:#888; text-align:right;">${window.getCurrentTime ? window.getCurrentTime() : "12:00 PM"}</p>
        </div>
      </div>
    `;
    
    chatHistoryCtn.innerHTML += playerMsgHtml;
    
    // Clear input
    messageInput.value = "";
    
    // Scroll to bottom
    chatHistoryCtn.scrollTop = chatHistoryCtn.scrollHeight;
    
    // Generate AI response
    try {
      const response = await this.generateNPCResponse(npc, messageText, 'message');
      
      // Friendship/romance gain from messaging
      npc.friendshipScore = Math.min(100, npc.friendshipScore + 1);
      if (npc.romanceScore > 0) {
        npc.romanceScore = Math.min(100, npc.romanceScore + 0.5);
      }
      
      // Add NPC response to chat
      const npcMsgHtml = `
        <div style="margin:10px 0;">
          <div style="display:inline-block; max-width:70%; background:white; padding:10px; border-radius:10px;">
            <p style="margin:0; font-weight:bold;">${npc.name}</p>
            <p style="margin:0;">${response}</p>
            <p style="margin:0; font-size:0.8em; color:#888; text-align:right;">${window.getCurrentTime ? window.getCurrentTime() : "12:00 PM"}</p>
          </div>
        </div>
      `;
      
      chatHistoryCtn.innerHTML += npcMsgHtml;
      
      // Speak NPC response
      if (window.speakText) window.speakText(response);
      
      // NSFW content check
      if (window.player.nsfwEnabled && npc.romanceScore > 70 && 
          (messageText.toLowerCase().includes("sexy") || messageText.toLowerCase().includes("hot") || 
           messageText.toLowerCase().includes("pic") || messageText.toLowerCase().includes("photo"))) {
        
        // Add button to view NSFW content after a short delay
        setTimeout(() => {
          chatHistoryCtn.innerHTML += `
            <div style="margin:10px 0; text-align:center;">
              <button onclick="viewNSFWContent(${npc.id})">View Private Photos</button>
            </div>
          `;
          
          // Scroll to bottom
          chatHistoryCtn.scrollTop = chatHistoryCtn.scrollHeight;
        }, 1000);
      }
      
      // Scroll to bottom
      chatHistoryCtn.scrollTop = chatHistoryCtn.scrollHeight;
    } catch (error) {
      console.error("Failed to generate NPC response:", error);
      
      // Add generic response if AI fails
      const fallbackResponse = "Sorry, I'm having trouble with my phone. Let's talk later!";
      
      const npcMsgHtml = `
        <div style="margin:10px 0;">
          <div style="display:inline-block; max-width:70%; background:white; padding:10px; border-radius:10px;">
            <p style="margin:0; font-weight:bold;">${npc.name}</p>
            <p style="margin:0;">${fallbackResponse}</p>
            <p style="margin:0; font-size:0.8em; color:#888; text-align:right;">${window.getCurrentTime ? window.getCurrentTime() : "12:00 PM"}</p>
          </div>
        </div>
      `;
      
      chatHistoryCtn.innerHTML += npcMsgHtml;
      chatHistoryCtn.scrollTop = chatHistoryCtn.scrollHeight;
    }
    
    // Social skill gain from messaging
    if (window.player.skills) {
      window.player.skills.social += 0.02;
      window.player.skills.social = Math.min(10, window.player.skills.social);
    }
    
    // Energy cost
    window.player.energy = Math.max(0, window.player.energy - 1);
    
    // Small happiness gain
    window.player.happiness = Math.min(100, window.player.happiness + 1);
    
    // Advance time slightly (less than a full activity)
    if (window.advanceTime) window.advanceTime(0.5);
  }

  // Show messages with NPC (wrapper)
  showMessages(npcId) {
    this.renderMessages(npcId);
  }

  // Get random player message
  getRandomPlayerMessage(npc) {
    const messages = [
      "Hey, how are you doing?",
      "What's up?",
      "How's your day going?",
      "Are you free today?",
      "Want to hang out sometime?",
      "What are you up to?",
      "How's work?",
      "Nice talking to you!",
      "See you around!",
      "Take care!"
    ];
    
    return messages[Math.floor(Math.random() * messages.length)];
  }

  // Get random NPC message
  getRandomNPCMessage(npc) {
    const messages = [
      `Hi ${window.player ? window.player.name : 'there'}! I'm doing well, thanks for asking.`,
      "Not much, just enjoying the day!",
      "Pretty good! How about you?",
      "I might be free later. What did you have in mind?",
      "That sounds fun! Let me check my schedule.",
      "Just relaxing at home. You?",
      "Work's been busy but good. Thanks for asking!",
      "Likewise! It's always nice chatting with you.",
      "See you soon!",
      "You too! Talk to you later."
    ];
    
    return messages[Math.floor(Math.random() * messages.length)];
  }

  // Generate initial NPCs with basic profiles
  generateNPCs() {
    console.log("Generating initial NPCs...");
    
    // Clear existing NPCs
    window.npcs = [];
    
    // Clear NPC pools from all locations
    if (window.locations) {
      window.locations.forEach(location => {
        if (location.npcPool) location.npcPool = [];
      });
    }
    
    // Clear NPC pools from all district sub-locations
    if (window.cityDistricts) {
      Object.keys(window.cityDistricts).forEach(districtId => {
        const district = window.cityDistricts[districtId];
        Object.keys(district.subLocations).forEach(subLocName => {
          const subLoc = district.subLocations[subLocName];
          if (subLoc.npcs) subLoc.npcs = [];
        });
      });
    }
    
    // Generate initial pool of NPCs for main locations
    for (let i = 0; i < 30; i++) {
      const npc = this.generateBasicNPC(i);
      window.npcs.push(npc);
      
      // Add NPC to their location's pool if they're in a main location
      if (window.locations) {
        const location = window.locations.find(loc => loc.name === npc.location);
        if (location) {
          if (!location.npcPool) location.npcPool = [];
          location.npcPool.push(npc.id);
        }
      }
      
      // NOTE: Image generation moved to first interaction
      // This ensures we don't generate all images at once
    }
    
    console.log("Initial NPCs generated successfully!");
    
    // Upgrade NPCs with enhanced memory system
    if (window.upgradeNPCsWithEnhancedMemory) {
      window.upgradeNPCsWithEnhancedMemory();
      console.log("NPCs upgraded with enhanced memory system!");
    }
  }

  // Generate basic NPC profile
  generateBasicNPC(id) {
    const genders = ["Male", "Female"];
    const firstNamesMale = ["James", "John", "Robert", "Michael", "David", "William", "Richard", "Joseph", "Thomas", "Christopher", "Charles", "Daniel", "Matthew", "Anthony", "Mark", "Donald", "Steven", "Paul", "Andrew", "Joshua"];
    const firstNamesFemale = ["Mary", "Patricia", "Jennifer", "Linda", "Elizabeth", "Barbara", "Susan", "Jessica", "Sarah", "Karen", "Lisa", "Nancy", "Betty", "Helen", "Sandra", "Donna", "Carol", "Ruth", "Sharon", "Michelle"];
    const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"];
    
    const jobs = ["Teacher", "Engineer", "Doctor", "Artist", "Chef", "Nurse", "Programmer", "Designer", "Writer", "Musician", "Lawyer", "Accountant", "Manager", "Sales Associate", "Barista", "Student"];
    
    const personalityTraits = ["Friendly", "Outgoing", "Shy", "Confident", "Creative", "Analytical", "Compassionate", "Ambitious", "Relaxed", "Energetic"];
    
    const interests = ["Reading", "Movies", "Music", "Sports", "Travel", "Cooking", "Art", "Gaming", "Fitness", "Photography"];
    
    const locationNames = window.locations ? window.locations.map(loc => loc.name) : ["Home", "Park", "Cafe", "Library"];
    
    const gender = genders[Math.floor(Math.random() * genders.length)];
    const firstName = gender === "Male" ? 
      firstNamesMale[Math.floor(Math.random() * firstNamesMale.length)] :
      firstNamesFemale[Math.floor(Math.random() * firstNamesFemale.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    
    const npc = {
      id: id,
      name: `${firstName} ${lastName}`,
      firstName: firstName,
      lastName: lastName,
      gender: gender,
      age: 18 + Math.floor(Math.random() * 47), // 18-65
      job: jobs[Math.floor(Math.random() * jobs.length)],
      personality: [personalityTraits[Math.floor(Math.random() * personalityTraits.length)]],
      interests: [interests[Math.floor(Math.random() * interests.length)]],
      location: locationNames[Math.floor(Math.random() * locationNames.length)],
      friendshipScore: 0,
      romanceScore: 0,
      relationshipStatus: "single",
      conversationHistory: [],
      messageHistory: [],
      gallery: [],
      
      // Enhanced memory and AI personality system
      memorySystem: {
        personalDetails: {},
        conversationTopics: [],
        sharedExperiences: [],
        emotionalHistory: [],
        preferences: {},
        memories: []
      },
      
      // Image generation will be handled on first interaction
      imageUrl: null,
      isDetailedProfileGenerated: false
    };
    
    return npc;
  }

  // Update interface stats for NPC interactions
  updateInterfaceStats(npc) {
    if (window.statsBarCtn) {
      window.statsBarCtn.innerHTML = `
        <div>Money: $${window.player.money}</div>
        <div>Energy: ${window.player.energy}/100</div>
        <div>Health: ${window.player.health}/100</div>
        <div>Happiness: ${window.player.happiness}/100</div>
      `;
    }
    
    // Update relationship display if available
    if (npc && window.document.getElementById('relationshipDisplay')) {
      const relationshipDisplay = window.document.getElementById('relationshipDisplay');
      relationshipDisplay.innerHTML = `
        <p>Friendship: ${npc.friendshipScore}/100</p>
        <p>Romance: ${npc.romanceScore}/100</p>
      `;
    }
  }

  // Render NPC list for locations
  renderNPCList(npcList, title = "People Nearby") {
    let npcListHtml = `<h2>${title}</h2><div class="npc-list">`;
    
    npcList.forEach(npcId => {
      const npc = window.npcs.find(n => n.id === npcId);
      if (npc) {
        npcListHtml += `
          <div class="npc-item" onclick="renderNPCInteraction(${npc.id})">
            <div class="npc-avatar">
              ${npc.imageUrl ? 
                `<img src="${npc.imageUrl}" alt="${npc.name}" style="width:50px;height:50px;border-radius:50%;object-fit:cover;">` :
                `<div style="width:50px;height:50px;border-radius:50%;background:#ddd;display:flex;align-items:center;justify-content:center;font-size:12px;">${npc.name.charAt(0)}</div>`
              }
            </div>
            <div class="npc-info">
              <h4>${npc.name}</h4>
              <p>${npc.job} | Age ${npc.age}</p>
              <p>Friendship: ${npc.friendshipScore}/100</p>
            </div>
          </div>
        `;
      }
    });
    
    npcListHtml += `</div>`;
    return npcListHtml;
  }

  // Start conversation with NPC
  startConversation(npcId) {
    const npc = window.npcs.find(n => n.id === npcId);
    if (!npc) {
      console.error("NPC not found:", npcId);
      return;
    }
    
    // Use the existing renderNPCInteraction function if available
    if (window.renderNPCInteraction) {
      window.renderNPCInteraction(npcId);
    } else {
      // Fallback to showing messages
      this.showMessages(npcId);
    }
  }

  // Give gift to NPC (unified function)
  giveGift(npcId, itemId) {
    const npc = window.npcs.find(n => n.id === npcId);
    if (!npc) {
      console.error("NPC not found:", npcId);
      return;
    }
    
    // Find item in player inventory or item database
    let itemData = null;
    if (window.player && window.player.inventory) {
      itemData = window.player.inventory.find(item => item.id === itemId);
    }
    
    // If not in inventory, check global item database
    if (!itemData && window.itemsDB && window.itemsDB.items) {
      itemData = window.itemsDB.items.find(item => item.id === itemId);
    }
    
    if (!itemData) {
      console.error("Item not found:", itemId);
      if (window.showMessage) window.showMessage("Item not found!");
      return;
    }
    
    // Check if player has the item
    if (window.player && window.player.inventory) {
      const playerHasItem = window.player.inventory.some(item => item.id === itemId);
      if (!playerHasItem) {
        if (window.showMessage) window.showMessage("You don't have this item!");
        return;
      }
      
      // Remove item from player inventory
      window.player.inventory = window.player.inventory.filter(item => item.id !== itemId);
    }
    
    // Apply gift effects
    if (itemData.effect) {
      if (itemData.effect.friendshipBoost) {
        npc.friendshipScore = Math.min(100, npc.friendshipScore + itemData.effect.friendshipBoost);
      }
      if (itemData.effect.romanceBoost) {
        npc.romanceScore = Math.min(100, npc.romanceScore + itemData.effect.romanceBoost);
      }
    }
    
    // Generate response
    const response = this.generateGiftResponse(npc, itemData);
    
    // Show response
    if (window.showMessage) {
      window.showMessage(`${npc.name}: ${response}`);
    }
    
    // Update UI if available
    this.updateInterfaceStats(npc);
  }

  // Generate gift response from NPC
  generateGiftResponse(npc, itemData) {
    const responses = this.getGiftResponseText(npc, itemData);
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // Get gift response text based on item and NPC
  getGiftResponseText(npc, itemData) {
    const genericPositive = [
      "Thank you so much! This is really thoughtful.",
      "Wow, this is amazing! I really appreciate it.",
      "You're so sweet! Thank you.",
      "This is perfect! How did you know?",
      "I love it! Thank you for thinking of me."
    ];
    
    const genericNeutral = [
      "Oh, thank you! That's nice of you.",
      "Thanks, I appreciate the gesture.",
      "How thoughtful of you, thank you.",
      "That's very kind, thank you."
    ];
    
    // Check if item matches NPC interests/personality
    if (itemData.effect && itemData.effect.npcAffinityTags) {
      const matchesInterests = itemData.effect.npcAffinityTags.some(tag => 
        npc.interests && npc.interests.some(interest => 
          interest.toLowerCase().includes(tag.toLowerCase())
        )
      );
      
      if (matchesInterests) {
        return [
          "This is exactly what I was hoping for! You know me so well!",
          "Perfect! This is right up my alley!",
          "You remembered what I like! This means so much to me.",
          "This is incredible! You have great taste!"
        ];
      }
    }
    
    // Romance-specific responses
    if (itemData.effect && itemData.effect.romanceBoost > 5 && npc.romanceScore > 30) {
      return [
        "This is so romantic! You're making me blush...",
        "You're so thoughtful... this really touches my heart.",
        "I'm so lucky to have someone like you who cares.",
        "This is beautiful... just like this moment with you."
      ];
    }
    
    // Return appropriate response level
    if (npc.friendshipScore > 50) {
      return genericPositive;
    } else {
      return genericNeutral;
    }
  }

  // Enhanced NPC Profile Management Functions
  
  // Enhance NPC with detailed AI-generated profile (called on first interaction)
  async enhanceNPCProfile(npc) {
    if (npc.isDetailedProfileGenerated) {
      return; // Already enhanced
    }
    
    try {
      window.showLoading("Loading Character Profile. Please be patient. This only happens the first time you talk to each NPC");
      
      // Use AI to generate a complete character profile
      const characterPrompt = \`Generate a detailed character profile for a life simulation game. Create a realistic person with depth and consistency.

Name: \${npc.name}
Gender: \${npc.gender}
Age: \${npc.age}
Current Job: \${npc.job}
Current Personality: \${npc.personality.join(', ')}
Current Interests: \${npc.interests.join(', ')}

Enhance this character with MORE detail. Provide the following information in this exact format:

PHYSICAL: [Detailed physical description including: height, build, hair color/style, eye color, skin tone, distinctive features, general attractiveness, style of dress/fashion sense. Be specific enough for consistent image generation.]
BACKGROUND: [2-3 sentences about their history, family, where they're from]
LIVING: [Where/how they live - apartment, house, with roommates, etc.]
GOALS: [What they're working toward or dream of]
COMMUNICATION: [How they text/talk - formal, casual, uses lots of emojis, etc.]
RELATIONSHIP_STATUS: [single, it's complicated, dating someone, etc.]

Make this person feel real and unique with their own story and personality.\`;

      const characterData = await window.generateText(characterPrompt);
      
      // Parse the AI response and update the NPC
      const lines = characterData.split('\n').filter(line => line.trim());
      
      lines.forEach(line => {
        const [key, ...valueParts] = line.split(':');
        const value = valueParts.join(':').trim();
        
        switch (key.toUpperCase()) {
          case 'PHYSICAL':
            npc.physicalDescription = value;
            npc.imagePrompt = \`Portrait photo of a \${npc.gender}, \${value}\`;
            break;
          case 'BACKGROUND':
            npc.background = value;
            break;
          case 'LIVING':
            npc.livingSituation = value;
            break;
          case 'GOALS':
            npc.goals = value;
            break;
          case 'COMMUNICATION':
            npc.communicationStyle = value;
            break;
          case 'RELATIONSHIP_STATUS':
            npc.currentRelationshipStatus = value;
            break;
        }
      });
      
      // Note: We no longer generate images here
      // Image prompt is prepared but actual image generation happens in interactWithNPC
      // This separates profile generation from image generation for better performance
      
      // Mark as enhanced
      npc.isDetailedProfileGenerated = true;
      
      // Ensure this NPC has the enhanced memory system
      this.enhanceNPCMemorySystem(npc);
      
      window.hideLoading();
      
    } catch (error) {
      console.error("Failed to enhance NPC profile:", error);
      window.hideLoading();
      // If enhancement fails, just keep the basic profile
      npc.isDetailedProfileGenerated = true; // Mark as attempted so we don't try again
    }
  }

  // Parse character profile from AI response
  parseCharacterProfile(aiResponse, id, gender) {
    const lines = aiResponse.split('\n').filter(line => line.trim());
    const profile = {
      id: id,
      gender: gender,
      friendshipScore: 0,
      romanceScore: 0,
      imageUrl: null,
      nsfwImageURL: null,
      conversationHistory: [],
      hasPhoneNumber: false,
      lastMessageTime: null,
      lastMessage: null,
      unreadMessages: 0,
      mood: "neutral",
      relationshipStatus: "stranger",
      gallery: [], // Store all images related to this character
      birthday: this.generateRandomBirthday(),
      socialCircle: [], // Will be populated later
      fears: [], // Will be added through interactions
      memories: [] // Important conversation moments
    };
    
    // Parse each field from AI response
    lines.forEach(line => {
      const [key, ...valueParts] = line.split(':');
      const value = valueParts.join(':').trim();
      
      switch (key.toUpperCase()) {
        case 'NAME':
          profile.name = value;
          break;
        case 'AGE':
          profile.age = parseInt(value) || (18 + Math.floor(Math.random() * 18));
          break;
        case 'OCCUPATION':
          profile.job = value;
          break;
        case 'PHYSICAL':
          profile.physicalDescription = value;
          // Generate image prompt from physical description
          profile.imagePrompt = \`Portrait photo of a \${gender}, \${value}\`;
          break;
        case 'PERSONALITY':
          profile.personality = value.split(',').map(trait => trait.trim());
          break;
        case 'BACKGROUND':
          profile.background = value;
          break;
        case 'LIVING':
          profile.livingSituation = value;
          break;
        case 'INTERESTS':
          profile.interests = value.split(',').map(interest => interest.trim());
          break;
        case 'GOALS':
          profile.goals = value;
          break;
        case 'COMMUNICATION':
          profile.communicationStyle = value;
          break;
        case 'RELATIONSHIP_STATUS':
          profile.currentRelationshipStatus = value;
          break;
        case 'FAVORITE_LOCATION':
          profile.location = value;
          break;
      }
    });
    
    // Set defaults if parsing failed
    if (!profile.name) profile.name = this.generateRandomName(gender);
    if (!profile.age) profile.age = 18 + Math.floor(Math.random() * 18);
    if (!profile.job) profile.job = this.getRandomJob();
    if (!profile.physicalDescription) profile.physicalDescription = this.generateBasicPhysicalDescription(gender);
    if (!profile.personality || profile.personality.length === 0) profile.personality = this.getRandomPersonality();
    if (!profile.interests || profile.interests.length === 0) profile.interests = this.getRandomInterests();
    if (!profile.location) profile.location = this.getRandomLocation();
    
    return profile;
  }

  // Enhanced NPC generation with preset characteristics
  generateEnhancedNPC(id, firstName, lastName, gender, age, preset, location) {
    const npc = {
      id: id,
      name: \`\${firstName} \${lastName}\`,
      gender: gender,
      age: age,
      personality: preset.personality || this.getRandomPersonality(),
      interests: preset.interests || this.getRandomInterests(),
      job: preset.job || this.getRandomJob(location),
      physicalDescription: this.generateEnhancedPhysicalDescription(gender, preset),
      background: preset.background || "A person with an interesting story to tell.",
      livingSituation: preset.livingSituation || "Lives in a cozy place nearby.",
      goals: preset.goals || "Working toward their dreams.",
      communicationStyle: preset.communicationStyle || "Friendly and casual.",
      currentRelationshipStatus: preset.relationshipStatus || "single",
      friendshipScore: 0,
      romanceScore: 0,
      location: location,
      imageUrl: null,
      nsfwImageURL: null,
      conversationHistory: [],
      hasPhoneNumber: false,
      lastMessageTime: null,
      lastMessage: null,
      unreadMessages: 0,
      mood: preset.mood || this.getRandomMood(),
      relationshipStatus: "stranger",
      gallery: [],
      birthday: this.generateRandomBirthday(),
      socialCircle: [],
      fears: preset.fears || this.getRandomFears(),
      memories: [],
      traits: preset.personality || this.getRandomTraits(3),
      isDetailedProfileGenerated: false
    };
    
    return npc;
  }

  // NPC Helper Functions
  
  // Get random mood
  getRandomMood() {
    const moods = ["happy", "neutral", "focused", "tired", "excited", "sad", "stressed", "relaxed"];
    return moods[Math.floor(Math.random() * moods.length)];
  }
  
  // Get random fears
  getRandomFears() {
    const fears = ["heights", "spiders", "public speaking", "failure", "rejection", "darkness", "confined spaces", "loss", "the unknown", "being alone", "illness", "water", "crowds", "change"];
    const count = Math.floor(Math.random() * 3) + 1;
    const result = [];
    
    for (let i = 0; i < count; i++) {
      const fear = fears[Math.floor(Math.random() * fears.length)];
      if (!result.includes(fear)) {
        result.push(fear);
      }
    }
    
    return result;
  }
  
  // Get random traits for quick display
  getRandomTraits(count) {
    const traits = ["friendly", "shy", "ambitious", "creative", "logical", "confident", "anxious", "loyal", "organized", "spontaneous", "stubborn", "empathetic", "analytical", "adventurous", "reserved", "outgoing", "meticulous", "laid-back", "witty", "serious", "compassionate", "competitive", "patient", "impatient", "diplomatic", "blunt", "optimistic", "pessimistic", "curious", "cautious"];
    
    const result = [];
    
    for (let i = 0; i < count; i++) {
      const trait = traits[Math.floor(Math.random() * traits.length)];
      if (!result.includes(trait)) {
        result.push(trait);
      }
    }
    
    return result;
  }
  
  // Generate enhanced physical description based on preset
  generateEnhancedPhysicalDescription(gender, preset) {
    if (preset.physicalDescription) {
      return preset.physicalDescription;
    }
    
    return this.generateBasicPhysicalDescription(gender);
  }
  
  // Helper functions for character generation
  generateRandomName(gender) {
    const namesMale = ["Alex", "Blake", "Casey", "Drew", "Elliot", "Finley", "Gray", "Hunter", "Ivan", "Jude"];
    const namesFemale = ["Aria", "Bella", "Chloe", "Diana", "Emma", "Fiona", "Grace", "Hannah", "Iris", "Julia"];
    const surnames = ["Anderson", "Brooks", "Clarke", "Evans", "Foster", "Griffin", "Hayes", "Knight", "Lane", "Morgan"];
    
    const firstNames = gender === "male" ? namesMale : namesFemale;
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = surnames[Math.floor(Math.random() * surnames.length)];
    
    return \`\${firstName} \${lastName}\`;
  }
  
  generateBasicPhysicalDescription(gender) {
    const heights = gender === "male" ? ["tall", "average height", "slightly tall"] : ["petite", "average height", "tall"];
    const builds = ["slim", "athletic", "curvy", "fit", "lean", "muscular", "stocky", "average", "lithe"];
    const hairColors = ["blonde", "brown", "black", "red", "dark brown", "light brown", "auburn", "gray", "white", "ginger", "platinum blonde"];
    const eyeColors = ["blue", "brown", "green", "hazel", "gray", "amber", "black", "light blue", "dark brown", "violet", "golden", "silver", "red"];
    
    const height = heights[Math.floor(Math.random() * heights.length)];
    const build = builds[Math.floor(Math.random() * builds.length)];
    const hair = hairColors[Math.floor(Math.random() * hairColors.length)];
    const eyes = eyeColors[Math.floor(Math.random() * eyeColors.length)];
    
    return \`\${height} with a \${build} build, \${hair} hair, and \${eyes} eyes\`;
  }
  
  getRandomPersonality() {
    const traits = ["shy", "outgoing", "flirty", "serious", "funny", "artistic", "athletic", "nerdy", "adventurous", "caring", "ambitious", "laid-back", "intellectual", "creative", "friendly", "mysterious", "confident", "optimistic", "pessimistic", "romantic", "practical", "spiritual", "down-to-earth", "quirky", "sensitive", "passionate", "analytical", "impulsive", "organized", "spontaneous", "perfectionist", "easy-going", "dramatic", "realistic", "idealistic", "humorous", "serene", "intense", "thoughtful", "curious", "observant", "empathetic", "independent", "loyal", "trusting", "skeptical", "open-minded", "reserved", "expressive", "adventurous", "cautious", "daring", "pragmatic", "philosophical", "playful", "serious-minded"];
    const count = 2 + Math.floor(Math.random() * 3);
    const selected = [];
    
    for (let i = 0; i < count; i++) {
      const trait = traits[Math.floor(Math.random() * traits.length)];
      if (!selected.includes(trait)) {
        selected.push(trait);
      }
    }
    
    return selected;
  }
  
  getRandomInterests() {
    const interests = ["art", "music", "reading", "gaming", "sports", "cooking", "dancing", "travel", "photography", "fitness", "movies", "technology", "fashion", "gardening", "writing", "hiking", "swimming", "yoga", "meditation", "theater", "crafts", "volunteering", "socializing", "learning", "science", "history", "nature", "animals", "food", "wine", "coffee", "shopping", "business", "investing", "politics", "philosophy", "psychology", "spirituality", "adventure", "exploring", "collecting", "building", "designing", "creating", "performing", "teaching", "helping others"];
    const count = 3 + Math.floor(Math.random() * 4);
    const selected = [];
    
    for (let i = 0; i < count; i++) {
      const interest = interests[Math.floor(Math.random() * interests.length)];
      if (!selected.includes(interest)) {
        selected.push(interest);
      }
    }
    
    return selected;
  }

  getRandomJob(location) {
    const jobs = {
      "Downtown": ["barista", "retail associate", "waitress", "bartender", "shop owner", "artist", "musician", "dancer", "street performer", "food truck operator"],
      "Financial District": ["banker", "accountant", "lawyer", "consultant", "financial advisor", "insurance agent", "real estate agent", "business analyst", "marketing manager", "corporate executive"],
      "Cultural District": ["museum curator", "gallery owner", "theater director", "musician", "writer", "journalist", "librarian", "art teacher", "critic", "documentary filmmaker"],
      "Suburban Zone": ["teacher", "nurse", "dentist", "veterinarian", "real estate agent", "stay-at-home parent", "small business owner", "contractor", "landscaper", "personal trainer"],
      "Rural Outskirts": ["farmer", "rancher", "carpenter", "mechanic", "truck driver", "park ranger", "wildlife biologist", "outdoor guide", "craftsperson", "small town shopkeeper"]
    };
    
    const generalJobs = ["student", "freelancer", "consultant", "entrepreneur", "cashier", "server", "cook", "driver", "clerk", "assistant", "technician", "specialist"];
    
    if (location && jobs[location]) {
      // 70% chance of location-appropriate job
      if (Math.random() < 0.7) {
        const locationJobs = jobs[location];
        return locationJobs[Math.floor(Math.random() * locationJobs.length)];
      }
    }
    
    // Fallback to general jobs
    return generalJobs[Math.floor(Math.random() * generalJobs.length)];
  }

  getRandomLocation() {
    const locationNames = ["Downtown", "Financial District", "Cultural District", "Suburban Zone", "Rural Outskirts"];
    return locationNames[Math.floor(Math.random() * locationNames.length)];
  }

  generateRandomBirthday() {
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const month = months[Math.floor(Math.random() * months.length)];
    const day = Math.floor(Math.random() * 28) + 1; // Simplified to avoid date validation
    return \`\${month} \${day}\`;
  }
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NPCSystem;
} else {
  window.NPCSystem = NPCSystem;
}
