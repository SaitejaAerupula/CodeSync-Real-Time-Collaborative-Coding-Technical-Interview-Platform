const bcrypt = require('bcryptjs');
const pool = require('../config/database');

const problems = [
  {
    title: 'Two Sum',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.',
    difficulty: 'easy',
    category: 'arrays',
    starter_code: {
      javascript: 'function twoSum(nums, target) {\n  // Write your solution here\n  \n}',
      python: 'def two_sum(nums, target):\n    # Write your solution here\n    pass',
      java: 'public class Main {\n    public static int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n    public static void main(String[] args) {\n        int[] nums = {2, 7, 11, 15};\n        int target = 9;\n        int[] result = twoSum(nums, target);\n        System.out.println(result[0] + ", " + result[1]);\n    }\n}',
    },
    test_cases: [
      { name: 'Example 1', input: 'nums=[2,7,11,15], target=9', expected: '[0,1]', hidden: false, setup: 'const nums = [2,7,11,15]; const target = 9;', call: 'twoSum(nums, target)' },
      { name: 'Example 2', input: 'nums=[3,2,4], target=6', expected: '[1,2]', hidden: false, setup: 'const nums = [3,2,4]; const target = 6;', call: 'twoSum(nums, target)' },
      { name: 'Hidden Case', input: 'nums=[1,3,4,2], target=5', expected: '[1,2]', hidden: true, setup: 'const nums = [1,3,4,2]; const target = 5;', call: 'twoSum(nums, target)' },
    ],
  },
  {
    title: 'Valid Parentheses',
    description: 'Given a string s containing just the characters \'(\', \')\', \'{\', \'}\', \'[\' and \']\', determine if the input string is valid.\n\nAn input string is valid if open brackets are closed in the correct order.',
    difficulty: 'easy',
    category: 'strings',
    starter_code: {
      javascript: 'function isValid(s) {\n  // Write your solution here\n  \n}\n\nconsole.log(isValid("()[]{}"));',
      python: 'def is_valid(s):\n    # Write your solution here\n    pass\n\nprint(is_valid("()[]{}"))',
      java: 'public class Main {\n    public static boolean isValid(String s) {\n        // Write your solution here\n        return false;\n    }\n    public static void main(String[] args) {\n        System.out.println(isValid("()[]{}"));\n    }\n}',
    },
    test_cases: [
      { name: 'Valid', input: '"()[]{}"', expected: 'true', hidden: false, setup: '', call: 'isValid("()[]{}")' },
      { name: 'Invalid', input: '"(]"', expected: 'false', hidden: false, setup: '', call: 'isValid("(]")' },
      { name: 'Hidden', input: '"([{}])"', expected: 'true', hidden: true, setup: '', call: 'isValid("([{}])")' },
    ],
  },
  {
    title: 'Reverse Linked List',
    description: 'Given the head of a singly linked list, reverse the list, and return the reversed list.',
    difficulty: 'medium',
    category: 'linked_lists',
    starter_code: {
      javascript: 'function reverseList(head) {\n  // Write your solution here\n  \n}',
      python: 'def reverse_list(head):\n    # Write your solution here\n    pass',
      java: 'public class Main {\n    public static ListNode reverseList(ListNode head) {\n        // Write your solution here\n        return null;\n    }\n}',
    },
    test_cases: [{ input: '[1,2,3,4,5]', output: '[5,4,3,2,1]' }],
  },
  {
    title: 'Maximum Depth of Binary Tree',
    description: 'Given the root of a binary tree, return its maximum depth.\n\nA binary tree\'s maximum depth is the number of nodes along the longest path from the root node down to the farthest leaf node.',
    difficulty: 'easy',
    category: 'trees',
    starter_code: {
      javascript: 'function maxDepth(root) {\n  // Write your solution here\n  \n}',
      python: 'def max_depth(root):\n    # Write your solution here\n    pass',
      java: 'public class Main {\n    public static int maxDepth(TreeNode root) {\n        // Write your solution here\n        return 0;\n    }\n}',
    },
    test_cases: [{ input: '[3,9,20,null,null,15,7]', output: '3' }],
  },
  {
    title: 'Number of Islands',
    description: 'Given an m x n 2D binary grid which represents a map of \'1\'s (land) and \'0\'s (water), return the number of islands.',
    difficulty: 'medium',
    category: 'graphs',
    starter_code: {
      javascript: 'function numIslands(grid) {\n  // Write your solution here\n  \n}',
      python: 'def num_islands(grid):\n    # Write your solution here\n    pass',
      java: 'public class Main {\n    public static int numIslands(char[][] grid) {\n        // Write your solution here\n        return 0;\n    }\n}',
    },
    test_cases: [{ input: '[["1","1","0"],["0","1","0"]]', output: '1' }],
  },
  {
    title: 'Climbing Stairs',
    description: 'You are climbing a staircase. It takes n steps to reach the top.\n\nEach time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?',
    difficulty: 'easy',
    category: 'dynamic_programming',
    starter_code: {
      javascript: 'function climbStairs(n) {\n  // Write your solution here\n  \n}\n\nconsole.log(climbStairs(5));',
      python: 'def climb_stairs(n):\n    # Write your solution here\n    pass\n\nprint(climb_stairs(5))',
      java: 'public class Main {\n    public static int climbStairs(int n) {\n        // Write your solution here\n        return 0;\n    }\n    public static void main(String[] args) {\n        System.out.println(climbStairs(5));\n    }\n}',
    },
    test_cases: [{ input: '5', output: '8' }],
  },
];

async function seed() {
  console.log('Seeding database...');

  const password = await bcrypt.hash('password123', 12);

  const users = [
    { name: 'Admin User', email: 'admin@codesync.com', password, role: 'admin' },
    { name: 'John Interviewer', email: 'interviewer@codesync.com', password, role: 'interviewer' },
    { name: 'Jane Candidate', email: 'candidate@codesync.com', password, role: 'candidate' },
    { name: 'Alex Developer', email: 'alex@codesync.com', password, role: 'candidate' },
  ];

  for (const u of users) {
  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [u.email]);
    if (existing.length === 0) {
      await pool.execute(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [u.name, u.email, u.password, u.role]
      );
      console.log(`Created user: ${u.email}`);
    }
  }

  const [admin] = await pool.execute('SELECT id FROM users WHERE role = "admin" LIMIT 1');

  for (const p of problems) {
    const [existing] = await pool.execute('SELECT id FROM problems WHERE title = ?', [p.title]);
    if (existing.length === 0) {
      await pool.execute(
        `INSERT INTO problems (title, description, difficulty, category, starter_code, test_cases, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          p.title,
          p.description,
          p.difficulty,
          p.category,
          JSON.stringify(p.starter_code),
          JSON.stringify(p.test_cases),
          admin[0]?.id || null,
        ]
      );
      console.log(`Created problem: ${p.title}`);
    }
  }

  console.log('Seed completed.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
