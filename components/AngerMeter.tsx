
import React from 'react';
import { useLocalization } from '../contexts/LocalizationContext';

interface AngerMeterProps {
  level: number; // 0-10
}

const AngerMeter: React.FC<AngerMeterProps> = ({ level }) => {
  const { t } = useLocalization();
  const percentage = level * 10;
  
  const getColor = () => {
    if (level <= 3) return 'bg-green-500';
    if (level <= 7) return 'bg-yellow-500';
    return 'bg-red-600';
  };

  const getEmoji = () => {
    if (level <= 2) return '🙂';
    if (level <= 4) return '😐';
    if (level <= 6) return '😕';
    if (level <= 8) return '😠';
    return '😡';
  }

  return (
    <div className="bg-white p-3 rounded-lg shadow-md mb-4 sticky top-4 z-10">
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-semibold text-gray-700">{t.customerMood}</span>
        <span className="text-2xl">{getEmoji()}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-4">
        <div
          className={`h-4 rounded-full transition-all duration-500 ease-in-out ${getColor()}`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>{t.calm}</span>
        <span>{t.furious}</span>
      </div>
    </div>
  );
};

export default AngerMeter;