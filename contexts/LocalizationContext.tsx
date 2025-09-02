import { createContext, useContext } from 'react';
import { translations } from '../services/translations';

type Translations = typeof translations.en;

export interface LocalizationContextType {
  t: Translations;
  setLanguage: (language: string) => void;
}

export const LocalizationContext = createContext<LocalizationContextType | undefined>(undefined);

export const useLocalization = (): LocalizationContextType => {
  const context = useContext(LocalizationContext);
  if (!context) {
    throw new Error('useLocalization must be used within a LocalizationProvider');
  }
  return context;
};
