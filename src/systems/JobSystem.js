/**
 * JobSystem - Comprehensive job and career management system
 * Handles job searching, career progression, education, training, and work simulation
 */

class JobSystem {
  constructor(gameStateManager, player, careerSystem, learningSystem) {
    this.gameStateManager = gameStateManager;
    this.player = player;
    this.careerSystem = careerSystem;
    this.learningSystem = learningSystem;
    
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
        contentDiv.innerHTML = this.renderHistorySection();
        break;
      case 'achievements':
        contentDiv.innerHTML = this.renderAchievementsSection();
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
      
      // Show loading with cycling messages
      if (window.showLoadingCycling) {
        showLoadingCycling([
          "Starting your workday...",
          "Meeting your supervisor...", 
          "Getting briefed on tasks...",
          "Setting up your workspace..."
        ], 2000);
      }
      
      if (window.generateText) {
        scenario = await generateText(scenarioPrompt);
      }
      
      if (window.hideLoading) {
        hideLoading();
      }
    } catch (error) {
      scenario = `You arrive at ${job.workplace} for your ${job.title} position. Your supervisor briefs you on today's tasks and expectations.`;
      if (window.hideLoading) {
        hideLoading();
      }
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
    // This would integrate with the existing executeJob function
    // For now, delegate to the global function if it exists
    if (window.executeJob) {
      return window.executeJob(jobId);
    }
    
    console.warn('executeJob function not found - implement job execution logic');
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
      if (window.showMessage) {
        showMessage("You don't have enough money for this activity.");
      }
      return;
    }
    
    if (this.player.energy < activity.energyCost) {
      if (window.showMessage) {
        showMessage("You don't have enough energy for this activity.");
      }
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
    if (eventsContainer) {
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
    }
    
    // Advance time if time system is available
    if (window.advanceTimeByHours) {
      advanceTimeByHours(activity.duration);
    }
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
          if (window.showMessage) {
            showMessage(`🎉 Congratulations! You've completed ${program.name}!\n\nSkill improvements:\n${Object.entries(program.skillRewards).map(([skill, gain]) => `+${gain} ${skill}`).join('\n')}`);
          }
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
      // Main rendering functions
      renderCareerCenter: this.renderCareerCenter.bind(this),
      startNewJob: this.startNewJob.bind(this),
      executeJob: this.executeJob.bind(this),
      startLearningActivity: this.startLearningActivity.bind(this),
      
      // Filter and navigation
      filterJobsByCategory: this.filterJobsByCategory.bind(this),
      showCareerSection: this.showCareerSection.bind(this),
      showEducationCategory: this.showEducationCategory.bind(this),
      showQuickLearningType: this.showQuickLearningType.bind(this),
      showProgressSection: this.showProgressSection.bind(this),
      
      // Education progress
      progressEducationPrograms: this.progressEducationPrograms.bind(this)
    };
  }
}

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobSystem;
} else {
  window.JobSystem = JobSystem;
}
