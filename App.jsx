import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AuthModule from './components/AuthModule';
import StudentModule from './components/StudentModule';
import LeadModule from './components/LeadModule';
import AdminModule from './components/AdminModule';
import { ToastBanner } from './components/SharedUI';

function AppRouter() {
  const { authRole, toast } = useApp();

  return (
    <>
      {!authRole && <AuthModule />}
      {authRole === 'student' && <StudentModule />}
      {authRole === 'lead' && <LeadModule />}
      {authRole === 'admin' && <AdminModule />}
      <ToastBanner toast={toast} />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
