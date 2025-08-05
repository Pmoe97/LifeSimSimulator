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
    
    // Handle special requests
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
      let response = '';
      
      if (window.generateText) {
        response = await generateText(prompt);
      } else {
        // Fallback response
        response = this.generateFallbackResponse(npc, playerMessage);
      }
      
      // Add to conversation history
      this.addToConversationHistory(npc, playerMessage, response);
      
      // Update relationship based on message
      this.updateRelationshipFromMessage(npc, playerMessage);
      
      return response;
    } catch (error) {
      console.error('Error generating NPC response:', error);
      return this.generateFallbackResponse(npc, playerMessage);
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
   * Detect message intent using keyword analysis
   */
  async detectMessageIntent(message) {
    const lowerMessage = message.toLowerCase();
    
    let bestMatch = { requestType: 'conversation', confidence: 0 };
    
    // Check each intent type
    for (const [intentType, keywords] of Object.entries(this.messageIntents)) {
      const confidence = this.calculateConfidence(message, keywords);
      
      if (confidence > bestMatch.confidence) {
        bestMatch = { requestType: intentType, confidence };
      }
    }
    
    return bestMatch;
  }
  
  /**
   * Calculate confidence score for message intent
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
      generateSpeechPattern: this.generateSpeechPattern.bind(this)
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
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NPCSystem;
} else {
  window.NPCSystem = NPCSystem;
}
