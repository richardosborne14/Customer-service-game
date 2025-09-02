import React from 'react';
import { useLocalization } from '../contexts/LocalizationContext';

interface ConversationEndCardProps {
  status: 'success' | 'failed';
  onNewScenario: () => void;
}

const ConversationEndCard: React.FC<ConversationEndCardProps> = ({ status, onNewScenario }) => {
  const { t } = useLocalization();
  const isSuccess = status === 'success';

  const content = {
    success: {
      bgColor: 'bg-green-100',
      borderColor: 'border-green-500',
      textColor: 'text-green-800',
      icon: '🎉',
      title: t.successTitle,
      message: t.successMessage,
      buttonColor: 'bg-green-600 hover:bg-green-700 focus:ring-green-500',
    },
    failed: {
      bgColor: 'bg-red-100',
      borderColor: 'border-red-500',
      textColor: 'text-red-800',
      icon: '😥',
      title: t.failureTitle,
      message: t.failureMessage,
      buttonColor: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
    },
  };

  const current = content[status];

  return (
    <div className={`my-4 p-4 border-l-4 rounded-r-lg shadow-md ${current.bgColor} ${current.borderColor} ${current.textColor}`}>
      <div className="flex items-center">
        <div className="text-4xl mr-4">{current.icon}</div>
        <div>
          <h3 className="font-bold text-lg">{current.title}</h3>
          <p>{current.message}</p>
        </div>
      </div>
      <div className="mt-4 text-right">
        <button
          onClick={onNewScenario}
          className={`px-4 py-2 text-sm font-medium text-white rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${current.buttonColor}`}
        >
          {t.startNewScenario}
        </button>
      </div>
    </div>
  );
};

export default ConversationEndCard;