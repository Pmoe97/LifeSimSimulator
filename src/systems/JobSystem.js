/**
 * JobSystem - Comprehensive job and career management system
 * Handles job searching, career progression, education, training, and work simulation
 */

class JobSystem {
  constructor(gameStateManager, player, uiRenderer) {
    this.gameStateManager = gameStateManager;
    this.player = player;
    this.uiRenderer = uiRenderer;
    
    // Initialize data systems
    this.careerSystem = window.CareerData;
    this.learningSystem = window.LearningData;
    
    this.currentJob = null;
    this.trainingInProgress = false;
    
    this.init();
  }
  
  init() {
    console.log("💼 JobSystem initialized");
  }
  
  // === JOB AVAILABILITY AND FILTERING ===
  
  /**
   * Get all available jobs for current player level and skills
   */
  getAvailableJobs() {
    const availableJobs = [];
    
    Object.values(this.careerSystem.jobCategories).forEach(category => {
      category.jobs.forEach(job => {
        // Check if player meets skill requirements
        let meetsRequirements = true;
        for (let skill in job.skillReqs) {
          if (this.player.skills[skill] < job.skillReqs[skill]) {
            meetsRequirements = false;
            break;
          }
        }
        
        // Check if job is unlocked (either no unlock requirements or player has worked prerequisite jobs)
        let isUnlocked = true;
        if (job.unlocks && job.unlocks.length > 0) {
          // This is a prerequisite job, should be available
        } else {
          // Check if player has worked prerequisite jobs for this one
          const prerequisiteJobs = Object.values(this.careerSystem.jobCategories)
            .flatMap(cat => cat.jobs)
            .filter(j => j.unlocks && j.unlocks.includes(job.id));
          
          if (prerequisiteJobs.length > 0) {
            const hasWorkedPrerequisite = prerequisiteJobs.some(prereq => 
              this.player.career.workHistory.some(work => work.jobId === prereq.id)
            );
            if (!hasWorkedPrerequisite) {
              isUnlocked = false;
            }
          }
        }
        
        if (meetsRequirements && isUnlocked) {
          availableJobs.push(job);
        }
      });
    });
    
    return availableJobs;
  }
  
  /**
   * Filter jobs by category
   */
  filterJobsByCategory(category) {
    const jobCards = document.querySelectorAll('.job-card');
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    // Update active filter button
    filterBtns.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // Show/hide job cards
    jobCards.forEach(card => {
      if (category === 'all' || card.dataset.category === category) {
        card.style.display = 'block';
      } else {
        card.style.display = 'none';
      }
    });
  }
  
  // === RENDERING FUNCTIONS ===
  
  /**
   * Render career center interface
   */
  renderCareerCenter() {
    const availableJobs = this.getAvailableJobs();
    const categories = Object.keys(this.careerSystem.jobCategories);
    
    const careerHtml = `
      <div id="careerCtn">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <h1>🏢 Career Center</h1>
          <button onclick="gameStateManager.navigateTo('Home', 'home'); window.uiRenderer.renderHome()" style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 8px; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.background='#5a6268'" onmouseout="this.style.background='#6c757d'">
            🏠 Back to Home
          </button>
        </div>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:15px; background:#f0f0f0; border-radius:10px;">
          <div><strong>Money:</strong> $${this.player.money}</div>
          <div><strong>Energy:</strong> ${this.player.energy}/100</div>
          <div><strong>Career Level:</strong> ${this.player.career.jobLevel}</div>
          <div><strong>Reputation:</strong> ${this.player.career.reputation}/100</div>
        </div>
        
        <div style="display: flex; gap: 20px; margin-bottom: 20px;">
          <button onclick="jobSystem.showCareerSection('jobs')" class="career-tab-btn active">🔍 Find Jobs</button>
          <button onclick="jobSystem.showCareerSection('education')" class="career-tab-btn">🎓 Education & Training</button>
          <button onclick="jobSystem.showCareerSection('progress')" class="career-tab-btn">📊 My Career</button>
        </div>
        
        <div id="careerContent">
          ${this.renderJobSearch()}
        </div>
      </div>
    `;
    
    document.getElementById('mainContainer').innerHTML = careerHtml;
    this.gameStateManager.navigateTo('Career Center', 'career');
  }
  
  /**
   * Show different career sections
   */
  showCareerSection(section) {
    const contentDiv = document.getElementById('careerContent');
    const tabs = document.querySelectorAll('.career-tab-btn');
    
    // Update active tab
    tabs.forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    
    switch(section) {
      case 'jobs':
        contentDiv.innerHTML = this.renderJobSearch();
        break;
      case 'education':
        contentDiv.innerHTML = this.renderEducationTraining();
        break;
      case 'progress':
        contentDiv.innerHTML = this.renderCareerProgress();
        break;
    }
  }
  
  /**
   * Render job search interface
   */
  renderJobSearch() {
    const availableJobs = this.getAvailableJobs();
    const categories = Object.keys(this.careerSystem.jobCategories);
    
    return `
      <div class="job-search-container">
        <h2>Available Positions</h2>
        
        <div class="filter-tabs" style="margin-bottom: 20px;">
          <button onclick="jobSystem.filterJobsByCategory('all')" class="filter-btn active">All Jobs</button>
          ${categories.map(cat => 
            `<button onclick="jobSystem.filterJobsByCategory('${cat}')" class="filter-btn">
              ${this.careerSystem.jobCategories[cat].icon} ${this.careerSystem.jobCategories[cat].name}
            </button>`
          ).join('')}
        </div>
        
        <div class="jobs-grid" id="jobsGrid">
          ${availableJobs.map(job => this.renderJobCard(job)).join('')}
        </div>
      </div>
    `;
  }
  
  /**
   * Render individual job card
   */
  renderJobCard(job) {
    const category = this.careerSystem.jobCategories[job.category];
    const skillsNeeded = Object.entries(job.skillReqs)
      .map(([skill, level]) => `${skill}: ${level}`)
      .join(', ');
    
    return `
      <div class="job-card" data-category="${job.category}">
        <div class="job-header">
          <h3>${category.icon} ${job.title}</h3>
          <div class="job-level">Level ${job.level}</div>
        </div>
        
        <div class="job-details">
          <p class="job-description">${job.description}</p>
          <div class="job-info">
            <div><strong>💰 Pay:</strong> $${job.payRange[0]}-${job.payRange[1]}</div>
            <div><strong>⚡ Energy:</strong> ${job.energyCost}</div>
            <div><strong>⏱️ Duration:</strong> ${job.duration}h</div>
            <div><strong>📍 Type:</strong> ${job.workType}</div>
          </div>
          <div class="skill-requirements">
            <strong>Skills needed:</strong> ${skillsNeeded}
          </div>
        </div>
        
        <div class="job-actions">
          <button onclick="jobSystem.startNewJob('${job.id}')" class="job-apply-btn">
            Apply for Job
          </button>
        </div>
      </div>
    `;
  }
  
  /**
   * Render combined Education & Training interface
   */
  renderEducationTraining() {
    return `
      <div class="education-training-container">
        <h2>🎓 Education & Training Center</h2>
        <p>Advance your skills through structured learning, formal education, and hands-on training.</p>
        
        <div class="education-tabs">
          <button onclick="jobSystem.showEducationCategory('quick-learning')" class="education-tab-btn active">⚡ Quick Learning</button>
          <button onclick="jobSystem.showEducationCategory('formal-education')" class="education-tab-btn">🎓 Formal Education</button>
          <button onclick="jobSystem.showEducationCategory('specialized-training')" class="education-tab-btn">🛠️ Specialized Training</button>
          <button onclick="jobSystem.showEducationCategory('certifications')" class="education-tab-btn">📜 Certifications</button>
        </div>
        
        <div id="educationContent">
          ${this.renderQuickLearning()}
        </div>
      </div>
    `;
  }
  
