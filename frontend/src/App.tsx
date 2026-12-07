import { useEffect, useState, useRef } from 'react';
import { AuthProvider, useAuth } from './hooks/AuthContext';
import { Landing } from './components/Landing';
import { LoginForm } from './components/LoginForm';
import { RegisterForm } from './components/RegisterForm';
import { ListsView } from './components/ListsView';
import { ItemsView } from './components/ItemsView';
import { SearchView } from './components/SearchView';
import { AdminView } from './components/admin/AdminView';
import { Layout } from './components/Layout';
import './index.css';

function AppContent() {
  const { token, user, view, setView, logout } = useAuth();
  const [selectedList, setSelectedList] = useState<{ id: number; name: string; is_owner?: boolean } | null>(() => {
    const stored = localStorage.getItem('selectedList');
    if (!stored) return null;
    try {
      const list = JSON.parse(stored);
      return typeof list.id === 'number' && typeof list.name === 'string' ? list : null;
    } catch {
      return null;
    }
  });
  const prevViewRef = useRef(view);

  // Wrap setView to track previous view
  const setViewWrapper = (newView: typeof view) => {
    prevViewRef.current = view;
    setView(newView);
  };

  useEffect(() => {
    if (view === 'items' && !selectedList) setView('lists');
  }, [view, selectedList, setView]);

  useEffect(() => {
    console.log('App useEffect:', { token: !!token, view, prevView: prevViewRef.current });
    if (
      !token &&
      view !== 'landing' &&
      view !== 'login' &&
      view !== 'register' &&
      view !== 'search' &&
      prevViewRef.current !== 'register' &&
      prevViewRef.current !== 'login'
    ) {
      console.log('App useEffect: REDIRECTING to landing');
      setView('landing');
    }
  }, [token, view, setView]);

  console.log('App RENDER:', { token: !!token, view, user: user?.username });

  const handleLoginSuccess = (user: { username: string }) => {
    setViewWrapper(user.username === 'admin' ? 'admin' : 'lists');
  };

  const handleRegisterSuccess = (user: { username: string }) => {
    console.log('handleRegisterSuccess called with:', user);
    // View is already set in useAuth.register()
  };

  const handleSelectList = (list: { id: number; name: string; is_owner?: boolean }) => {
    setSelectedList(list);
    localStorage.setItem('selectedList', JSON.stringify(list));
    setViewWrapper('items');
  };

  const handleSelectSearchResult = (result: { id: number; name: string; list_id: number; list_name: string }) => {
    const list = { id: result.list_id, name: result.list_name };
    setSelectedList(list);
    localStorage.setItem('selectedList', JSON.stringify(list));
    setViewWrapper('items');
  };

  const handleBackFromItems = () => {
    setSelectedList(null);
    localStorage.removeItem('selectedList');
    setViewWrapper('lists');
  };

  const handleLogout = () => {
    logout();
  };

  if (view === 'landing') {
    return <Landing onLogin={() => setViewWrapper('login')} onRegister={() => setViewWrapper('register')} />;
  }

  if (view === 'login') {
    return <LoginForm onSuccess={handleLoginSuccess} />;
  }

  if (view === 'register') {
    return <RegisterForm onSuccess={handleRegisterSuccess} />;
  }

  return (
    <Layout>
      {token && view === 'lists' && (
        <ListsView
          token={token}
          onSelectList={handleSelectList}
          user={user}
          onLogout={handleLogout}
          onSearch={() => setView('search')}
        />)}

      {token && view === 'search' && (
        <SearchView
          onClose={() => setView('lists')}
          onSelectResult={handleSelectSearchResult}
        />)}

      {token && view === 'items' && selectedList && (
        <ItemsView
          list={selectedList}
          onBack={handleBackFromItems}
          onLogout={handleLogout}
        />)}

      {token && view === 'admin' && (
        <AdminView
          token={token}
          user={user}
          onLogout={handleLogout}
        />)}
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
