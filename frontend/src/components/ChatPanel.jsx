import { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

const ChatPanel = ({ messages = [], onSend, typingUsers = [] }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    // Typing indicator handled by parent via onTyping callback if needed
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <h3 className="font-semibold text-gray-900 dark:text-white">Chat</h3>
        {typingUsers.length > 0 && (
          <p className="mt-1 text-xs text-gray-400">
            {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </p>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => (
          <div
            key={msg.id || `${msg.created_at}-${msg.message}`}
            className={`${msg.message_type === 'system' ? 'text-center' : ''}`}
          >
            {msg.message_type === 'system' ? (
              <span className="text-xs italic text-gray-400">{msg.message}</span>
            ) : (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium text-brand-600">{msg.sender_name}</span>
                  <span className="text-xs text-gray-400">{formatTime(msg.created_at)}</span>
                </div>
                <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-300">{msg.message}</p>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-gray-200 p-3 dark:border-gray-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder="Type a message..."
            className="input flex-1"
          />
          <button type="submit" className="btn-primary" disabled={!input.trim()}>
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
