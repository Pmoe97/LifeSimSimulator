/**
 * CareerData - Complete job categories and education system data
 * Contains all job definitions, skill requirements, and career progression
 */

const CareerData = {
  jobCategories: {
    technology: {
      name: "Technology",
      description: "Computer-based and technical jobs",
      icon: "💻",
      jobs: [
        {
          id: "programmer_junior",
          title: "Junior Programmer",
          category: "technology",
          level: 1,
          skillReqs: { programming: 2, mathematics: 1 },
          payRange: [60, 120],
          energyCost: 25,
          workType: "contract", // contract, part-time, full-time
          duration: 4, // hours
          unlocks: ["programmer_mid"],
          tools: ["pc"],
          description: "Write simple programs and debug code for small projects.",
          workplace: "Tech Startup Office"
        },
        {
          id: "programmer_mid",
          title: "Software Developer",
          category: "technology", 
          level: 2,
          skillReqs: { programming: 4, mathematics: 2 },
          payRange: [100, 200],
          energyCost: 30,
          workType: "full-time",
          duration: 8,
          unlocks: ["programmer_senior", "tech_lead"],
          tools: ["pc"],
          description: "Develop applications and manage complex codebases.",
          workplace: "Software Company"
        },
        {
          id: "programmer_senior",
          title: "Senior Software Engineer",
          category: "technology",
          level: 3,
          skillReqs: { programming: 6, leadership: 3, mathematics: 3 },
          payRange: [180, 350],
          energyCost: 35,
          workType: "full-time",
          duration: 8,
          unlocks: ["architect", "cto"],
          tools: ["pc"],
          description: "Lead development teams and architect complex systems.",
          workplace: "Tech Corporation"
        },
        {
          id: "cybersecurity_analyst",
          title: "Cybersecurity Analyst",
          category: "technology",
          level: 2,
          skillReqs: { cybersecurity: 4, programming: 2 },
          payRange: [120, 250],
          energyCost: 28,
          workType: "full-time",
          duration: 8,
          unlocks: ["security_consultant"],
          tools: ["pc"],
          description: "Protect systems from cyber threats and analyze security vulnerabilities.",
          workplace: "Security Firm"
        }
      ]
    },
    creative: {
      name: "Creative Arts",
      description: "Artistic and creative professions",
      icon: "🎨",
      jobs: [
        {
          id: "graphic_designer",
          title: "Graphic Designer",
          category: "creative",
          level: 1,
          skillReqs: { design: 3, art: 2 },
          payRange: [50, 100],
          energyCost: 20,
          workType: "contract",
          duration: 3,
          unlocks: ["ui_designer", "art_director"],
          tools: ["pc", "art"],
          description: "Create visual designs for clients and marketing materials.",
          workplace: "Design Studio"
        },
        {
          id: "photographer",
          title: "Photographer",
          category: "creative",
          level: 1,
          skillReqs: { photography: 3, art: 2 },
          payRange: [80, 160],
          energyCost: 25,
          workType: "contract",
          duration: 4,
          unlocks: ["wedding_photographer", "commercial_photographer"],
          tools: ["photography"],
          description: "Capture professional photos for events and clients.",
          workplace: "Photo Studio"
        },
        {
          id: "musician",
          title: "Session Musician",
          category: "creative",
          level: 1,
          skillReqs: { music: 4 },
          payRange: [60, 140],
          energyCost: 30,
          workType: "contract",
          duration: 3,
          unlocks: ["music_producer", "composer"],
          tools: ["music"],
          description: "Play music for recordings and live performances.",
          workplace: "Recording Studio"
        }
      ]
    },
    trades: {
      name: "Skilled Trades",
      description: "Hands-on craft and repair work",
      icon: "🔧",
      jobs: [
        {
          id: "carpenter_apprentice",
          title: "Carpenter Apprentice",
          category: "trades",
          level: 1,
          skillReqs: { carpentry: 2 },
          payRange: [40, 80],
          energyCost: 35,
          workType: "full-time",
          duration: 8,
          unlocks: ["carpenter_journeyman"],
          tools: ["carpenter"],
          description: "Learn carpentry basics while assisting experienced carpenters.",
          workplace: "Construction Site"
        },
        {
          id: "mechanic_auto",
          title: "Auto Mechanic",
          category: "trades",
          level: 1,
          skillReqs: { mechanics: 3 },
          payRange: [60, 120],
          energyCost: 30,
          workType: "full-time",
          duration: 8,
          unlocks: ["master_mechanic", "shop_owner"],
          tools: ["mechanic"],
          description: "Repair and maintain vehicles for customers.",
          workplace: "Auto Repair Shop"
        },
        {
          id: "electrician",
          title: "Electrician",
          category: "trades",
          level: 2,
          skillReqs: { electronics: 4, mathematics: 2 },
          payRange: [80, 160],
          energyCost: 30,
          workType: "full-time",
          duration: 8,
          unlocks: ["master_electrician"],
          tools: ["electronics"],
          description: "Install and repair electrical systems in buildings.",
          workplace: "Electrical Company"
        }
      ]
    },
    service: {
      name: "Service Industry",
      description: "Customer service and hospitality jobs",
      icon: "🍽️",
      jobs: [
        {
          id: "barista",
          title: "Barista",
          category: "service",
          level: 1,
          skillReqs: { social: 2, cooking: 1 },
          payRange: [30, 60],
          energyCost: 20,
          workType: "part-time",
          duration: 6,
          unlocks: ["cafe_manager", "chef_assistant"],
          tools: ["cooking"],
          description: "Serve coffee and interact with customers in a friendly environment.",
          workplace: "Coffee Shop"
        },
        {
          id: "chef_assistant",
          title: "Kitchen Assistant",
          category: "service",
          level: 1,
          skillReqs: { cooking: 3 },
          payRange: [40, 80],
          energyCost: 35,
          workType: "full-time",
          duration: 8,
          unlocks: ["line_cook", "chef"],
          tools: ["cooking"],
          description: "Prepare ingredients and assist chefs in a professional kitchen.",
          workplace: "Restaurant"
        },
        {
          id: "sales_associate",
          title: "Sales Associate",
          category: "service",
          level: 1,
          skillReqs: { social: 3, sales: 2 },
          payRange: [35, 70],
          energyCost: 25,
          workType: "part-time",
          duration: 6,
          unlocks: ["sales_manager", "account_executive"],
          tools: [],
          description: "Help customers find products and complete sales transactions.",
          workplace: "Retail Store"
        }
      ]
    },
    professional: {
      name: "Professional Services",
      description: "White-collar and knowledge work",
      icon: "💼",
      jobs: [
        {
          id: "teacher_substitute",
          title: "Substitute Teacher",
          category: "professional",
          level: 1,
          skillReqs: { teaching: 2, social: 3 },
          payRange: [60, 100],
          energyCost: 30,
          workType: "contract",
          duration: 8,
          unlocks: ["teacher_full"],
          tools: [],
          description: "Fill in for absent teachers and help students learn.",
          workplace: "School"
        },
        {
          id: "accountant_junior",
          title: "Junior Accountant",
          category: "professional",
          level: 1,
          skillReqs: { business: 2, mathematics: 3 },
          payRange: [50, 100],
          energyCost: 25,
          workType: "full-time",
          duration: 8,
          unlocks: ["accountant_senior", "financial_analyst"],
          tools: ["pc"],
          description: "Handle basic bookkeeping and financial record maintenance.",
          workplace: "Accounting Firm"
        },
        {
          id: "paralegal",
          title: "Paralegal",
          category: "professional",
          level: 1,
          skillReqs: { law: 3, writing: 2 },
          payRange: [55, 110],
          energyCost: 25,
          workType: "full-time",
          duration: 8,
          unlocks: ["legal_assistant"],
          tools: ["pc"],
          description: "Assist lawyers with research and document preparation.",
          workplace: "Law Firm"
        }
      ]
    },
    health: {
      name: "Healthcare",
      description: "Medical and wellness professions",
      icon: "🏥",
      jobs: [
        {
          id: "medical_assistant",
          title: "Medical Assistant",
          category: "health",
          level: 1,
          skillReqs: { medicine: 2, social: 2 },
          payRange: [45, 85],
          energyCost: 25,
          workType: "full-time",
          duration: 8,
          unlocks: ["nurse_lpn"],
          tools: [],
          description: "Support medical staff and interact with patients.",
          workplace: "Medical Clinic"
        },
        {
          id: "fitness_trainer",
          title: "Personal Trainer",
          category: "health",
          level: 1,
          skillReqs: { fitness: 4, social: 3 },
          payRange: [40, 90],
          energyCost: 30,
          workType: "contract",
          duration: 4,
          unlocks: ["gym_manager"],
          tools: ["fitness"],
          description: "Help clients achieve their fitness goals through exercise.",
          workplace: "Fitness Center"
        }
      ]
    }
  },
  
  // Education and certification system
  educationOptions: [
    {
      id: "programming_bootcamp",
      name: "Programming Bootcamp",
      duration: 10, // days
      cost: 500,
      requirements: { mathematics: 2 },
      skillGains: { programming: 3 },
      unlocks: ["programmer_junior"],
      description: "Intensive course covering programming fundamentals"
    },
    {
      id: "trade_school_carpentry",
      name: "Carpentry Trade School",
      duration: 15,
      cost: 800,
      requirements: {},
      skillGains: { carpentry: 4 },
      unlocks: ["carpenter_journeyman"],
      description: "Comprehensive carpentry training program"
    },
    {
      id: "business_degree",
      name: "Business Administration Degree",
      duration: 30,
      cost: 2000,
      requirements: { mathematics: 3 },
      skillGains: { business: 5, leadership: 2 },
      unlocks: ["manager_trainee"],
      description: "Four-year business degree program"
    },
    {
      id: "cybersecurity_cert",
      name: "Cybersecurity Certification",
      duration: 8,
      cost: 400,
      requirements: { programming: 3 },
      skillGains: { cybersecurity: 3 },
      unlocks: ["cybersecurity_analyst"],
      description: "Industry-recognized security certification"
    }
  ]
};

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CareerData;
} else {
  window.CareerData = CareerData;
}
