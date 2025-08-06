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
  
  // === UTILITY METHODS ===
  
  /**
   * Get all functions that should be globally accessible
   */
  getGlobalFunctions() {
    return {
      renderCareerCenter: () => this.renderCareerCenter(),
      getAvailableJobs: () => this.getAvailableJobs(),
      filterJobsByCategory: (category) => this.filterJobsByCategory(category),
      startNewJob: (jobId) => this.startNewJob(jobId),
      executeJob: (jobId) => this.executeJob(jobId),
      selectStageOption: (stageNum, optionIndex) => this.selectStageOption(stageNum, optionIndex),
      startLearningActivity: (activityId, category) => this.startLearningActivity(activityId, category),
      showCareerSection: (section) => this.showCareerSection(section),
      showEducationCategory: (category) => this.showEducationCategory(category),
      showQuickLearningType: (type) => this.showQuickLearningType(type),
      showProgressSection: (section) => this.showProgressSection(section),
      renderEducationTraining: () => this.renderEducationTraining(),
      progressEducationPrograms: () => this.progressEducationPrograms()
    };
  }
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobSystem;
} else {
  window.JobSystem = JobSystem;
}
