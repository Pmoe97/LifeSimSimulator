/**
 * LearningData - Learning activities and training system data
 * Contains all learning activities categorized by type
 */

const LearningData = {
  pcActivities: [
    {
      id: "programming_tutorial",
      name: "Programming Tutorials",
      description: "Watch coding tutorials and practice programming exercises",
      skillTarget: "programming",
      duration: 2, // hours
      energyCost: 15,
      skillGain: 0.3,
      cost: 0,
      requirements: { programming: 1 },
      unlocks: ["advanced_programming"]
    },
    {
      id: "cybersecurity_course",
      name: "Online Cybersecurity Course",
      description: "Learn about network security and ethical hacking",
      skillTarget: "cybersecurity", 
      duration: 3,
      energyCost: 20,
      skillGain: 0.4,
      cost: 50,
      requirements: { programming: 2 },
      unlocks: ["security_certification"]
    },
    {
      id: "design_software",
      name: "Design Software Practice",
      description: "Learn Photoshop, Illustrator and design principles",
      skillTarget: "design",
      duration: 2,
      energyCost: 15,
      skillGain: 0.3,
      cost: 30, // software subscription
      requirements: { art: 2 },
      unlocks: ["advanced_design"]
    },
    {
      id: "business_course",
      name: "Business Management Course",
      description: "Online MBA-style courses covering business fundamentals",
      skillTarget: "business",
      duration: 4,
      energyCost: 25,
      skillGain: 0.4,
      cost: 100,
      requirements: { mathematics: 2 },
      unlocks: ["entrepreneurship"]
    },
    {
      id: "math_practice",
      name: "Mathematics Practice",
      description: "Work through math problems and exercises",
      skillTarget: "mathematics",
      duration: 2,
      energyCost: 20,
      skillGain: 0.3,
      cost: 0,
      requirements: {},
      unlocks: ["advanced_math"]
    },
    {
      id: "writing_workshop",
      name: "Creative Writing Workshop",
      description: "Participate in online writing communities and exercises",
      skillTarget: "writing",
      duration: 2,
      energyCost: 15,
      skillGain: 0.3,
      cost: 25,
      requirements: {},
      unlocks: ["professional_writing"]
    },
    {
      id: "language_learning",
      name: "Foreign Language Learning",
      description: "Practice a new language with apps and online tutors",
      skillTarget: "social",
      duration: 2,
      energyCost: 15,
      skillGain: 0.2,
      cost: 20,
      requirements: {},
      unlocks: ["multilingual"]
    }
  ],
  
  physicalActivities: [
    {
      id: "gym_workout",
      name: "Gym Workout",
      description: "Train at the gym to improve physical fitness",
      skillTarget: "fitness",
      duration: 2,
      energyCost: 30,
      skillGain: 0.4,
      cost: 15, // gym day pass
      requirements: {},
      location: "Fitness Center"
    },
    {
      id: "cooking_class",
      name: "Cooking Class",
      description: "Learn new recipes and cooking techniques",
      skillTarget: "cooking",
      duration: 3,
      energyCost: 20,
      skillGain: 0.5,
      cost: 40,
      requirements: {},
      location: "Culinary School"
    },
    {
      id: "art_studio",
      name: "Art Studio Session",
      description: "Practice painting, drawing, or sculpture",
      skillTarget: "art",
      duration: 3,
      energyCost: 20,
      skillGain: 0.4,
      cost: 25,
      requirements: {},
      location: "Art Studio"
    },
    {
      id: "music_lesson",
      name: "Music Lesson",
      description: "Take private lessons or practice with others",
      skillTarget: "music",
      duration: 2,
      energyCost: 15,
      skillGain: 0.5,
      cost: 50,
      requirements: {},
      location: "Music School"
    },
    {
      id: "workshop_carpentry",
      name: "Carpentry Workshop",
      description: "Practice woodworking and learn new techniques",
      skillTarget: "carpentry",
      duration: 4,
      energyCost: 35,
      skillGain: 0.6,
      cost: 30,
      requirements: {},
      location: "Workshop"
    },
    {
      id: "driving_course",
      name: "Advanced Driving Course",
      description: "Improve driving skills and learn defensive techniques",
      skillTarget: "driving",
      duration: 4,
      energyCost: 25,
      skillGain: 0.5,
      cost: 80,
      requirements: {},
      location: "Driving School"
    }
  ],
  
  socialLearning: [
    {
      id: "networking_event",
      name: "Professional Networking Event",
      description: "Meet professionals and practice social skills",
      skillTarget: "social",
      duration: 3,
      energyCost: 20,
      skillGain: 0.4,
      cost: 20,
      requirements: {},
      location: "Convention Center"
    },
    {
      id: "toastmasters",
      name: "Public Speaking Club",
      description: "Practice presentations and leadership skills",
      skillTarget: "leadership",
      duration: 2,
      energyCost: 15,
      skillGain: 0.4,
      cost: 10,
      requirements: { social: 2 },
      location: "Community Center"
    },
    {
      id: "sales_seminar",
      name: "Sales Training Seminar",
      description: "Learn sales techniques and customer psychology",
      skillTarget: "sales",
      duration: 4,
      energyCost: 25,
      skillGain: 0.5,
      cost: 75,
      requirements: { social: 3 },
      location: "Business Center"
    }
  ]
};

// Export for modular builds
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LearningData;
} else {
  window.LearningData = LearningData;
}
