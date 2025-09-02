
import React from 'react';
import { Feedback } from '../types';
import { useLocalization } from '../contexts/LocalizationContext';

interface FeedbackCardProps {
  feedback: Feedback;
}

const FeedbackItem: React.FC<{ title: string; content: string; icon: string }> = ({ title, content, icon }) => (
  <div>
    <h4 className="font-semibold text-sm flex items-center">
      <span className="mr-2 text-lg">{icon}</span>
      {title}
    </h4>
    <p className="text-gray-600 text-sm pl-7">{content}</p>
  </div>
);

const FeedbackCard: React.FC<FeedbackCardProps> = ({ feedback }) => {
  const { t } = useLocalization();

  return (
    <div className="my-4 ml-11 mr-auto max-w-lg">
      <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 p-4 rounded-r-lg shadow-sm">
        <h3 className="font-bold text-base mb-2">{t.feedbackOnLastMessage}</h3>
        <div className="space-y-2">
          <FeedbackItem title={t.registerAndPoliteness} content={feedback.politeness} icon="🤝" />
          <FeedbackItem title={t.grammarAndVocab} content={feedback.grammarAndVocab} icon="📚" />
          <FeedbackItem title={t.suggestedImprovement} content={feedback.improvements} icon="💡" />
        </div>
      </div>
    </div>
  );
};

export default FeedbackCard;