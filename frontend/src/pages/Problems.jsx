import { useState, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import { problemAPI } from '../services/apiEndpoints';

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'arrays', label: 'Arrays' },
  { value: 'strings', label: 'Strings' },
  { value: 'linked_lists', label: 'Linked Lists' },
  { value: 'trees', label: 'Trees' },
  { value: 'graphs', label: 'Graphs' },
  { value: 'dynamic_programming', label: 'Dynamic Programming' },
];

const DIFFICULTIES = [
  { value: '', label: 'All Difficulties' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const Problems = () => {
  const [problems, setProblems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', category: '', difficulty: '', page: 1 });
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  useEffect(() => {
    loadProblems();
  }, [filters.page, filters.category, filters.difficulty]);

  const loadProblems = async () => {
    setLoading(true);
    try {
      const { data } = await problemAPI.getAll({
        page: filters.page,
        limit: 10,
        category: filters.category || undefined,
        difficulty: filters.difficulty || undefined,
        search: filters.search || undefined,
      });
      setProblems(data.data.problems);
      setPagination({ total: data.data.total, totalPages: data.data.totalPages });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load problems');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters({ ...filters, page: 1 });
    loadProblems();
  };

  const viewProblem = async (id) => {
    try {
      const { data } = await problemAPI.getById(id);
      setSelected(data.data.problem);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load problem');
    }
  };

  const formatCategory = (cat) => cat?.replace(/_/g, ' ');

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Problem Library</h1>
        <p className="text-gray-600 dark:text-gray-400">Browse and practice coding challenges</p>
      </div>

      {error && <div className="mb-4"><Alert type="error" message={error} onClose={() => setError('')} /></div>}

      <div className="mb-6 flex flex-wrap gap-3">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2 min-w-[200px]">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search problems..."
              className="input pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">Search</button>
        </form>
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
          className="input w-auto"
        >
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select
          value={filters.difficulty}
          onChange={(e) => setFilters({ ...filters, difficulty: e.target.value, page: 1 })}
          className="input w-auto"
        >
          {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
          ) : problems.length === 0 ? (
            <div className="card text-center text-gray-400">No problems found</div>
          ) : (
            <div className="space-y-3">
              {problems.map((problem) => (
                <div
                  key={problem.id}
                  onClick={() => viewProblem(problem.id)}
                  className={`card cursor-pointer transition-colors hover:border-brand-300 dark:hover:border-brand-700 ${
                    selected?.id === problem.id ? 'border-brand-500' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{problem.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-gray-500">{problem.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={problem.difficulty}>{problem.difficulty}</Badge>
                      <span className="text-xs text-gray-400 capitalize">{formatCategory(problem.category)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-4">
              <button
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                disabled={filters.page <= 1}
                className="btn-ghost"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm text-gray-500">
                Page {filters.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                disabled={filters.page >= pagination.totalPages}
                className="btn-ghost"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div>
          {selected ? (
            <div className="card sticky top-24">
              <h2 className="mb-2 text-lg font-bold">{selected.title}</h2>
              <div className="mb-4 flex gap-2">
                <Badge variant={selected.difficulty}>{selected.difficulty}</Badge>
                <Badge variant="brand">{formatCategory(selected.category)}</Badge>
              </div>
              <pre className="whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-400">
                {selected.description}
              </pre>
              {selected.test_cases?.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-2 text-sm font-semibold">Test Cases</h4>
                  {selected.test_cases.map((tc, i) => (
                    <div key={i} className="mb-2 rounded bg-gray-50 p-2 text-xs dark:bg-gray-800">
                      <p>Input: {tc.input}</p>
                      <p>Output: {tc.output}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="card text-center text-gray-400">
              Select a problem to view details
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Problems;
