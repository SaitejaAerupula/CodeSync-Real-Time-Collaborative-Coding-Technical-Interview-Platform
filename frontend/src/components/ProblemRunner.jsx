import { useState } from 'react';
import { Play, Send, Plus, Trash2, CheckCircle, XCircle, Clock, HardDrive } from 'lucide-react';
import { roomAPI } from '../services/apiEndpoints';
import LoadingSpinner from './LoadingSpinner';

const ProblemRunner = ({ roomCode, code, language, problemId, onRunTests }) => {
  const [customTests, setCustomTests] = useState([{ setup: '', call: '', expected: '' }]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [includeHidden, setIncludeHidden] = useState(false);

  const addTest = () => {
    setCustomTests([...customTests, { setup: '', call: '', expected: '' }]);
  };

  const removeTest = (idx) => {
    setCustomTests(customTests.filter((_, i) => i !== idx));
  };

  const updateTest = (idx, field, value) => {
    setCustomTests(customTests.map((t, i) => (i === idx ? { ...t, [field]: value } : t)));
  };

  const runTests = async (submit = false) => {
    setLoading(true);
    try {
      const validCustom = customTests.filter((t) => t.call || t.setup);
      const payload = {
        code,
        language,
        customTests: validCustom.map((t, i) => ({
          name: `Custom ${i + 1}`,
          setup: t.setup,
          call: t.call,
          expected: t.expected,
          hidden: false,
        })),
        includeHidden: submit ? true : includeHidden,
      };

      const { data } = await roomAPI.submitTests(roomCode, payload);
      setResults(data.data.suite);
      onRunTests?.(data.data);
    } catch (err) {
      setResults({
        results: [{ name: 'Error', passed: false, actual: err.response?.data?.message || 'Test run failed' }],
        passed: 0,
        total: 1,
        allPassed: false,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <h3 className="text-sm font-semibold">LeetCode-style Test Runner</h3>
        <div className="flex gap-2">
          <button onClick={() => runTests(false)} disabled={loading || !code} className="btn-secondary text-xs">
            {loading ? <LoadingSpinner size="sm" /> : <><Play className="h-3.5 w-3.5" /> Run Tests</>}
          </button>
          <button onClick={() => runTests(true)} disabled={loading || !code} className="btn-primary text-xs">
            <Send className="h-3.5 w-3.5" /> Submit
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <label className="flex items-center gap-2 text-xs text-gray-500">
          <input type="checkbox" checked={includeHidden} onChange={(e) => setIncludeHidden(e.target.checked)} />
          Include hidden test cases (interviewer preview)
        </label>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Custom Test Cases</span>
            <button onClick={addTest} className="btn-ghost text-xs"><Plus className="h-3.5 w-3.5" /> Add</button>
          </div>
          {customTests.map((test, idx) => (
            <div key={idx} className="mb-2 grid gap-1 rounded-lg bg-gray-50 p-2 dark:bg-gray-800">
              <input placeholder="Setup (e.g. const nums = [2,7,11,15]; const target = 9;)" value={test.setup}
                onChange={(e) => updateTest(idx, 'setup', e.target.value)} className="input text-xs font-mono" />
              <input placeholder="Call (e.g. twoSum(nums, target))" value={test.call}
                onChange={(e) => updateTest(idx, 'call', e.target.value)} className="input text-xs font-mono" />
              <div className="flex gap-1">
                <input placeholder="Expected output (e.g. [0,1])" value={test.expected}
                  onChange={(e) => updateTest(idx, 'expected', e.target.value)} className="input flex-1 text-xs font-mono" />
                {customTests.length > 1 && (
                  <button onClick={() => removeTest(idx)} className="btn-ghost p-2 text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {results && (
          <div>
            <div className="mb-2 flex items-center gap-4 text-sm">
              <span className={results.allPassed ? 'text-green-600' : 'text-red-500'}>
                {results.passed}/{results.total} passed
              </span>
              {results.maxTimeMs != null && (
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="h-3.5 w-3.5" /> {results.maxTimeMs}ms
                </span>
              )}
              {results.maxMemoryKb != null && (
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <HardDrive className="h-3.5 w-3.5" /> {results.maxMemoryKb} KB
                </span>
              )}
            </div>
            <div className="space-y-1">
              {results.results?.map((r, i) => (
                <div key={i} className={`flex items-start gap-2 rounded-lg p-2 text-xs ${
                  r.passed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'
                }`}>
                  {r.passed ? <CheckCircle className="h-4 w-4 shrink-0 text-green-600" /> : <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
                  <div className="flex-1 font-mono">
                    <p className="font-semibold">{r.name}{r.hidden ? ' (hidden)' : ''}</p>
                    {r.input && <p className="text-gray-400">Input: {r.input}</p>}
                    <p>Expected: {r.expected}</p>
                    <p>Got: {r.actual}</p>
                    {r.executionTimeMs != null && <p className="text-gray-400">{r.executionTimeMs}ms · ~{r.memoryKb}KB</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProblemRunner;
