import React, { useState } from 'react';
import { Scenario } from '../types';
import { useLocalization } from '../contexts/LocalizationContext';

interface ScenarioSetupProps {
  onStartScenario: (scenario: Scenario) => void;
  isLoading: boolean;
  error: string | null;
  hasApiKey: boolean;
  onOpenSettings: () => void;
}

const ScenarioSetup: React.FC<ScenarioSetupProps> = ({ onStartScenario, isLoading, error, hasApiKey, onOpenSettings }) => {
  const { t, setLanguage: setAppLanguage } = useLocalization();
  const [company, setCompany] = useState('');
  const [customerProblem, setCustomerProblem] = useState('');
  const [language, setLanguage] = useState('English');
  const [customerLanguageLevel, setCustomerLanguageLevel] = useState('B1');

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    setLanguage(newLang); // Update local state for form submission
    setAppLanguage(newLang); // Update global state for UI translation
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (company.trim() && customerProblem.trim()) {
      onStartScenario({
        company,
        customerProblem,
        language,
        customerLanguageLevel,
      });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-lg p-8 space-y-6 bg-white rounded-xl shadow-lg">
        <div className="text-center">
          <div className="inline-block w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center text-red-600 font-bold text-5xl transform -rotate-12 mb-4">
            {company ? company.charAt(0).toUpperCase() : '★'}
          </div>
          <h1 className="text-3xl font-bold text-gray-800">{t.createScenarioTitle}</h1>
          <p className="mt-2 text-gray-500">{t.createScenarioSubtitle}</p>
        </div>
        
        {!hasApiKey && (
            <div className="p-3 bg-yellow-100 border border-yellow-400 text-yellow-800 rounded-md text-sm" role="alert">
                <p>
                  <span className="font-bold">API Key Required:</span> A Google API key is needed to create scenarios.
                  <button onClick={onOpenSettings} className="ml-2 font-semibold underline hover:text-yellow-900 focus:outline-none">
                    Click here to enter your key.
                  </button>
                </p>
            </div>
        )}

        {error && (
            <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-md text-sm" role="alert">
                <p><span className="font-bold">{t.error}</span> {error}</p>
            </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="company" className="block text-sm font-medium text-gray-700">
              {t.companyNameLabel}
            </label>
            <input
              id="company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder={t.companyNamePlaceholder}
              required
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 text-gray-900"
            />
          </div>
          <div>
            <label htmlFor="problem" className="block text-sm font-medium text-gray-700">
              {t.customerProblemLabel}
            </label>
            <textarea
              id="problem"
              value={customerProblem}
              onChange={(e) => setCustomerProblem(e.target.value)}
              placeholder={t.customerProblemPlaceholder}
              required
              rows={3}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 resize-none text-gray-900"
            />
          </div>
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-gray-700">
              {t.languageLabel}
            </label>
            <select
              id="language"
              value={language}
              onChange={handleLanguageChange}
              className="mt-1 block w-full pl-3 pr-10 py-2 bg-white text-base border border-gray-300 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm rounded-md text-gray-900"
            >
              <option value="English">English</option>
              <option value="French">Français</option>
              <option value="Spanish">Español</option>
              <option value="German">Deutsch</option>
            </select>
          </div>
          <div>
            <label htmlFor="language-level" className="block text-sm font-medium text-gray-700">
              {t.customerLanguageLevelLabel}
            </label>
            <select
              id="language-level"
              value={customerLanguageLevel}
              onChange={(e) => setCustomerLanguageLevel(e.target.value)}
              className="mt-1 block w-full pl-3 pr-10 py-2 bg-white text-base border border-gray-300 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm rounded-md text-gray-900"
            >
              <option value="A1">A1 Beginner</option>
              <option value="A2">A2 Elementary</option>
              <option value="B1">B1 Pre-intermediate</option>
              <option value="B2">B2 Intermediate</option>
              <option value="C1">C1 Advanced</option>
            </select>
          </div>
          <div>
            <button
              type="submit"
              disabled={isLoading || !company.trim() || !customerProblem.trim() || !hasApiKey}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isLoading ? t.starting : t.startPractice}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScenarioSetup;