const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const config = require('../config/env');

const DANGEROUS_PATTERNS = [
  /require\s*\(\s*['"]child_process['"]\)/,
  /require\s*\(\s*['"]fs['"]\)/,
  /import\s+os/,
  /import\s+subprocess/,
  /Runtime\.getRuntime/,
  /ProcessBuilder/,
  /exec\s*\(/,
  /eval\s*\(/,
  /__import__/,
];

const validateCode = (code) => {
  if (code.length > config.codeExecution.maxSize) {
    throw new Error('Code exceeds maximum allowed size');
  }
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(code)) {
      throw new Error('Code contains restricted operations');
    }
  }
};

const runWithTimeout = (command, args, timeout) =>
  new Promise((resolve, reject) => {
    const child = execFile(command, args, { timeout, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        if (err.killed) {
          reject(new Error('Execution timed out'));
        } else {
          resolve({ output: stdout, error: stderr || err.message, status: 'error' });
        }
      } else {
        resolve({ output: stdout, error: stderr || null, status: 'success' });
      }
    });
    child.on('error', (err) => reject(err));
  });

const executeJavaScript = async (code) => {
  validateCode(code);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codesync-'));
  const filePath = path.join(tmpDir, 'script.js');
  fs.writeFileSync(filePath, code);
  try {
    const start = Date.now();
    const result = await runWithTimeout('node', [filePath], config.codeExecution.timeout);
    return { ...result, executionTimeMs: Date.now() - start };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const executePython = async (code) => {
  validateCode(code);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codesync-'));
  const filePath = path.join(tmpDir, 'script.py');
  fs.writeFileSync(filePath, code);
  try {
    const start = Date.now();
    const result = await runWithTimeout('python', [filePath], config.codeExecution.timeout);
    return { ...result, executionTimeMs: Date.now() - start };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const executeJava = async (code) => {
  validateCode(code);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codesync-'));
  const classMatch = code.match(/public\s+class\s+(\w+)/);
  const className = classMatch ? classMatch[1] : 'Main';
  const filePath = path.join(tmpDir, `${className}.java`);
  fs.writeFileSync(filePath, code);
  try {
    const start = Date.now();
    await runWithTimeout('javac', [filePath], config.codeExecution.timeout);
    const result = await runWithTimeout('java', ['-cp', tmpDir, className], config.codeExecution.timeout);
    return { ...result, executionTimeMs: Date.now() - start };
  } catch (err) {
    return { output: '', error: err.message, status: 'error', executionTimeMs: 0 };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const execute = async (code, language) => {
  switch (language) {
    case 'javascript':
      return executeJavaScript(code);
    case 'python':
      return executePython(code);
    case 'java':
      return executeJava(code);
    default:
      throw new Error(`Unsupported language: ${language}`);
  }
};

module.exports = { execute, validateCode };
