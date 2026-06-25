const QUESTION_BANK = {
  arrays: {
    easy: [
      'Find the maximum element in an unsorted array. Discuss time and space complexity.',
      'Remove duplicates from a sorted array in-place. How would you handle edge cases?',
      'Given an array and a target, find if any two elements sum to the target.',
    ],
    medium: [
      'Find the longest consecutive sequence in an unsupervised integer array.',
      'Implement merge intervals for overlapping ranges.',
      'Rotate an array k steps to the right optimally.',
    ],
    hard: [
      'Find the median of two sorted arrays in O(log(m+n)) time.',
      'Trapping rain water: compute total trapped water given elevation map.',
    ],
  },
  strings: {
    easy: [
      'Check if a string is a palindrome ignoring non-alphanumeric characters.',
      'Implement an algorithm to check if two strings are anagrams.',
    ],
    medium: [
      'Longest substring without repeating characters.',
      'Group anagrams from a list of strings efficiently.',
    ],
    hard: ['Minimum window substring containing all characters of a pattern.'],
  },
  linked_lists: {
    easy: ['Reverse a singly linked list iteratively and recursively.'],
    medium: ['Detect cycle in linked list and find cycle start node.'],
    hard: ['Merge k sorted linked lists.'],
  },
  trees: {
    easy: ['Validate if a binary tree is a valid BST.'],
    medium: ['Lowest common ancestor of two nodes in a BST.'],
    hard: ['Serialize and deserialize a binary tree.'],
  },
  graphs: {
    easy: ['BFS vs DFS — when would you use each for graph traversal?'],
    medium: ['Number of islands in a 2D grid using DFS/BFS.'],
    hard: ['Dijkstra vs Bellman-Ford for shortest paths — trade-offs?'],
  },
  dynamic_programming: {
    easy: ['Climbing stairs — distinct ways to reach the top.'],
    medium: ['Coin change: minimum coins to make an amount.'],
    hard: ['Edit distance between two strings.'],
  },
};

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const generateQuestions = ({ category = 'arrays', difficulty = 'medium', count = 3 } = {}) => {
  const pool = QUESTION_BANK[category]?.[difficulty] || QUESTION_BANK.arrays.medium;
  const questions = [];
  const used = new Set();

  while (questions.length < Math.min(count, pool.length)) {
    const q = pickRandom(pool);
    if (!used.has(q)) {
      used.add(q);
      questions.push({
        id: questions.length + 1,
        question: q,
        category,
        difficulty,
        followUps: [
          'What is the time complexity of your approach?',
          'How would you optimize for space?',
          'What edge cases should we consider?',
        ],
      });
    }
  }

  return { questions, generatedAt: new Date().toISOString() };
};

const analyzeComplexity = (code) => {
  const hasNestedLoop = /for[\s\S]*?for|while[\s\S]*?while/.test(code);
  const hasRecursion = /\bfunction\s+\w+[\s\S]*?\b\1\s*\(|\bdef\s+\w+[\s\S]*?\b\1\s*\(/.test(code);
  const hasHashMap = /Map|dict|Object\.|hash/i.test(code);
  const hasSort = /\.sort\(|sorted\(|Arrays\.sort/.test(code);

  if (hasSort) return { time: 'O(n log n)', space: 'O(1) or O(n)', reasoning: 'Sorting detected' };
  if (hasNestedLoop) return { time: 'O(n²)', space: 'O(1)', reasoning: 'Nested loops detected' };
  if (hasRecursion) return { time: 'O(2^n) or O(n)', space: 'O(n)', reasoning: 'Recursion detected — verify memoization' };
  if (hasHashMap) return { time: 'O(n)', space: 'O(n)', reasoning: 'Hash map usage suggests linear scan' };
  return { time: 'O(n)', space: 'O(1)', reasoning: 'Single pass structure inferred' };
};

const analyzeSolution = ({ code, language, problemTitle }) => {
  const lines = code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//') && !l.trim().startsWith('#'));
  const complexity = analyzeComplexity(code);

  const checks = {
    hasEdgeCaseHandling: /if\s*\(|empty|null|undefined|length\s*===?\s*0|len\s*==\s*0/i.test(code),
    hasMeaningfulNames: /\b(i|j|k|idx|result|answer|temp)\b/.test(code),
    hasComments: /\/\/|\/\*|#|"""|\*\//.test(code),
    avoidsMagicNumbers: !/\b\d{2,}\b/.test(code.replace(/console\.log|print|System\.out/g, '')),
    handlesErrors: /try|catch|except|throw/.test(code),
  };

  let score = 5;
  if (lines.length >= 5) score += 1;
  if (checks.hasEdgeCaseHandling) score += 1.5;
  if (checks.hasMeaningfulNames) score += 0.5;
  if (checks.hasComments) score += 0.5;
  if (complexity.time === 'O(n)' || complexity.time === 'O(n log n)') score += 1;
  if (complexity.time === 'O(n²)') score -= 0.5;
  score = Math.min(10, Math.max(1, Math.round(score * 10) / 10));

  const strengths = [];
  const improvements = [];

  if (checks.hasEdgeCaseHandling) strengths.push('Considers edge cases');
  else improvements.push('Add handling for empty input and boundary conditions');

  if (checks.hasComments) strengths.push('Code is documented');
  else improvements.push('Add brief comments explaining your approach');

  if (complexity.time === 'O(n)' || complexity.time === 'O(n log n)') {
    strengths.push(`Efficient time complexity: ${complexity.time}`);
  } else {
    improvements.push(`Consider optimizing from ${complexity.time} if possible`);
  }

  if (lines.length < 3) improvements.push('Solution appears incomplete — expand implementation');

  return {
    score,
    complexity,
    strengths,
    improvements,
    summary: `Analysis for "${problemTitle || 'coding problem'}" (${language}): ${score}/10. ${complexity.reasoning}.`,
    checks,
  };
};

const generateFeedback = ({ code, language, testResults, analysis }) => {
  const passed = testResults?.passed ?? 0;
  const total = testResults?.total ?? 0;
  const allPassed = testResults?.allPassed;

  let feedback = `## Automated Interview Feedback\n\n`;

  if (total > 0) {
    feedback += `**Test Results:** ${passed}/${total} passed${allPassed ? ' ✓' : ''}\n`;
    if (testResults.maxTimeMs) feedback += `**Runtime:** ${testResults.maxTimeMs}ms\n`;
    if (testResults.maxMemoryKb) feedback += `**Memory:** ~${testResults.maxMemoryKb} KB\n\n`;
  }

  feedback += `**Estimated Complexity:** ${analysis.complexity.time} time, ${analysis.complexity.space} space\n`;
  feedback += `**Score:** ${analysis.score}/10\n\n`;

  if (analysis.strengths.length) {
    feedback += `**Strengths:**\n${analysis.strengths.map((s) => `- ${s}`).join('\n')}\n\n`;
  }
  if (analysis.improvements.length) {
    feedback += `**Areas to Improve:**\n${analysis.improvements.map((s) => `- ${s}`).join('\n')}\n\n`;
  }

  feedback += `**Recommendation:** ${
    analysis.score >= 8 && allPassed
      ? 'Strong performance. Candidate demonstrates solid problem-solving skills.'
      : analysis.score >= 6
        ? 'Good attempt. Discuss optimizations and edge cases in follow-up.'
        : 'Needs improvement. Consider walking through examples and refining the approach.'
  }`;

  return { feedback, analysis, testResults };
};

module.exports = {
  generateQuestions,
  analyzeSolution,
  generateFeedback,
};
