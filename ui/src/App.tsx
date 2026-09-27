import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CampaignProvider } from './context/CampaignContext';
import { MainLayout } from './components/layout/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { RecipientsPage } from './pages/RecipientsPage';
import { ComposePage } from './pages/ComposePage';
import { PreviewPage } from './pages/PreviewPage';
import { CampaignPage } from './pages/CampaignPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <CampaignProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="recipients" element={<RecipientsPage />} />
            <Route path="compose" element={<ComposePage />} />
            <Route path="preview" element={<PreviewPage />} />
            <Route path="campaign" element={<CampaignPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CampaignProvider>
  );
};

export default App;
