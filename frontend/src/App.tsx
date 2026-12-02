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
  const [selectedList, setSelectedList] = useState<{ id: number; name: string; is_owner?: boolean } | null>(null);
  const [searchResult, setSearchResult] = useState<{ id: number; name: string; list_id: number; list_name: string } | null>(null);
  const prevViewRef = useRef(view);

  // Wrap setView to track previous view
  const setViewWrapper = (newView: typeof view) => {
    prevViewRef.current = view;
    setView(newView);
  };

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
    setViewWrapper('items');
  };

  const handleSelectSearchResult = (result: { id: number; name: string; list_id: number; list_name: string }) => {
    setSearchResult(result);
    setSelectedList({ id: result.list_id, name: result.list_name });
    setViewWrapper('items');
  };

  const handleBackFromItems = () => {
    setSelectedList(null);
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
          token={token}
          list={selectedList}
          onBack={handleBackFromItems}
          user={user}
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
