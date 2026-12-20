import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider, pickLocale } from '@/shared/i18n';
import { App } from './app';
import './shared/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider locale={pickLocale(navigator.languages)}>
      <App />
    </I18nProvider>
  </StrictMode>,
);
