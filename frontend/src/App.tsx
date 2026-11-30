import { useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { useDarkMode } from './hooks/useDarkMode';
import { Landing } from './components/Landing';
import { LoginForm } from './components/LoginForm';
import { RegisterForm } from './components/RegisterForm';
import { ListsView } from './components/ListsView';
import { ItemsView } from './components/ItemsView';
import { AdminView } from './components/admin/AdminView';
import { Layout } from './components/Layout';
import './index.css';

function App() {
  const { token, user, view, setView, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const [selectedList, setSelectedList] = useState<{ id: number; name: string } | null>(null);

  useEffect(() => {
    if (!token && view !== 'landing' && view !== 'login' && view !== 'register') {
      setView('landing');
    }
  }, [token, view, setView]);

  const handleLoginSuccess = (user: { username: string }) => {
    setView(user.username === 'admin' ? 'admin' : 'lists');
  };

  const handleRegisterSuccess = (user: { username: string }) => {
    setView(user.username === 'admin' ? 'admin' : 'lists');
  };

  const handleSelectList = (list: { id: number; name: string }) => {
    setSelectedList(list);
    setView('items');
  };

  const handleBackFromItems = () => {
    setSelectedList(null);
    setView('lists');
  };

  const handleLogout = () => {
    logout();
  };

  if (view === 'landing') {
    return <Landing onLogin={() => setView('login')} onRegister={() => setView('register')} />;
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
          darkMode={darkMode}
          onToggleDark={toggleDarkMode}
          onLogout={handleLogout}
        />
      )}

      {token && view === 'items' && selectedList && (
        <ItemsView
          token={token}
          list={selectedList}
          onBack={handleBackFromItems}
          user={user}
          darkMode={darkMode}
          onToggleDark={toggleDarkMode}
          onLogout={handleLogout}
        />
      )}

      {token && view === 'admin' && (
        <AdminView
          token={token}
          user={user}
          darkMode={darkMode}
          onToggleDark={toggleDarkMode}
          onLogout={handleLogout}
        />
      )}
    </Layout>
  );
}

export default App;