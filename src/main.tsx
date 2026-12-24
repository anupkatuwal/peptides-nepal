import React from 'react';
import ReactDOM from 'react-dom/client';
import { ContentProvider } from './context/ContentContext';
import AppContent from './App';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/source-serif-4';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ContentProvider>
      <AppContent />
    </ContentProvider>
  </React.StrictMode>
);
