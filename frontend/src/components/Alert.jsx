import { AlertCircle, CheckCircle, Info, XCircle } from 'lucide-react';

const icons = {
  error: XCircle,
  success: CheckCircle,
  warning: AlertCircle,
  info: Info,
};

const styles = {
  error: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',
  success: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
  warning: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800',
  info: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
};

const Alert = ({ type = 'info', message, onClose }) => {
  const Icon = icons[type];

  return (
    <div className={`flex items-center gap-3 rounded-lg border p-4 ${styles[type]}`}>
      <Icon className="h-5 w-5 shrink-0" />
      <p className="flex-1 text-sm">{message}</p>
      {onClose && (
        <button onClick={onClose} className="shrink-0 opacity-70 hover:opacity-100">
          <XCircle className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export default Alert;
