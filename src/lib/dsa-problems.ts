export type DsaTestCase = {
  input: string;
  expectedOutput: string;
  hidden: boolean;
};

export type DsaProblem = {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  tags: string[];
  description: string;
  constraints: string[];
  inputFormat: string;
  outputFormat: string;
  examples: { input: string; output: string; explanation: string }[];
  starterCode: string;
  starterLanguage?: string;
  testCases: DsaTestCase[];
};

export const BUILT_IN_DSA_PROBLEMS: DsaProblem[] = [
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Easy",
    topic: "Arrays · Hash Map",
    tags: ["Array", "Hash Table"],
    description: "Given an array of integers and a target value, return the zero-based indices of two distinct elements whose values add up to the target. Exactly one valid pair is guaranteed. Print the smaller index first.",
    constraints: ["2 <= n <= 100000", "-1000000000 <= nums[i], target <= 1000000000", "Exactly one valid answer exists."],
    inputFormat: "First line: integer n. Second line: n space-separated integers. Third line: target.",
    outputFormat: "Print two zero-based indices in ascending order, separated by one space.",
    examples: [
      { input: "4\n2 7 11 15\n9", output: "0 1", explanation: "nums[0] + nums[1] = 2 + 7 = 9." },
      { input: "4\n3 2 4 8\n6", output: "1 2", explanation: "nums[1] + nums[2] = 2 + 4 = 6." },
    ],
    starterLanguage: "Python",
    starterCode: "import sys\n\ndef two_sum(nums, target):\n    # TODO: implement an O(n) solution using a hash map\n    pass\n\ndef main():\n    data = list(map(int, sys.stdin.read().split()))\n    n = data[0]\n    nums = data[1:n + 1]\n    target = data[n + 1]\n    i, j = two_sum(nums, target)\n    print(min(i, j), max(i, j))\n\nif __name__ == '__main__':\n    main()\n",
    testCases: [
      { input: "4\n2 7 11 15\n9", expectedOutput: "0 1", hidden: false },
      { input: "4\n3 2 4 8\n6", expectedOutput: "1 2", hidden: false },
      { input: "3\n3 3 1\n6", expectedOutput: "0 1", hidden: true },
      { input: "5\n-3 4 8 2 7\n9", expectedOutput: "2 3", hidden: true },
      { input: "2\n-5 12\n7", expectedOutput: "0 1", hidden: true },
      { input: "6\n0 4 3 0 9 2\n0", expectedOutput: "0 3", hidden: true },
    ],
  },
  {
    id: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "Easy",
    topic: "Stack · Strings",
    tags: ["String", "Stack"],
    description: "Given a string containing only the characters ()[]{} determine whether every opening bracket is closed by the same type of bracket in the correct order. Print true or false in lowercase.",
    constraints: ["1 <= length(s) <= 100000", "s contains only (, ), [, ], {, }."],
    inputFormat: "One line containing the bracket string.",
    outputFormat: "Print true when the sequence is valid; otherwise print false.",
    examples: [
      { input: "([])", output: "true", explanation: "Each opening bracket is closed in the correct order." },
      { input: "([)]", output: "false", explanation: "The closing bracket order is incorrect." },
    ],
    starterLanguage: "Python",
    starterCode: "import sys\n\ndef is_valid(text):\n    # TODO: use a stack\n    return False\n\nif __name__ == '__main__':\n    print(str(is_valid(sys.stdin.readline().strip())).lower())\n",
    testCases: [
      { input: "([])", expectedOutput: "true", hidden: false },
      { input: "([)]", expectedOutput: "false", hidden: false },
      { input: "{[]}", expectedOutput: "true", hidden: true },
      { input: "(((", expectedOutput: "false", hidden: true },
      { input: "(){[()()]}", expectedOutput: "true", hidden: true },
    ],
  },
  {
    id: "binary-search",
    title: "Binary Search",
    difficulty: "Easy",
    topic: "Arrays · Binary Search",
    tags: ["Array", "Binary Search"],
    description: "Given a sorted array of distinct integers and a target, return the zero-based index of the target. If it is not present, print -1.",
    constraints: ["1 <= n <= 1000000", "Array values are strictly increasing.", "-1000000000 <= target <= 1000000000"],
    inputFormat: "First line: integer n. Second line: n sorted integers. Third line: target.",
    outputFormat: "Print the target index, or -1 if the target is not found.",
    examples: [
      { input: "6\n-1 0 3 5 9 12\n9", output: "4", explanation: "The target 9 is at index 4." },
      { input: "6\n-1 0 3 5 9 12\n2", output: "-1", explanation: "The target is not in the array." },
    ],
    starterLanguage: "Python",
    starterCode: "import sys\n\ndef search(nums, target):\n    # TODO: implement iterative binary search\n    return -1\n\nif __name__ == '__main__':\n    data = list(map(int, sys.stdin.read().split()))\n    n = data[0]\n    nums = data[1:n + 1]\n    target = data[n + 1]\n    print(search(nums, target))\n",
    testCases: [
      { input: "6\n-1 0 3 5 9 12\n9", expectedOutput: "4", hidden: false },
      { input: "6\n-1 0 3 5 9 12\n2", expectedOutput: "-1", hidden: false },
      { input: "1\n5\n5", expectedOutput: "0", hidden: true },
      { input: "1\n5\n-10", expectedOutput: "-1", hidden: true },
      { input: "7\n-20 -10 -3 0 7 18 25\n-3", expectedOutput: "2", hidden: true },
    ],
  },
];
