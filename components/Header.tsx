import React from 'react';
import { useLocalization } from '../contexts/LocalizationContext';


interface HeaderProps {
  onToggleSidebar: () => void;
  onOpenSettings: () => void;
  companyName: string;
}

const Header: React.FC<HeaderProps> = ({ onToggleSidebar, onOpenSettings, companyName }) => {
  const { t } = useLocalization();
  const companyInitial = companyName ? companyName.charAt(0).toUpperCase() : 'M';

  return (
    <header className="bg-white shadow-md w-full p-4 border-b-4 border-red-600 z-20 relative">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
         <button 
            onClick={onToggleSidebar} 
            className="p-2 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-400"
            aria-label="Toggle conversation history"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        <div className="flex items-center justify-center space-x-4 flex-grow">
          <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center text-red-600 font-bold text-4xl transform -rotate-12">
            {companyInitial}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">{companyName}</h1>
            <p className="text-sm text-gray-500">{t.customerServicePractice}</p>
          </div>
        </div>
        <button 
          onClick={onOpenSettings} 
          className="p-2 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-400"
          aria-label="Open settings"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </button>
      </div>
    </header>
  );
};

export default Header;