  /**
   * Show different education categories
   */
  showEducationCategory(category) {
    const contentDiv = document.getElementById('educationContent');
    const tabs = document.querySelectorAll('.education-tab-btn');
    
    // Update active tab
    tabs.forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    
    switch(category) {
      case 'quick-learning':
        contentDiv.innerHTML = this.renderQuickLearning();
        break;
      case 'formal-education':
        contentDiv.innerHTML = this.renderFormalEducation();
        break;
      case 'specialized-training':
        contentDiv.innerHTML = this.renderSpecializedTraining();
        break;
      case 'certifications':
        contentDiv.innerHTML = this.renderCertifications();
        break;
    }
  }
  
  /**
   * Quick Learning (PC-based and short-term activities)
   */
  renderQuickLearning() {
    return `
      <div class="education-section">
        <h3>⚡ Quick Learning Activities</h3>
        <p>Short-term learning opportunities that can be completed in a few hours. Perfect for skill development and immediate progress.</p>
        
        <div class="learning-subcategories">
          <div class="subcategory-tabs">
            <button onclick="jobSystem.showQuickLearningType('pc')" class="subcategory-btn active">💻 Online Learning</button>
            <button onclick="jobSystem.showQuickLearningType('physical')" class="subcategory-btn">🏃 Physical Training</button>
            <button onclick="jobSystem.showQuickLearningType('social')" class="subcategory-btn">👥 Social Skills</button>
          </div>
          
          <div id="quickLearningContent">
            ${this.renderPCLearning()}
          </div>
        </div>
      </div>
    `;
  }
  
  /**
   * Show different quick learning types
   */
  showQuickLearningType(type) {
    const contentDiv = document.getElementById('quickLearningContent');
    const tabs = document.querySelectorAll('.subcategory-btn');
    
    // Update active tab
    tabs.forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    
    switch(type) {
      case 'pc':
        contentDiv.innerHTML = this.renderPCLearning();
        break;
      case 'physical':
        contentDiv.innerHTML = this.renderPhysicalTraining();
        break;
      case 'social':
        contentDiv.innerHTML = this.renderSocialLearning();
        break;
    }
  }
  
  /**
   * PC-based learning options
   */
  renderPCLearning() {
    return `
      <div class="learning-category">
        <h4>💻 Online Learning & Digital Skills</h4>
        <p>Use your PC to access online courses, tutorials, and practice platforms. Better hardware unlocks more advanced options.</p>
        
        <div class="learning-grid">
          ${this.learningSystem.pcActivities.map(activity => this.renderLearningCard(activity, 'pc')).join('')}
        </div>
      </div>
    `;
  }
  
  /**
   * Physical training options
   */
  renderPhysicalTraining() {
    return `
      <div class="learning-category">
        <h4>🏃 Physical Training & Fitness</h4>
        <p>Improve your physical fitness, health, and stamina through various training activities.</p>
        
        <div class="learning-grid">
          ${this.learningSystem.physicalActivities.map(activity => this.renderLearningCard(activity, 'physical')).join('')}
        </div>
      </div>
    `;
  }
  
  /**
   * Social learning options
   */
  renderSocialLearning() {
    return `
      <div class="learning-category">
        <h4>👥 Social Skills & Communication</h4>
        <p>Develop your interpersonal skills, leadership abilities, and social confidence.</p>
        
        <div class="learning-grid">
          ${this.learningSystem.socialLearning.map(activity => this.renderLearningCard(activity, 'social')).join('')}
        </div>
      </div>
    `;
  }
  
  /**
   * Render learning activity card
   */
  renderLearningCard(activity, category) {
    const canAfford = this.player.money >= activity.cost;
    const meetsRequirements = Object.entries(activity.requirements || {})
      .every(([skill, level]) => this.player.skills[skill] >= level);
    const hasEnergy = this.player.energy >= activity.energyCost;
    
    const isAvailable = canAfford && meetsRequirements && hasEnergy;
    
    return `
      <div class="learning-card ${!isAvailable ? 'disabled' : ''}">
        <div class="card-header">
          <h4>${activity.name}</h4>
          <span class="skill-badge">${activity.skillTarget}</span>
        </div>
        
        <p class="card-description">${activity.description}</p>
        
        <div class="learning-stats">
          <div class="stat-item">
            <span class="stat-icon">🎯</span>
            <span>+${activity.skillGain} ${activity.skillTarget}</span>
          </div>
          <div class="stat-item">
            <span class="stat-icon">💰</span>
            <span>${activity.cost === 0 ? 'Free' : '$' + activity.cost}</span>
          </div>
          <div class="stat-item">
            <span class="stat-icon">⚡</span>
            <span>${activity.energyCost} Energy</span>
          </div>
          <div class="stat-item">
            <span class="stat-icon">⏱️</span>
            <span>${activity.duration}h</span>
          </div>
        </div>
        
        ${!meetsRequirements && Object.keys(activity.requirements).length > 0 ? 
          `<div class="requirements-warning">
            <span class="requirement-icon">⚠️</span>
            Requires: ${Object.entries(activity.requirements)
              .map(([skill, level]) => `${skill} ${level}+`)
              .join(', ')}
          </div>` : ''
        }
        
        <button onclick="jobSystem.startLearningActivity('${activity.id}', '${category}')" 
                ${!isAvailable ? 'disabled' : ''} 
                class="learning-btn ${!isAvailable ? 'btn-disabled' : 'btn-primary'}">
          ${!canAfford ? '💰 Cannot Afford' : 
            !meetsRequirements ? '📚 Skills Too Low' :
            !hasEnergy ? '⚡ Not Enough Energy' : '🚀 Start Learning'}
        </button>
      </div>
    `;
  }
  
  /**
   * Render career progress dashboard
   */
  renderCareerProgress() {
    const workHistory = this.player.career.workHistory || [];
    const enrolledPrograms = this.player.education?.enrolledPrograms || [];
    const completedPrograms = this.player.education?.completedPrograms || [];
    
    return `
      <div class="career-progress-container">
        <h2>📊 My Career Progress</h2>
        
        <div class="progress-tabs">
          <button onclick="jobSystem.showProgressSection('skills')" class="progress-tab-btn active">💪 Skills</button>
          <button onclick="jobSystem.showProgressSection('education')" class="progress-tab-btn">🎓 Education</button>
          <button onclick="jobSystem.showProgressSection('history')" class="progress-tab-btn">📈 Work History</button>
          <button onclick="jobSystem.showProgressSection('achievements')" class="progress-tab-btn">🏆 Achievements</button>
        </div>
        
        <div id="progressContent">
          ${this.renderSkillsSection()}
        </div>
      </div>
    `;
  }
  
  /**
   * Show different progress sections
   */
  showProgressSection(section) {
    const contentDiv = document.getElementById('progressContent');
    const tabs = document.querySelectorAll('.progress-tab-btn');
    
    // Update active tab
    tabs.forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    
    switch(section) {
      case 'skills':
        contentDiv.innerHTML = this.renderSkillsSection();
        break;
      case 'education':
        contentDiv.innerHTML = this.renderEducationSection();
        break;
      case 'history':
        contentDiv.innerHTML = this.renderWorkHistory();
        break;
      case 'achievements':
        contentDiv.innerHTML = this.renderAchievements();
        break;
    }
  }
  
