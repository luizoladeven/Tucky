import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppLocale, UserProfile } from '../types';
import {
  detectUserLocaleAndProfile,
  updateUserProfileLocale,
  translations,
  LOCALE_CONFIGS,
  LocaleConfig,
} from '../services/i18n';

interface I18nContextType {
  locale: AppLocale;
  country: 'BR' | 'US';
  currency: 'BRL' | 'USD';
  userProfile: UserProfile;
  t: typeof translations['pt-BR'];
  config: LocaleConfig;
  setLocale: (newLocale: AppLocale) => void;
  updateUserId: (newId: string) => void;
}

const I18nContext = createContext<I18nContextType | null>(null);

export const I18nProvider: React.FC<{
  children: React.ReactNode;
  initialLocale?: AppLocale;
  initialUserId?: string;
  onProfileChange?: (profile: UserProfile) => void;
}> = ({ children, initialLocale, initialUserId, onProfileChange }) => {
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const profile = detectUserLocaleAndProfile();
    if (initialLocale && initialLocale !== profile.locale) {
      return updateUserProfileLocale(profile, initialLocale);
    }
    if (initialUserId && initialUserId !== profile.id) {
      return { ...profile, id: initialUserId };
    }
    return profile;
  });

  const setLocale = (newLocale: AppLocale) => {
    const updated = updateUserProfileLocale(userProfile, newLocale);
    setUserProfile(updated);
    onProfileChange?.(updated);
  };

  const updateUserId = (newId: string) => {
    // Check if newId specifies country
    let newCountry = userProfile.country;
    let newLocale = userProfile.locale;
    const lower = newId.toLowerCase();

    if (lower.includes('_br') || lower.startsWith('br_') || lower.endsWith('_br')) {
      newCountry = 'BR';
      newLocale = 'pt-BR';
    } else if (lower.includes('_us') || lower.startsWith('us_') || lower.endsWith('_us')) {
      newCountry = 'US';
      newLocale = 'en-US';
    }

    const updated: UserProfile = {
      id: newId,
      country: newCountry,
      locale: newLocale,
      currency: newCountry === 'BR' ? 'BRL' : 'USD',
    };
    setUserProfile(updated);
    localStorage.setItem('tucky_user_profile', JSON.stringify(updated));
    onProfileChange?.(updated);
  };

  const currentLocale = userProfile.locale;
  const currentConfig = LOCALE_CONFIGS[currentLocale];
  const t = translations[currentLocale];

  return (
    <I18nContext.Provider
      value={{
        locale: currentLocale,
        country: userProfile.country,
        currency: userProfile.currency,
        userProfile,
        t,
        config: currentConfig,
        setLocale,
        updateUserId,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};
