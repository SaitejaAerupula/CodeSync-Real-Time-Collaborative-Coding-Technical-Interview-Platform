const difficultyColors = {
  easy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  hard: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const statusColors = {
  waiting: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  completed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  closed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const Badge = ({ children, variant = 'default', className = '' }) => {
  const colors = {
    ...difficultyColors,
    ...statusColors,
    default: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
    brand: 'bg-brand-100 text-brand-800 dark:bg-brand-900/30 dark:text-brand-400',
  };

  return (
    <span className={`badge capitalize ${colors[variant] || colors.default} ${className}`}>
      {children}
    </span>
  );
};

export default Badge;
