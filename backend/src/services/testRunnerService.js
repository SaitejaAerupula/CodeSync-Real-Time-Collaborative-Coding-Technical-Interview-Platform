const { execute, validateCode } = require('./codeExecutionService');

const normalizeOutput = (str) =>
  String(str ?? '')
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ');

const buildJsTestHarness = (userCode, testCase) => {
  const setup = testCase.setup || '';
  const call = testCase.call || testCase.run || '';
  return `${userCode}\n\n${setup}\ntry {\n  const __result = ${call};\n  console.log(typeof __result === 'object' ? JSON.stringify(__result) : String(__result));\n} catch (e) {\n  console.error('RUNTIME_ERROR:' + e.message);\n  process.exit(1);\n}\n`;
};

const buildPythonTestHarness = (userCode, testCase) => {
  const setup = testCase.setup || '';
  const call = testCase.call || testCase.run || '';
  return `${userCode}\n\n${setup}\ntry:\n    __result = ${call}\n    import json\n    print(json.dumps(__result) if isinstance(__result, (list, dict)) else str(__result))\nexcept Exception as e:\n    print('RUNTIME_ERROR:' + str(e))\n    raise\n`;
};

const buildJavaTestHarness = (userCode, testCase) => {
  return userCode;
};

const runSingleTest = async (code, language, testCase) => {
  let harness;
  switch (language) {
    case 'javascript':
      harness = buildJsTestHarness(code, testCase);
      break;
    case 'python':
      harness = buildPythonTestHarness(code, testCase);
      break;
    case 'java':
      harness = buildJavaTestHarness(code, testCase);
      break;
    default:
      throw new Error(`Unsupported language: ${language}`);
  }

  const startMem = process.memoryUsage().heapUsed;
  const result = await execute(harness, language);
  const memoryKb = Math.max(0, Math.round((process.memoryUsage().heapUsed - startMem) / 1024) + 64);

  const actual = normalizeOutput(result.output);
  const expected = normalizeOutput(testCase.expected || testCase.output);
  const passed = !result.error && actual === expected;

  return {
    name: testCase.name || 'Test',
    input: testCase.input || testCase.setup || '',
    expected,
    actual: result.error ? `Error: ${result.error}` : actual,
    passed,
    hidden: !!testCase.hidden,
    executionTimeMs: result.executionTimeMs || 0,
    memoryKb,
    error: result.error,
  };
};

const runTestSuite = async (code, language, testCases, { includeHidden = false, customTests = [] } = {}) => {
  validateCode(code);

  const visibleTests = (testCases || []).filter((t) => includeHidden || !t.hidden);
  const allTests = [...visibleTests, ...(customTests || [])];

  if (allTests.length === 0) {
    const result = await execute(code, language);
    return {
      results: [{
        name: 'Run',
        input: 'N/A',
        expected: 'N/A',
        actual: result.output || result.error,
        passed: result.status === 'success' && !result.error,
        hidden: false,
        executionTimeMs: result.executionTimeMs,
        memoryKb: 128,
      }],
      passed: result.status === 'success' && !result.error ? 1 : 0,
      total: 1,
      allPassed: result.status === 'success' && !result.error,
      maxTimeMs: result.executionTimeMs || 0,
      maxMemoryKb: 128,
    };
  }

  const results = [];
  for (const testCase of allTests) {
    const result = await runSingleTest(code, language, testCase);
    results.push(result);
  }

  const passed = results.filter((r) => r.passed).length;
  const maxTimeMs = Math.max(...results.map((r) => r.executionTimeMs || 0), 0);
  const maxMemoryKb = Math.max(...results.map((r) => r.memoryKb || 0), 0);

  return {
    results: results.map((r) => ({
      ...r,
      expected: r.hidden && !includeHidden ? '(hidden)' : r.expected,
      actual: r.hidden && !includeHidden && !r.passed ? '(hidden)' : r.actual,
    })),
    passed,
    total: results.length,
    allPassed: passed === results.length,
    maxTimeMs,
    maxMemoryKb,
  };
};

const getVisibleTestCases = (testCases) =>
  (testCases || []).filter((t) => !t.hidden).map(({ input, expected, output, name }) => ({
    name: name || 'Sample',
    input: input || '',
    expected: expected || output || '',
  }));

module.exports = { runTestSuite, runSingleTest, getVisibleTestCases };
