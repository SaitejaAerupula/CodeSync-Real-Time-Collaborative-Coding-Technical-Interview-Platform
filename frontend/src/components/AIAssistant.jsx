import { useState } from 'react';
import { Bot, Sparkles, Brain, MessageSquareQuote, Loader2 } from 'lucide-react';
import { aiAPI } from '../services/apiEndpoints';
import Alert from './Alert';

const AIAssistant = ({ code, language, problemId, problemCategory, problemDifficulty, isInterviewer }) => {
  const [questions, setQuestions] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');

  const handleGenerateQuestions = async () => {
    setLoading('questions');
    setError('');
    try {
      const { data } = await aiAPI.generateQuestions({
        category: problemCategory || 'arrays',
        difficulty: problemDifficulty || 'medium',
        count: 3,
      });
      setQuestions(data.data.questions);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate questions');
    } finally {
      setLoading('');
    }
  };

  const handleAnalyze = async () => {
    setLoading('analyze');
    setError('');
    try {
      const { data } = await aiAPI.analyzeSolution({ code, language, problemId });
      setAnalysis(data.data.analysis);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to analyze solution');
    } finally {
      setLoading('');
    }
  };

  const handleFeedback = async () => {
    setLoading('feedback');
    setError('');
    try {
      const { data } = await aiAPI.getFeedback({ code, language, problemId, includeHidden: isInterviewer });
      setFeedback(data.data.feedback);
      setAnalysis(data.data.analysis);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate feedback');
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="border-b border-gray-200 bg-gradient-to-r from-brand-600 to-purple-600 px-4 py-3 dark:border-gray-700">
        <div className="flex items-center gap-2 text-white">
          <Bot className="h-5 w-5" />
          <h3 className="font-semibold">AI Interview Assistant</h3>
        </div>
        <p className="mt-1 text-xs text-brand-100">Generate questions, analyze solutions, automated feedback</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-gray-200 p-3 dark:border-gray-700">
        <button onClick={handleGenerateQuestions} disabled={!!loading} className="btn-secondary text-xs">
          {loading === 'questions' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Questions
        </button>
        <button onClick={handleAnalyze} disabled={!!loading || !code} className="btn-secondary text-xs">
          {loading === 'analyze' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5" />}
          Analyze
        </button>
        <button onClick={handleFeedback} disabled={!!loading || !code} className="btn-primary text-xs">
          {loading === 'feedback' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageSquareQuote className="h-3.5 w-3.5" />}
          Full Feedback
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {error && <Alert type="error" message={error} onClose={() => setError('')} />}

        {questions.length > 0 && (
          <div>
            <h4 className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Generated Questions</h4>
            <ol className="list-decimal space-y-2 pl-4 text-sm text-gray-600 dark:text-gray-400">
              {questions.map((q) => (
                <li key={q.id}>
                  <p>{q.question}</p>
                  <ul className="mt-1 list-disc pl-4 text-xs text-gray-400">
                    {q.followUps?.slice(0, 2).map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        )}

        {analysis && (
          <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
            <h4 className="mb-2 text-sm font-semibold">Solution Analysis</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>Score: <strong className="text-brand-600">{analysis.score}/10</strong></div>
              <div>Time: <strong>{analysis.complexity?.time}</strong></div>
              <div>Space: <strong>{analysis.complexity?.space}</strong></div>
            </div>
            {analysis.strengths?.length > 0 && (
              <div className="mt-2 text-xs text-green-600">
                {analysis.strengths.map((s, i) => <p key={i}>+ {s}</p>)}
              </div>
            )}
            {analysis.improvements?.length > 0 && (
              <div className="mt-2 text-xs text-orange-600">
                {analysis.improvements.map((s, i) => <p key={i}>→ {s}</p>)}
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 dark:border-brand-800 dark:bg-brand-900/20">
            <h4 className="mb-2 text-sm font-semibold">Automated Feedback</h4>
            <pre className="whitespace-pre-wrap text-xs text-gray-700 dark:text-gray-300">{feedback}</pre>
          </div>
        )}

        {!questions.length && !analysis && !feedback && (
          <p className="text-center text-sm text-gray-400">
            Use the buttons above to generate interview questions or analyze the candidate&apos;s code.
          </p>
        )}
      </div>
    </div>
  );
};

export default AIAssistant;