  /**
   * Render skills section
   */
  renderSkillsSection() {
    const skillCategories = {
      technical: ['programming', 'cybersecurity', 'design', 'mathematics'],
      business: ['business', 'leadership', 'social', 'writing'],
      creative: ['art', 'creativity', 'music'],
      physical: ['fitness', 'health', 'athletics']
    };
    
    return `
      <div class="skills-section">
        <h3>💪 Your Skills</h3>
        ${Object.entries(skillCategories).map(([category, skills]) => `
          <div class="skill-category">
            <h4>${category.charAt(0).toUpperCase() + category.slice(1)} Skills</h4>
            <div class="skills-grid">
              ${skills.map(skill => `
                <div class="skill-item">
                  <span class="skill-name">${skill}</span>
                  <div class="skill-bar">
                    <div class="skill-fill" style="width: ${(this.player.skills[skill] || 0) * 10}%"></div>
                  </div>
                  <span class="skill-level">${(this.player.skills[skill] || 0).toFixed(1)}/10</span>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }
  
  // === JOB EXECUTION ===
  
  /**
   * Start a new job from the career system
   */
  async startNewJob(jobId) {
    const job = Object.values(this.careerSystem.jobCategories)
      .flatMap(cat => cat.jobs)
      .find(j => j.id === jobId);
    
    if (!job) return;
    
    this.currentJob = job;
    this.player.career.currentJob = job;
    
    // Render the new job interface
    await this.renderNewJobInterface(job);
  }
  
  /**
   * Render the new job interface
   */
  async renderNewJobInterface(job) {
    const category = this.careerSystem.jobCategories[job.category];
    
    // Generate dynamic job scenario
    let scenario = "";
    try {
      const scenarioPrompt = `
        Create an engaging work scenario for a ${job.title} in a life simulation game.
        Job description: ${job.description}
        Workplace: ${job.workplace}
        Category: ${category.name}
        
        Write a specific, immersive scenario (2-3 sentences) that the player will encounter.
        Make it realistic and relevant to the job. Include details about the task, environment, or challenge.
      `;
      
      window.showLoadingCycling([
        "Starting your workday...",
        "Meeting your supervisor...", 
        "Getting briefed on tasks...",
        "Setting up your workspace..."
      ], 2000);
      
      scenario = await window.generateText(scenarioPrompt);
      window.hideLoading();
    } catch (error) {
      scenario = `You arrive at ${job.workplace} for your ${job.title} position. Your supervisor briefs you on today's tasks and expectations.`;
      window.hideLoading();
    }
    
    const jobHtml = `
      <div id="newJobCtn">
        <h1>${category.icon} ${job.title}</h1>
        
        <div class="job-workplace-info">
          <h2>📍 ${job.workplace}</h2>
          <p><strong>Work Type:</strong> ${job.workType} • <strong>Duration:</strong> ${job.duration} hours</p>
        </div>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:15px; background:#f0f0f0; border-radius:10px;">
          <div><strong>Money:</strong> $${this.player.money}</div>
          <div><strong>Energy:</strong> ${this.player.energy}/100</div>
          <div><strong>Reputation:</strong> ${this.player.career.reputation}/100</div>
        </div>
        
        <div class="job-scenario" style="background:#f8f8f8; padding:20px; border-radius:10px; margin-bottom:20px;">
          <h3>Today's Challenge</h3>
          <p>${scenario}</p>
          
          <div class="job-payment-info">
            <strong>💰 Expected Pay:</strong> $${job.payRange[0]} - $${job.payRange[1]}
            <br><strong>⚡ Energy Required:</strong> ${job.energyCost}
          </div>
        </div>
        
        <div class="job-actions" style="margin-top:20px;">
          <button onclick="jobSystem.executeJob('${job.id}')" class="btn-primary" style="margin-right: 10px;">
            🚀 Start Working
          </button>
          <button onclick="jobSystem.renderCareerCenter()" class="btn-secondary">
            ❌ Leave Job
          </button>
        </div>
      </div>
    `;
    
    document.getElementById('mainContainer').innerHTML = jobHtml;
  }
  
  /**
   * Execute/perform a job
   */
  async executeJob(jobId) {
    const job = Object.values(this.careerSystem.jobCategories)
      .flatMap(cat => cat.jobs)
      .find(j => j.id === jobId);
    
    if (!job) return;
    
    // Deduct energy upfront
    this.player.energy -= job.energyCost;
    
    // Job consists of multiple work stages
    const stages = [
      { name: "Setup & Preparation", weight: 0.2 },
      { name: "Main Work Tasks", weight: 0.5 },
      { name: "Quality Check & Completion", weight: 0.3 }
    ];
    
    let overallPerformance = 0;
    let stageResults = [];
    
    // Show job execution interface
    const executionHtml = `
      <div class="job-execution">
        <h2>🚀 Working: ${job.title}</h2>
        
        <div class="job-progress-container">
          <div class="progress-bar">
            <div class="progress-fill" id="jobProgress" style="width: 0%"></div>
          </div>
          <div class="progress-text" id="progressText">Preparing to work...</div>
        </div>
        
        <div id="jobStages" class="job-stages"></div>
        <div id="jobResults" class="job-results" style="display:none;"></div>
      </div>
    `;
    
    document.getElementById('mainContainer').innerHTML = executionHtml;
    
    // Execute each stage
    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      const stageResult = await this.executeJobStage(job, stage, i + 1, stages.length);
      stageResults.push(stageResult);
      overallPerformance += stageResult.performance * stage.weight;
    }
    
    // Complete the job
    await this.completeNewJob(job, overallPerformance, stageResults);
  }
  
  /**
   * Execute a single job stage
   */
  async executeJobStage(job, stage, stageNum, totalStages) {
    const progressText = document.getElementById('progressText');
    const jobStages = document.getElementById('jobStages');
    const progressBar = document.getElementById('jobProgress');
    
    if (progressText) {
      progressText.textContent = `Stage ${stageNum}/${totalStages}: ${stage.name}`;
    }
    if (progressBar) {
      progressBar.style.width = ((stageNum - 1) / totalStages * 100) + '%';
    }
    
    // Generate stage-specific challenge
    let challenge = "";
    let options = [];
    
    try {
      const challengePrompt = `
        Create a work challenge for a ${job.title} during the "${stage.name}" phase.
        Job context: ${job.description}
        
        Describe a specific situation or decision the worker faces (1-2 sentences).
        Then provide exactly 3 response options, each testing different skills.
        
        Format as:
        SITUATION: [description]
        OPTION1: [skill-based choice]
        OPTION2: [different skill-based choice] 
        OPTION3: [third skill-based choice]
      `;
      
      const challengeText = await window.generateText(challengePrompt);
      const lines = challengeText.split('\n').filter(line => line.trim());
      
      challenge = lines.find(line => line.startsWith('SITUATION:'))?.replace('SITUATION:', '').trim() || 
                 "You encounter a work challenge that requires careful decision making.";
      
      options = lines.filter(line => line.match(/^OPTION\d:/))
                    .map(line => line.replace(/^OPTION\d:/, '').trim())
                    .slice(0, 3);
      
      if (options.length < 3) {
        options = [
          "Use your technical skills to solve the problem systematically",
          "Collaborate with colleagues to find the best solution", 
          "Apply creative thinking to find an innovative approach"
        ];
      }
      
    } catch (error) {
      challenge = "You encounter a work challenge that requires careful decision making.";
      options = [
        "Use your technical skills to solve the problem systematically",
        "Collaborate with colleagues to find the best solution",
        "Apply creative thinking to find an innovative approach"
      ];
    }
    
    // Create stage interface
    const stageDiv = document.createElement('div');
    stageDiv.className = 'job-stage';
    stageDiv.innerHTML = `
      <h3>Stage ${stageNum}: ${stage.name}</h3>
      <p class="stage-challenge">${challenge}</p>
      
      <div class="stage-options">
        ${options.map((option, index) => 
          `<button onclick="jobSystem.selectStageOption(${stageNum}, ${index})" class="stage-option-btn">
            ${String.fromCharCode(65 + index)}. ${option}
          </button>`
        ).join('')}
      </div>
      
      <div id="stageResult${stageNum}" class="stage-result" style="display:none;"></div>
    `;
    
    jobStages.appendChild(stageDiv);
    
    // Wait for player choice
    return new Promise((resolve) => {
      window.currentStageResolve = resolve;
      window.currentStageData = { job, stage, stageNum, options };
    });
  }
  
