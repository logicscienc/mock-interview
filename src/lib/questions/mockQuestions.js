// Small representative dataset. Shape matches the MargdarshakAI question format:
// text, category, difficulty, topic.
export const MOCK_QUESTIONS = [
  // React
  { id: "react-1", topic: "React", category: "Technical", difficulty: "EASY", text: "What is the difference between props and state in React?" },
  { id: "react-2", topic: "React", category: "Technical", difficulty: "MEDIUM", text: "How does the virtual DOM work, and why does React use it?" },
  { id: "react-3", topic: "React", category: "Technical", difficulty: "MEDIUM", text: "Explain how useEffect works and when its cleanup function runs." },
  { id: "react-4", topic: "React", category: "Technical", difficulty: "HARD", text: "How would you prevent unnecessary re-renders in a large React application?" },

  // Node.js
  { id: "node-1", topic: "Node.js", category: "Technical", difficulty: "EASY", text: "What is Node.js and why is it suitable for building web servers?" },
  { id: "node-2", topic: "Node.js", category: "Technical", difficulty: "MEDIUM", text: "Explain the Node.js event loop in simple terms." },
  { id: "node-3", topic: "Node.js", category: "Technical", difficulty: "MEDIUM", text: "How would you handle errors and input validation across REST API routes in Express?" },
  { id: "node-4", topic: "Node.js", category: "Technical", difficulty: "HARD", text: "How would you secure a Node.js application that uses JWT authentication?" },

  // JavaScript
  { id: "js-1", topic: "JavaScript", category: "Technical", difficulty: "EASY", text: "What is the difference between let, const and var?" },
  { id: "js-2", topic: "JavaScript", category: "Technical", difficulty: "MEDIUM", text: "How do closures work in JavaScript? Give a practical example." },
  { id: "js-3", topic: "JavaScript", category: "Technical", difficulty: "MEDIUM", text: "Explain promises and async/await, and how you handle errors with them." },
  { id: "js-4", topic: "JavaScript", category: "Technical", difficulty: "HARD", text: "What is the difference between the microtask queue and the callback queue?" },

  // SQL
  { id: "sql-1", topic: "SQL", category: "Technical", difficulty: "EASY", text: "What is the difference between INNER JOIN and LEFT JOIN?" },
  { id: "sql-2", topic: "SQL", category: "Technical", difficulty: "MEDIUM", text: "What is database indexing and when can it hurt performance?" },
  { id: "sql-3", topic: "SQL", category: "Technical", difficulty: "MEDIUM", text: "When would you choose a relational database over a NoSQL database?" },
  { id: "sql-4", topic: "SQL", category: "Technical", difficulty: "HARD", text: "Explain database transactions and the ACID properties." },

  // DSA
  { id: "dsa-1", topic: "DSA", category: "Technical", difficulty: "EASY", text: "What is the difference between an array and a linked list?" },
  { id: "dsa-2", topic: "DSA", category: "Technical", difficulty: "MEDIUM", text: "How would you find duplicate elements in an array efficiently?" },
  { id: "dsa-3", topic: "DSA", category: "Technical", difficulty: "MEDIUM", text: "Explain binary search and its time complexity." },
  { id: "dsa-4", topic: "DSA", category: "Technical", difficulty: "HARD", text: "How would you design an LRU cache, and what data structures would you use?" },

  // System Design
  { id: "sd-1", topic: "System Design", category: "Technical", difficulty: "EASY", text: "What is the difference between horizontal and vertical scaling?" },
  { id: "sd-2", topic: "System Design", category: "Technical", difficulty: "MEDIUM", text: "How would you design a URL shortener at a high level?" },
  { id: "sd-3", topic: "System Design", category: "Technical", difficulty: "HARD", text: "How would you design a rate limiter for a public API?" },

  // HR
  { id: "hr-1", topic: "HR", category: "HR", difficulty: "EASY", text: "Tell me about yourself and why you want to become a full stack developer." },
  { id: "hr-2", topic: "HR", category: "HR", difficulty: "EASY", text: "Where do you see your technical skills growing in the next two years?" },
  { id: "hr-3", topic: "HR", category: "HR", difficulty: "MEDIUM", text: "Why should we hire you for this internship over other candidates?" },

  // Behavioral
  { id: "beh-1", topic: "Behavioral", category: "Behavioral", difficulty: "EASY", text: "Tell me about a time you had to learn a new technology quickly." },
  { id: "beh-2", topic: "Behavioral", category: "Behavioral", difficulty: "MEDIUM", text: "Describe a time you found a difficult bug. How did you find the root cause?" },
  { id: "beh-3", topic: "Behavioral", category: "Behavioral", difficulty: "MEDIUM", text: "Tell me about a disagreement with a teammate and how you resolved it." },
];