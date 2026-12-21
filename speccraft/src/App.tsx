import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import AIAnalysis from './pages/AIAnalysis';
import CreateProject from './pages/CreateProject';
import Dashboard from './pages/Dashboard';
import DocumentPreviewPage from './pages/DocumentPreviewPage';
import ForgotPassword from './pages/ForgotPassword';
import HelpSupport from './pages/HelpSupport';
import Home from './pages/Home';
import Login from './pages/Login';
import MyDocuments from './pages/MyDocuments';
import Requirements from './pages/Requirements';
import Settings from './pages/Settings';
import Signup from './pages/Signup';
import Templates from './pages/Templates';

function RequireAuth({ children }: { children: React.ReactElement }) {
  const { user } = useApp();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }
  return children;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/projects/new" element={<RequireAuth><CreateProject /></RequireAuth>} />
          <Route path="/requirements" element={<RequireAuth><Requirements /></RequireAuth>} />
          <Route path="/ai-assistant" element={<RequireAuth><AIAnalysis /></RequireAuth>} />
          <Route path="/documents" element={<RequireAuth><MyDocuments /></RequireAuth>} />
          <Route path="/documents/:id" element={<RequireAuth><DocumentPreviewPage /></RequireAuth>} />
          <Route path="/templates" element={<RequireAuth><Templates /></RequireAuth>} />
          <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="/help" element={<RequireAuth><HelpSupport /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
