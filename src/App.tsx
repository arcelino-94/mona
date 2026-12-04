import { useCallback, useEffect, useState } from 'react';
import { ConsentModal } from './components/auth/ConsentModal';
import { LoginScreen } from './components/auth/LoginScreen';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { useAuthSession } from './hooks/useAuthSession';
import { useTheme } from './hooks/useTheme';
import { DiaryPage } from './pages/DiaryPage';
import { EvolutionPage } from './pages/EvolutionPage';
import { HomePage } from './pages/HomePage';
import { MonaPage } from './pages/MonaPage';
import { ProfilePage } from './pages/ProfilePage';
import { acceptConsents } from './services/user-data.service';
import type { MonaTab } from './types/mona';

const VALID_TABS: MonaTab[] = ['inicio', 'mona', 'diario', 'evolucao', 'perfil'];

function readTabFromHash(): MonaTab {
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase() as MonaTab;
  return VALID_TABS.includes(raw) ? raw : 'inicio';
}

function MonaWorkspace() {
  const session = useAuthSession();
  const [activeTab, setActiveTab] = useState<MonaTab>(() => readTabFromHash());
  const [savingConsent, setSavingConsent] = useState(false);

  const { setThemeMode, toggleLightDark } = useTheme(session.bundle?.preferences.themeMode);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTab = useCallback((tab: MonaTab) => {
    setActiveTab(tab);
    const nextHash = `#${tab}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  if (session.loading) {
    return (
      <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-semibold text-[#5B2358] dark:text-[#E8D6F5]">
            M·O·N·A
          </p>
          <p className="text-sm text-[#64506F] dark:text-[#B79FC9]">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!session.firebaseUser || !session.bundle) {
    return (
      <LoginScreen
        signingIn={session.signingIn}
        authError={session.authError}
        onLoginPopup={session.loginWithPopup}
        onLoginRedirect={session.loginWithRedirect}
        onClearError={session.clearAuthError}
        onToggleTheme={toggleLightDark}
      />
    );
  }

  if (!session.bundle.account.privacyAccepted) {
    return (
      <ConsentModal
        userName={session.bundle.profile.nickname}
        submitting={savingConsent}
        onConfirm={async (consent) => {
          setSavingConsent(true);
          try {
            await acceptConsents(session.firebaseUser!.uid, consent);
            await session.reloadBundle();
          } finally {
            setSavingConsent(false);
          }
        }}
        onLogout={session.logoutAndWipe}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={navigateTab}
      nickname={session.bundle.profile.nickname}
      onToggleTheme={toggleLightDark}
      onLogout={session.logoutAndWipe}
    >
      {activeTab === 'inicio' && (
        <HomePage bundle={session.bundle} onNavigate={navigateTab} />
      )}
      {activeTab === 'mona' && (
        <MonaPage
          uid={session.firebaseUser.uid}
          bundle={session.bundle}
          onUpdated={session.reloadBundle}
        />
      )}
      {activeTab === 'diario' && (
        <DiaryPage bundle={session.bundle} onNavigate={navigateTab} />
      )}
      {activeTab === 'evolucao' && (
        <EvolutionPage bundle={session.bundle} onNavigate={navigateTab} />
      )}
      {activeTab === 'perfil' && (
        <ProfilePage
          uid={session.firebaseUser.uid}
          email={session.bundle.account.email}
          bundle={session.bundle}
          onUpdated={session.reloadBundle}
          onThemeChange={setThemeMode}
          onLogoutAndWipe={session.logoutAndWipe}
        />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MonaWorkspace />
    </ErrorBoundary>
  );
}