  /**
   * Handle stage option selection
   */
  selectStageOption(stageNum, optionIndex) {
    if (!window.currentStageResolve || !window.currentStageData) return;
    
    const { job, stage, options } = window.currentStageData;
    const selectedOption = options[optionIndex];
    
    // Calculate performance based on player skills and choice
    let performance = Math.random() * 0.4 + 0.3; // Base 30-70%
    
    // Add skill bonuses
    const relevantSkills = Object.keys(job.skillReqs);
    relevantSkills.forEach(skill => {
      const skillLevel = this.player.skills[skill] || 1;
      performance += (skillLevel / 10) * 0.15; // Up to 15% bonus per skill
    });
    
    // Option-specific bonuses (simulate different approaches)
    if (optionIndex === 0) performance += 0.1; // Technical approach
    if (optionIndex === 1) performance += 0.05; // Collaborative approach  
    if (optionIndex === 2) performance += 0.08; // Creative approach
    
    performance = Math.min(1, performance); // Cap at 100%
    
    // Show result
    const resultDiv = document.getElementById(`stageResult${stageNum}`);
    const isSuccess = performance > 0.6;
    
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
      <div class="stage-outcome ${isSuccess ? 'success' : 'struggle'}">
        <strong>${isSuccess ? '✅ Good work!' : '⚠️ Challenging, but manageable'}</strong>
        <p>You chose: ${selectedOption}</p>
        <p>Performance: ${Math.round(performance * 100)}%</p>
      </div>
    `;
    
    // Disable buttons
    document.querySelectorAll('.stage-option-btn').forEach(btn => btn.disabled = true);
    
    // Resolve the promise after a short delay
    setTimeout(() => {
      window.currentStageResolve({
        choice: optionIndex,
        option: selectedOption,
        performance: performance
      });
      window.currentStageResolve = null;
      window.currentStageData = null;
    }, 1500);
  }
  
  /**
   * Complete the job and show results
   */
  async completeNewJob(job, overallPerformance, stageResults) {
    const progressBar = document.getElementById('jobProgress');
    const progressText = document.getElementById('progressText');
    const jobResults = document.getElementById('jobResults');
    
    if (progressBar) {
      progressBar.style.width = '100%';
    }
    if (progressText) {
      progressText.textContent = 'Job completed! Calculating results...';
    }
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Calculate payment based on performance
    const basePayment = job.payRange[0];
    const bonusPayment = (job.payRange[1] - job.payRange[0]) * overallPerformance;
    const totalPayment = Math.round(basePayment + bonusPayment);
    
    // Calculate skill gains
    const skillGains = {};
    Object.keys(job.skillReqs).forEach(skill => {
      const baseGain = 0.1;
      const performanceBonus = overallPerformance * 0.2;
      skillGains[skill] = baseGain + performanceBonus;
      this.player.skills[skill] = Math.min(10, this.player.skills[skill] + skillGains[skill]);
    });
    
    // Update career stats
    this.player.money += totalPayment;
    this.player.career.experience += Math.round(overallPerformance * 10);
    this.player.career.reputation = Math.min(100, this.player.career.reputation + Math.round(overallPerformance * 5));
    
    // Add to work history
    this.player.career.workHistory.push({
      jobId: job.id,
      jobTitle: job.title,
      performance: overallPerformance,
      payment: totalPayment,
      date: this.player.day,
      completed: true
    });
    
    // Generate AI feedback
    let feedback = "";
    try {
      const feedbackPrompt = `
        Generate feedback for a ${job.title} who just completed work with ${Math.round(overallPerformance * 100)}% performance.
        
        Job: ${job.description}
        Performance level: ${overallPerformance > 0.8 ? 'Excellent' : overallPerformance > 0.6 ? 'Good' : overallPerformance > 0.4 ? 'Average' : 'Below Average'}
        
        Write 2-3 sentences of realistic workplace feedback from a supervisor or client.
        Be specific about what went well or what could improve.
      `;
      
      feedback = await window.generateText(feedbackPrompt);
    } catch (error) {
      feedback = overallPerformance > 0.7 ? 
        "Great work today! Your efficiency and attention to detail really showed." :
        "Thanks for your effort. There's always room for improvement in future tasks.";
    }
    
    // Show results
    jobResults.style.display = 'block';
    jobResults.innerHTML = `
      <div class="job-completion">
        <h2>${overallPerformance > 0.7 ? '🌟' : overallPerformance > 0.5 ? '👍' : '💪'} Job Complete!</h2>
        
        <div class="performance-summary">
          <h3>Performance Summary</h3>
          <div class="performance-bar">
            <div class="performance-fill" style="width: ${overallPerformance * 100}%"></div>
            <span class="performance-text">${Math.round(overallPerformance * 100)}%</span>
          </div>
        </div>
        
        <div class="job-rewards">
          <div class="reward-item">
            <strong>💰 Payment:</strong> $${totalPayment}
          </div>
          <div class="reward-item">
            <strong>📈 Experience:</strong> +${Math.round(overallPerformance * 10)}
          </div>
          <div class="reward-item">
            <strong>⭐ Reputation:</strong> +${Math.round(overallPerformance * 5)}
          </div>
          <div class="reward-item">
            <strong>🎯 Skills:</strong> ${Object.entries(skillGains)
              .map(([skill, gain]) => `${skill} +${gain.toFixed(1)}`)
              .join(', ')}
          </div>
        </div>
        
        <div class="supervisor-feedback">
          <h4>📝 Supervisor Feedback</h4>
          <p>"${feedback}"</p>
        </div>
        
        <div class="job-completion-actions">
          <button onclick="jobSystem.renderCareerCenter()" class="btn-primary">
            🏢 Back to Career Center
          </button>
          <button onclick="jobSystem.startNewJob('${job.id}')" class="btn-secondary">
            🔄 Work This Job Again
          </button>
        </div>
      </div>
    `;
    
    // Advance time properly using the new helper function
    window.advanceTimeByHours(job.duration);
    
    // Clear current job
    this.player.career.currentJob = null;
  }
  
  // === LEARNING ACTIVITIES ===
  
  /**
   * Start a learning activity
   */
  async startLearningActivity(activityId, category) {
    let activity;
    
    switch(category) {
      case 'pc':
        activity = this.learningSystem.pcActivities.find(a => a.id === activityId);
        break;
      case 'physical':
        activity = this.learningSystem.physicalActivities.find(a => a.id === activityId);
        break;
      case 'social':
        activity = this.learningSystem.socialLearning.find(a => a.id === activityId);
        break;
    }
    
    if (!activity) return;
    
    // Check if player can afford and has energy
    if (this.player.money < activity.cost) {
      alert("You don't have enough money for this activity!");
      return;
    }
    
    if (this.player.energy < activity.energyCost) {
      alert("You don't have enough energy for this activity!");
      return;
    }
    
    // Deduct costs
    this.player.money -= activity.cost;
    this.player.energy -= activity.energyCost;
    
    // Show learning in progress
    const learningHtml = `
      <div class="learning-progress">
        <h2>📚 ${activity.name}</h2>
        <p>${activity.description}</p>
        
        <div class="progress-container">
          <div class="progress-bar">
            <div class="progress-fill" id="learningProgress" style="width: 0%"></div>
          </div>
          <div class="progress-text">Learning in progress...</div>
        </div>
        
        <div id="learningEvents" class="learning-events"></div>
      </div>
    `;
    
    document.getElementById('careerContent').innerHTML = learningHtml;
    
    // Simulate learning progress
    await this.simulateLearning(activity);
  }
  
  /**
   * Simulate learning progress
   */
  async simulateLearning(activity) {
    const events = [
      "📖 Getting started with the basics...",
      "🔍 Diving deeper into the material...",
      "💡 Practicing new techniques...",
      "🎯 Applying what you've learned...",
      "🚀 Mastering advanced concepts...",
      "✅ Completing final exercises..."
    ];
    
    const progressBar = document.getElementById('learningProgress');
    const eventsContainer = document.getElementById('learningEvents');
    
    for (let i = 0; i < events.length; i++) {
      const progress = ((i + 1) / events.length) * 100;
      if (progressBar) {
        progressBar.style.width = progress + '%';
      }
      
      const eventDiv = document.createElement('div');
      eventDiv.className = 'learning-event';
      eventDiv.textContent = events[i];
      if (eventsContainer) {
        eventsContainer.appendChild(eventDiv);
      }
      
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    // Complete learning
    this.player.skills[activity.skillTarget] = Math.min(10, this.player.skills[activity.skillTarget] + activity.skillGain);
    
    // Show completion
    eventsContainer.innerHTML += `
      <div class="learning-complete">
        <h3>🎉 Learning Complete!</h3>
        <p>Your <strong>${activity.skillTarget}</strong> skill improved by <strong>+${activity.skillGain}</strong>!</p>
        <p>Current level: <strong>${this.player.skills[activity.skillTarget].toFixed(1)}/10</strong></p>
        
        <div class="completion-buttons">
          <button onclick="jobSystem.renderEducationTraining()" class="btn-primary">Continue Learning</button>
          <button onclick="jobSystem.renderCareerCenter()" class="btn-secondary">Back to Career Center</button>
        </div>
      </div>
    `;
    
    // Advance time
    window.advanceTimeByHours(activity.duration);
  }
  
  // === EDUCATION PROGRESS ===
  
  /**
   * Progress education programs daily
   */
  progressEducationPrograms() {
    if (!this.player.education) this.player.education = {};
    if (!this.player.education.enrolledPrograms) this.player.education.enrolledPrograms = [];
    if (!this.player.education.completedPrograms) this.player.education.completedPrograms = [];
    
    const enrolledPrograms = this.player.education.enrolledPrograms;
    const completedPrograms = this.player.education.completedPrograms;
    
    // Process each enrolled program
    for (let i = enrolledPrograms.length - 1; i >= 0; i--) {
      const program = enrolledPrograms[i];
      program.remainingDays--;
      
      // Check if program is completed
      if (program.remainingDays <= 0) {
        // Apply skill rewards
        Object.entries(program.skillRewards).forEach(([skill, gain]) => {
          if (!this.player.skills[skill]) this.player.skills[skill] = 0;
          this.player.skills[skill] = Math.min(10, this.player.skills[skill] + gain);
        });
        
        // Apply career multiplier if present
        if (program.careerMultiplier) {
          if (!this.player.career.certifications) this.player.career.certifications = [];
          this.player.career.certifications.push({
            name: program.name,
            multiplier: program.careerMultiplier,
            date: this.player.day
          });
        }
        
        // Move to completed programs
        const completedProgram = {
          ...program,
          completionDate: this.player.day
        };
        completedPrograms.push(completedProgram);
        
        // Remove from enrolled programs
        enrolledPrograms.splice(i, 1);
        
        // Show completion notification
        setTimeout(() => {
          alert(`🎉 Congratulations! You've completed ${program.name}!\n\nSkill improvements:\n${Object.entries(program.skillRewards).map(([skill, gain]) => `+${gain} ${skill}`).join('\n')}`);
        }, 1000);
      }
    }
  }
  
  // === LEGACY JOB FUNCTIONS ===
  
  /**
   * Start a simple job (legacy function for compatibility)
   */
  async startJob(jobTitle) {
    await this.renderJob(jobTitle);
  }
  
  /**
   * Render legacy job interface
   */
  async renderJob(jobTitle) {
    // Find job by title or create a simple job
    let job = Object.values(this.careerSystem.jobCategories)
      .flatMap(cat => cat.jobs)
      .find(j => j.title === jobTitle);
    
    if (!job) {
      // Create a simple default job
      job = {
        id: jobTitle.toLowerCase().replace(/\s+/g, '_'),
        title: jobTitle,
        description: `Work as a ${jobTitle}`,
        payRange: [30, 80],
        energyCost: 25,
        duration: 4,
        skillReqs: {},
        category: 'service'
      };
    }
    
    const jobDifficulty = Math.random() * 0.3 + 0.4; // 0.4 to 0.7
    const skillBonus = Math.random() * 0.2 + 0.1; // 0.1 to 0.3
    
    const jobHtml = `
      <div id="jobCtn">
        <h1>💼 ${jobTitle}</h1>
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:15px; background:#f0f0f0; border-radius:10px;">
          <div><strong>Money:</strong> $${this.player.money}</div>
          <div><strong>Energy:</strong> ${this.player.energy}/100</div>
        </div>
        
        <div style="background:white; padding:20px; border-radius:10px; box-shadow:0 2px 10px rgba(0,0,0,0.1);">
          <p style="font-size:18px; margin-bottom:20px;">You're working as a ${jobTitle}. Complete your tasks to earn money and gain experience!</p>
          
          <div style="margin:20px 0;">
            <div style="background:#e9ecef; padding:15px; border-radius:8px; margin-bottom:15px;">
              <strong>Job Details:</strong><br>
              💰 Payment: $${job.payRange[0]} - $${job.payRange[1]}<br>
              ⚡ Energy Cost: ${job.energyCost}<br>
              ⏱️ Duration: ${job.duration} hours
            </div>
            
            <div id="jobProgress" style="display:none;">
              <div style="background:#e9ecef; height:20px; border-radius:10px; overflow:hidden; margin:10px 0;">
                <div id="progressBar" style="background:linear-gradient(90deg, #28a745, #20c997); height:100%; width:0%; transition:width 0.5s ease;"></div>
              </div>
              <div id="progressText" style="text-align:center; font-weight:600;"></div>
            </div>
            
            <div style="text-align:center; margin:20px 0;">
              <button onclick="completeJob('${jobTitle}', ${jobDifficulty}, ${skillBonus})" style="background:linear-gradient(135deg, #28a745 0%, #20c997 100%); color:white; border:none; padding:15px 30px; border-radius:8px; font-size:16px; font-weight:600; cursor:pointer; transition:all 0.3s ease;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(40, 167, 69, 0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                Complete Job
              </button>
            </div>
          </div>
        </div>
        
        <div style="text-align:center; margin-top:20px;">
          <button onclick="gameStateManager.navigateTo('Home', 'home'); window.uiRenderer.renderHome()" style="background:#6c757d; color:white; border:none; padding:12px 24px; border-radius:8px; cursor:pointer; font-weight:600; transition:all 0.3s ease;" onmouseover="this.style.background='#5a6268'" onmouseout="this.style.background='#6c757d'">
            🏠 Back to Home
          </button>
        </div>
      </div>
    `;
    
    document.getElementById('mainContainer').innerHTML = jobHtml;
    this.gameStateManager.navigateTo('Job', 'job');
  }
  
  /**
   * Complete a legacy job
   */
  async completeJob(jobTitle, difficulty, skillBonus) {
    const progressDiv = document.getElementById('jobProgress');
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    
    if (progressDiv) progressDiv.style.display = 'block';
    
    // Simulate work progress
    for (let i = 0; i <= 100; i += 10) {
      if (progressBar) progressBar.style.width = i + '%';
      if (progressText) progressText.textContent = `Working... ${i}%`;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    // Calculate results
    const basePayment = Math.floor(Math.random() * 50) + 30;
    const difficultyBonus = Math.floor(difficulty * 20);
    const skillBonusAmount = Math.floor(skillBonus * 15);
    const totalPayment = basePayment + difficultyBonus + skillBonusAmount;
    
    // Update player stats
    this.player.money += totalPayment;
    this.player.energy = Math.max(0, this.player.energy - 25);
    
    // Add experience based on job difficulty
    const expGain = Math.floor(difficulty * 10) + 5;
    this.player.career.experience += expGain;
    
    // Update reputation slightly
    this.player.career.reputation = Math.min(100, this.player.career.reputation + 2);
    
    // Show completion message
    if (progressText) {
      progressText.innerHTML = `
        <div style="background:#d4edda; border:1px solid #c3e6cb; color:#155724; padding:15px; border-radius:8px; margin:10px 0;">
          <strong>Job Completed Successfully! 🎉</strong><br>
          💰 Earned: $${totalPayment}<br>
          📈 Experience: +${expGain}<br>
          ⭐ Reputation: +2<br>
          ⚡ Energy: -25
        </div>
        <button onclick="gameStateManager.navigateTo('Home', 'home'); window.uiRenderer.renderHome()" style="background:#28a745; color:white; border:none; padding:12px 24px; border-radius:8px; cursor:pointer; font-weight:600; margin-top:10px;">
          Continue
        </button>
      `;
    }
    
    // Save state
    if (typeof saveGameState === 'function') {
      saveGameState();
    }
  }
  
  /**
   * Abandon current job
   */
  abandonJob() {
    if (confirm('Are you sure you want to abandon this job? You won\'t receive any payment.')) {
      this.gameStateManager.navigateTo('Home', 'home');
      window.uiRenderer.renderHome();
    }
  }
  
  /**
   * Get contextual job based on location
   */
  getContextualJob(districtId, locationType) {
    const jobMap = {
      'downtown': {
        'office_building': ['programmer_junior', 'accountant_junior', 'paralegal'],
        'retail_store': ['sales_associate'],
        'restaurant': ['chef_assistant', 'barista']
      },
      'industrial': {
        'factory': ['mechanic_auto', 'electrician'],
        'warehouse': ['sales_associate']
      },
      'residential': {
        'house': ['carpenter_apprentice'],
        'apartment': ['maintenance']
      }
    };
    
    const districtJobs = jobMap[districtId];
    if (districtJobs && districtJobs[locationType]) {
      const availableJobs = districtJobs[locationType];
      return availableJobs[Math.floor(Math.random() * availableJobs.length)];
    }
    
    // Fallback to random job
    return this.getRandomJob();
  }
  
  /**
   * Get random job with optional location filter
   */
  getRandomJob(location = null) {
    const allJobs = Object.values(this.careerSystem.jobCategories)
      .flatMap(cat => cat.jobs);
    
    if (location) {
      const locationJobs = allJobs.filter(job => 
        job.workplace && job.workplace.toLowerCase().includes(location.toLowerCase())
      );
      if (locationJobs.length > 0) {
        return locationJobs[Math.floor(Math.random() * locationJobs.length)];
      }
    }
    
    return allJobs[Math.floor(Math.random() * allJobs.length)];
  }
  
  /**
   * Render PC jobs section for remote work
   */
  renderPCJobsSection() {
    const availableRemoteJobs = this.getAvailableJobs().filter(job =>
      job.workType === 'remote' || job.category === 'technology'
    );
    
    if (availableRemoteJobs.length === 0) {
      return `
        <div style="text-align:center; padding:40px; color:#666;">
          <h3>📡 Remote Work Opportunities</h3>
          <p>No remote jobs are currently available at your skill level.</p>
          <p>Try improving your programming or business skills to unlock more opportunities!</p>
        </div>
      `;
    }
    
    return `
      <div style="margin-bottom:30px;">
        <h3>💻 Remote Work Opportunities</h3>
        <p>Work from home using your PC. These jobs can be done remotely with flexible hours.</p>
        
        <div class="jobs-grid">
          ${availableRemoteJobs.map(job => this.renderJobCard(job)).join('')}
        </div>
      </div>
    `;
  }
  
  // === TRAINING AND EDUCATION SYSTEM ===
  
  /**
   * Start a training activity (legacy function for compatibility)
   */
  async startTraining(activityId, category) {
    let activity;
    
    switch(category) {
      case 'pc':
        activity = this.learningSystem.pcActivities.find(a => a.id === activityId);
        break;
      case 'physical':
        activity = this.learningSystem.physicalActivities.find(a => a.id === activityId);
        break;
      case 'social':
        activity = this.learningSystem.socialLearning.find(a => a.id === activityId);
        break;
    }
    
    if (!activity) return;
    
    // Check requirements
    if (this.player.money < activity.cost) {
      alert(`Not enough money! You need $${activity.cost}.`);
      return;
    }
    
    if (this.player.energy < activity.energyCost) {
      alert(`Not enough energy! You need ${activity.energyCost} energy.`);
      return;
    }
    
    // Deduct costs
    this.player.money -= activity.cost;
    this.player.energy -= activity.energyCost;
    
    // Show training in progress
    const trainingHtml = `
      <div class="training-progress">
        <h2>📚 ${activity.name}</h2>
        <p>${activity.description}</p>
        
        <div class="progress-container">
          <div class="progress-bar">
            <div class="progress-fill" id="trainingProgress" style="width: 0%"></div>
          </div>
          <div class="progress-text">Learning in progress...</div>
        </div>
        
        <div id="trainingEvents" class="training-events"></div>
      </div>
    `;
    
    // Determine which content container to use based on current interface
    let contentContainer = document.getElementById('careerContent'); // Career Center
    if (!contentContainer) {
      contentContainer = document.getElementById('pcContent'); // PC Interface
    }
    if (!contentContainer) {
      contentContainer = document.getElementById('mainContainer'); // Fallback to main container
    }
    
    contentContainer.innerHTML = trainingHtml;
    
    // Simulate training progress
    await this.simulateTraining(activity);
  }
  
  /**
   * Simulate training with events and progress
   */
  async simulateTraining(activity) {
    const events = [
      "Getting started with the basics...",
      "Diving deeper into the material...",
      "Practicing new techniques...",
      "Applying what you've learned...",
      "Mastering advanced concepts...",
      "Completing final exercises..."
    ];
    
    const progressBar = document.getElementById('trainingProgress');
    const eventsContainer = document.getElementById('trainingEvents');
    
    for (let i = 0; i < events.length; i++) {
      const progress = ((i + 1) / events.length) * 100;
      if (progressBar) {
        progressBar.style.width = progress + '%';
      }
      
      const eventDiv = document.createElement('div');
      eventDiv.className = 'training-event';
      eventDiv.textContent = events[i];
      if (eventsContainer) {
        eventsContainer.appendChild(eventDiv);
      }
      
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    // Apply skill improvements
    const currentSkill = this.player.skills[activity.skillTarget] || 0;
    const skillGain = activity.skillGain;
    this.player.skills[activity.skillTarget] = Math.min(10, currentSkill + skillGain);
    
    // Show completion message
    const completionHtml = `
      <div class="training-complete">
        <h2>🎉 Training Complete!</h2>
        <p>You've successfully completed <strong>${activity.name}</strong>!</p>
        
        <div style="background:#d4edda; border:1px solid #c3e6cb; color:#155724; padding:15px; border-radius:8px; margin:15px 0;">
          <strong>Results:</strong><br>
          🎯 ${activity.skillTarget.charAt(0).toUpperCase() + activity.skillTarget.slice(1)} skill improved by ${skillGain}!<br>
          💰 Cost: $${activity.cost}<br>
          ⚡ Energy used: ${activity.energyCost}<br>
          ⏱️ Duration: ${activity.duration} hours
        </div>
        
        <button onclick="jobSystem.renderCareerCenter()" class="btn-secondary">Back to Career Center</button>
      </div>
    `;
    
    const contentContainer = document.getElementById('careerContent') || 
                           document.getElementById('pcContent') || 
                           document.getElementById('mainContainer');
    
    if (contentContainer) {
      contentContainer.innerHTML = completionHtml;
    }
    
    // Save progress
    if (typeof saveGameState === 'function') {
      saveGameState();
    }
  }
  
  /**
   * Show training category (alias for education categories)
   */
  showTrainingCategory(category) {
    this.showEducationCategory(category);
  }
  
  /**
   * Render social training options
   */
  renderSocialTraining() {
    return `
      <div class="learning-category">
        <h4>👥 Social Skills & Communication</h4>
        <p>Improve your interpersonal skills, leadership abilities, and social confidence.</p>
        
        <div class="learning-grid">
          ${this.learningSystem.socialLearning.map(activity => this.renderLearningCard(activity, 'social')).join('')}
        </div>
      </div>
    `;
  }
  
  /**
   * Render education center
   */
  renderEducationCenter() {
    const enrolledPrograms = this.player.career.enrolledPrograms || [];
    const completedPrograms = this.player.career.completedPrograms || [];
    
    return `
      <div class="education-center">
        <h2>🎓 Education Center</h2>
        <p>Pursue formal education to unlock better career opportunities and develop advanced skills.</p>
        
        ${enrolledPrograms.length > 0 ? `
          <div class="enrolled-programs">
            <h3>📚 Current Enrollment</h3>
            ${enrolledPrograms.map(program => `
              <div class="education-card">
                <h4>${program.name}</h4>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${(program.progress / program.duration) * 100}%"></div>
                </div>
                <p>Progress: ${program.progress}/${program.duration} days</p>
              </div>
            `).join('')}
          </div>
        ` : ''}
        
        <div class="available-education">
          <h3>📖 Available Programs</h3>
          <div class="education-grid">
            ${this.careerSystem.educationOptions.map(course => this.renderEducationCard(course)).join('')}
          </div>
        </div>
        
        ${completedPrograms.length > 0 ? `
          <div class="completed-programs">
            <h3>🏆 Completed Programs</h3>
            ${completedPrograms.map(program => `
              <div class="education-card completed">
                <h4>${program.name}</h4>
                <p>Completed on Day ${program.completionDate}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }
  
  /**
   * Render education card
   */
  renderEducationCard(course) {
    const canAfford = this.player.money >= course.cost;
    const meetsReqs = Object.entries(course.requirements || {}).every(([skill, level]) => 
      (this.player.skills[skill] || 0) >= level
    );
    const enrolled = (this.player.career.enrolledPrograms || []).some(p => p.id === course.id);
    const completed = (this.player.career.completedPrograms || []).some(p => p.id === course.id);
    
    return `
      <div class="education-card ${(!canAfford || !meetsReqs || enrolled || completed) ? 'disabled' : ''}">
        <div class="card-header">
          <h4>${course.name}</h4>
          <span class="duration-badge">${course.duration} days</span>
        </div>
        
        <p class="card-description">${course.description}</p>
        
        <div class="course-info">
          <div><strong>💰 Cost:</strong> $${course.cost}</div>
          <div><strong>⏱️ Duration:</strong> ${course.duration} days</div>
          <div><strong>🎯 Skills:</strong> ${Object.entries(course.skillGains).map(([skill, gain]) => `${skill} +${gain}`).join(', ')}</div>
        </div>
        
        ${Object.keys(course.requirements || {}).length > 0 ? `
          <div class="requirements">
            <strong>Requirements:</strong> ${Object.entries(course.requirements).map(([skill, level]) => 
              `${skill} ${level} ${(this.player.skills[skill] || 0) >= level ? '✅' : '❌'}`
            ).join(', ')}
          </div>
        ` : ''}
        
        ${enrolled ? `
          <button class="education-start-btn btn-disabled" disabled>
            📚 Currently Enrolled
          </button>
        ` : completed ? `
          <button class="education-start-btn btn-disabled" disabled>
            🏆 Completed
          </button>
        ` : `
          <button onclick="jobSystem.startEducation('${course.id}')" 
                  class="education-start-btn ${(!canAfford || !meetsReqs) ? 'btn-disabled' : ''}" 
                  ${(!canAfford || !meetsReqs) ? 'disabled' : ''}>
            ${!canAfford ? '💰 Need More Money' : !meetsReqs ? '📚 Need Requirements' : '🎓 Enroll Now'}
          </button>
        `}
      </div>
    `;
  }
  
  /**
   * Start education program
   */
  startEducation(courseId) {
    const course = this.careerSystem.educationOptions.find(c => c.id === courseId);
    if (!course) return;
    
    // Check requirements
    if (this.player.money < course.cost) {
      alert(`Not enough money! You need $${course.cost}.`);
      return;
    }
    
    const unmetReqs = Object.entries(course.requirements || {}).filter(([skill, level]) => 
      (this.player.skills[skill] || 0) < level
    );
    
    if (unmetReqs.length > 0) {
      alert(`You don't meet the requirements:\n${unmetReqs.map(([skill, level]) => `${skill}: ${level}`).join('\n')}`);
      return;
    }
    
    // Already enrolled check
    if ((this.player.career.enrolledPrograms || []).some(p => p.id === courseId)) {
      alert('You are already enrolled in this program!');
      return;
    }
    
    // Deduct cost and enroll
    this.player.money -= course.cost;
    
    if (!this.player.career.enrolledPrograms) {
      this.player.career.enrolledPrograms = [];
    }
    
    this.player.career.enrolledPrograms.push({
      ...course,
      progress: 0,
      enrollmentDate: this.player.day
    });
    
    alert(`🎉 Successfully enrolled in ${course.name}!\n\nThe program will take ${course.duration} days to complete.`);
    
    // Refresh the education center
    this.showCareerSection('education');
    
    // Save progress
    if (typeof saveGameState === 'function') {
      saveGameState();
    }
  }

  // === SKILL MANAGEMENT ===
  
  /**
   * Render skills interface
   */
  renderSkills() {
    const skillCategories = {
      'Core Skills': ['programming', 'mathematics', 'writing', 'social'],
      'Creative Skills': ['art', 'music', 'design', 'photography'],
      'Physical Skills': ['fitness', 'cooking', 'driving', 'carpentry'],
      'Professional Skills': ['business', 'leadership', 'teaching', 'law'],
      'Technical Skills': ['cybersecurity', 'electronics', 'mechanics'],
      'Personal Skills': ['romance', 'charisma', 'confidence']
    };
    
    let skillsHtml = `
      <div id="skillsCtn">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <h1>🎯 Skills</h1>
          <button onclick="gameStateManager.navigateTo('Home', 'home'); window.uiRenderer.renderHome()" class="btn-secondary">
            🏠 Back to Home
          </button>
        </div>
        
        <div id="statsBarCtn" style="display:flex; justify-content:space-between; margin-bottom:20px; padding:15px; background:#f0f0f0; border-radius:10px;">
          <div><strong>Skill Points:</strong> ${this.player.skillPoints || 0}</div>
          <div><strong>Total Level:</strong> ${Object.values(this.player.skills).reduce((a, b) => a + b, 0)}</div>
        </div>
        
        <div class="skills-overview">
    `;
    
    Object.entries(skillCategories).forEach(([category, skills]) => {
      skillsHtml += `
        <div class="skill-category">
          <h3>${category}</h3>
          <div class="skills-grid">
      `;
      
      skills.forEach(skill => {
        const level = this.player.skills[skill] || 0;
        const rank = this.getSkillRank(level);
        const percentage = (level / 10) * 100;
        
        skillsHtml += `
          <div class="skill-item">
            <div class="skill-header">
              <span class="skill-name">${skill.charAt(0).toUpperCase() + skill.slice(1)}</span>
              <span class="skill-level">${level.toFixed(1)}/10</span>
            </div>
            <div class="skill-bar">
              <div class="skill-fill" style="width: ${percentage}%"></div>
            </div>
            <div class="skill-rank">${rank}</div>
          </div>
        `;
      });
      
      skillsHtml += `
          </div>
        </div>
      `;
    });
    
    skillsHtml += `
        </div>
      </div>
    `;
    
    document.getElementById('mainContainer').innerHTML = skillsHtml;
    this.gameStateManager.navigateTo('Skills', 'skills');
  }
  
  /**
   * Show skills interface (alias for compatibility)
   */
  showSkills() {
    this.renderSkills();
  }
  
  /**
   * Get skill rank based on level
   */
  getSkillRank(level) {
    if (level >= 9) return '🏆 Master';
    if (level >= 8) return '⭐ Expert';
    if (level >= 7) return '🥇 Advanced';
    if (level >= 6) return '🥈 Proficient';
    if (level >= 5) return '🥉 Intermediate';
    if (level >= 4) return '📚 Competent';
    if (level >= 3) return '📖 Learning';
    if (level >= 2) return '📝 Beginner';
    if (level >= 1) return '🌱 Novice';
    return '❓ Untrained';
  }
  
  /**
   * Increase skill level
   */
  increaseSkill(skillName) {
    if (this.player.skillPoints > 0 && this.player.skills[skillName] < 10) {
      this.player.skills[skillName] += 0.1;
      this.player.skillPoints -= 1;
      this.updateSkillUI(skillName);
      
      if (typeof saveGameState === 'function') {
        saveGameState();
      }
    }
  }
  
  /**
   * Decrease skill level
   */
  decreaseSkill(skillName) {
    if (this.player.skills[skillName] > 0) {
      this.player.skills[skillName] -= 0.1;
      this.player.skillPoints += 1;
      this.updateSkillUI(skillName);
      
      if (typeof saveGameState === 'function') {
        saveGameState();
      }
    }
  }
  
  /**
   * Update skill UI elements
   */
  updateSkillUI(skillName) {
    const level = this.player.skills[skillName] || 0;
    const percentage = (level / 10) * 100;
    
    // Update skill bar if it exists
    const skillBar = document.querySelector(`[data-skill="${skillName}"] .skill-fill`);
    if (skillBar) {
      skillBar.style.width = percentage + '%';
    }
    
    // Update skill level display
    const skillLevel = document.querySelector(`[data-skill="${skillName}"] .skill-level`);
    if (skillLevel) {
      skillLevel.textContent = level.toFixed(1) + '/10';
    }
    
    // Update skill points display
    const skillPointsDisplay = document.getElementById('skillPointsDisplay');
    if (skillPointsDisplay) {
      skillPointsDisplay.textContent = this.player.skillPoints || 0;
    }
  }
  
  // === CHARACTER CREATION ===
  
  /**
   * Go to skills step in character creation
   */
  goToSkillsStep() {
    // Save background & personality
    this.player.background = document.getElementById('characterBackground')?.value;
    
    // Ensure the character creation container exists
    if (!document.getElementById('characterCreationContainer')) {
      if (window.startCharacterCreation) {
        window.startCharacterCreation();
      }
      return;
    }
    
    // Save traits
    this.player.traits = [];
    document.querySelectorAll('.trait-option.selected').forEach(trait => {
      this.player.traits.push(trait.getAttribute('data-trait'));
    });
    
    // Save interests
    this.player.interests = [];
    document.querySelectorAll('.interest-option.selected').forEach(interest => {
      this.player.interests.push(interest.getAttribute('data-interest'));
    });
    
    // Show skills allocation interface (this would typically be handled by UIRenderer)
    if (window.showSkillsAllocation) {
      window.showSkillsAllocation();
    }
  }

  // === IMAGE GENERATION ===
  
  /**
   * Generate image for job if it doesn't have one
   */
  async generateJobImage(job) {
    if (!job.imageUrl && job.imagePrompt) {
      try {
        if (window.showLoading) window.showLoading(`Generating image for ${job.title} job...`);
        job.imageUrl = await window.generateImage(job.imagePrompt);
        if (window.hideLoading) window.hideLoading();
        return job.imageUrl;
      } catch (error) {
        console.error(`Failed to generate image for ${job.title}:`, error);
        if (window.hideLoading) window.hideLoading();
      }
    }
    return job.imageUrl;
  }
  
  /**
   * Generate job image in the background
   */
  async generateJobImageBackground(job) {
    if (!job) return null;
    if (!job.imageUrl && job.imagePrompt) {
      try {
        console.log(`Generating image for ${job.title} job...`);
        job.imageUrl = await window.generateImage(job.imagePrompt);
        console.log(`Image generated for ${job.title} job`);
        
        // Refresh the current view if we're looking at this job
        if (this.gameStateManager.currentGameState === "job") {
          // Check if we're currently viewing this specific job
          const currentPage = document.body.innerHTML;
          if (currentPage.includes(job.title)) {
            this.renderJob(job.title);
          }
        }
      } catch (error) {
        console.error(`Failed to generate image for ${job.title}:`, error);
      }
    }
  }
  
  /**
   * Generate NPC background based on job and personality
   */
  generateNPCBackground(job, personality) {
    const backgrounds = {
      'programmer': [
        'Graduated from a coding bootcamp and loves solving complex problems',
        'Self-taught developer who started coding as a hobby',
        'Computer science graduate working at a tech startup'
      ],
      'designer': [
        'Art school graduate with a passion for visual storytelling',
        'Freelance designer who loves creating beautiful user experiences',
        'Former fine artist who transitioned into digital design'
      ],
      'chef': [
        'Culinary school graduate who worked in several restaurants',
        'Self-taught cook who learned from family recipes',
        'Former food blogger who turned passion into profession'
      ],
      'teacher': [
        'Education major who loves helping students learn and grow',
        'Former industry professional who switched to teaching',
        'Lifelong learner who enjoys sharing knowledge with others'
      ]
    };
    
    const jobBackgrounds = backgrounds[job.toLowerCase()] || [
      `Professional with experience in ${job.toLowerCase()}`,
      `Dedicated worker in the ${job.toLowerCase()} field`,
      `Skilled ${job.toLowerCase()} with a passion for their work`
    ];
    
    const personalityTraits = {
      'friendly': 'warm and approachable',
      'ambitious': 'goal-oriented and driven',
      'creative': 'innovative and artistic',
      'analytical': 'logical and detail-oriented',
      'outgoing': 'social and energetic',
      'introverted': 'thoughtful and introspective'
    };
    
    const randomBackground = jobBackgrounds[Math.floor(Math.random() * jobBackgrounds.length)];
    const personalityDesc = personality.map(trait => personalityTraits[trait] || trait).join(', ');
    
    return `${randomBackground}. Known for being ${personalityDesc}.`;
  }

  // === UTILITY METHODS ===
  
  /**
   * Get all functions that should be globally accessible
   */
  getGlobalFunctions() {
    return {
      // Core career system
      renderCareerCenter: () => this.renderCareerCenter(),
      getAvailableJobs: () => this.getAvailableJobs(),
      filterJobsByCategory: (category) => this.filterJobsByCategory(category),
      
      // Job execution
      startNewJob: (jobId) => this.startNewJob(jobId),
      executeJob: (jobId) => this.executeJob(jobId),
      selectStageOption: (stageNum, optionIndex) => this.selectStageOption(stageNum, optionIndex),
      
      // Legacy job functions
      startJob: (jobTitle) => this.startJob(jobTitle),
      renderJob: (jobTitle) => this.renderJob(jobTitle),
      completeJob: (jobTitle, difficulty, skillBonus) => this.completeJob(jobTitle, difficulty, skillBonus),
      abandonJob: () => this.abandonJob(),
      
      // Job utilities
      getContextualJob: (districtId, locationType) => this.getContextualJob(districtId, locationType),
      getRandomJob: (location) => this.getRandomJob(location),
      renderPCJobsSection: () => this.renderPCJobsSection(),
      
      // Learning and training
      startLearningActivity: (activityId, category) => this.startLearningActivity(activityId, category),
      startTraining: (activityId, category) => this.startTraining(activityId, category),
      simulateTraining: (activity) => this.simulateTraining(activity),
      showTrainingCategory: (category) => this.showTrainingCategory(category),
      renderSocialTraining: () => this.renderSocialTraining(),
      
      // Education system
      renderEducationCenter: () => this.renderEducationCenter(),
      renderEducationCard: (course) => this.renderEducationCard(course),
      startEducation: (courseId) => this.startEducation(courseId),
      
      // Career sections
      showCareerSection: (section) => this.showCareerSection(section),
      showEducationCategory: (category) => this.showEducationCategory(category),
      showQuickLearningType: (type) => this.showQuickLearningType(type),
      showProgressSection: (section) => this.showProgressSection(section),
      renderEducationTraining: () => this.renderEducationTraining(),
      progressEducationPrograms: () => this.progressEducationPrograms(),
      
      // Skills system
      renderSkills: () => this.renderSkills(),
      showSkills: () => this.showSkills(),
      increaseSkill: (skillName) => this.increaseSkill(skillName),
      decreaseSkill: (skillName) => this.decreaseSkill(skillName),
      updateSkillUI: (skillName) => this.updateSkillUI(skillName),
      getSkillRank: (level) => this.getSkillRank(level),
      
      // Image generation
      generateJobImage: (job) => this.generateJobImage(job),
      generateJobImageBackground: (job) => this.generateJobImageBackground(job),
      generateNPCBackground: (job, personality) => this.generateNPCBackground(job, personality),
      
      // Character creation
      goToSkillsStep: () => this.goToSkillsStep()
    };
  }
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobSystem;
} else {
  window.JobSystem = JobSystem;
}
