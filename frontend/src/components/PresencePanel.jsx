import { Users } from 'lucide-react';

const PresencePanel = ({ participants = [] }) => (
  <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
    <div className="mb-3 flex items-center gap-2">
      <Users className="h-4 w-4 text-gray-400" />
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
        Participants ({participants.length})
      </h3>
    </div>
    <ul className="space-y-2">
      {participants.map((p) => (
        <li key={p.user_id || p.id} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          <span className="text-sm text-gray-700 dark:text-gray-300">{p.name}</span>
          <span className="badge bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 text-[10px] capitalize">
            {p.role || p.participant_role}
          </span>
        </li>
      ))}
      {participants.length === 0 && (
        <li className="text-sm text-gray-400">No participants yet</li>
      )}
    </ul>
  </div>
);

export default PresencePanel;
