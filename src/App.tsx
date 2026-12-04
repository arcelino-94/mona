import { useCallback, useEffect, useState } from 'react';
import { ConsentModal } from './components/auth/ConsentModal';
import { LoginScreen } from './components/auth/LoginScreen';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { UniversalQuickAdd } from './components/layout/UniversalQuickAdd';
import { logQuickWater250, QuickLogModals } from './components/records/QuickLogModals';
import { useAuthSession } from './hooks/useAuthSession';
import { useDailyRecords } from './hooks/useDailyRecords';
import { useTheme } from './hooks/useTheme';
import { DiaryPage } from './pages/DiaryPage';
import { EvolutionPage } from './pages/EvolutionPage';
import { HomePage } from './pages/HomePage';
import { MonaPage } from './pages/MonaPage';
import { ProfilePage } from './pages/ProfilePage';
import {
  dismissProactiveItem,
  evaluateAndDispatchProactive,
  getBrowserNotificationPermission,
  markProactiveItemClicked,
  requestBrowserNotificationPermission,
} from './services/proactive.service';
import { acceptConsents } from './services/user-data.service';
import type { MonaTab, ProactiveNotificationItem } from './types/mona';
import {
  buildHashRoute,
  parseHashRoute,
  type QuickActionKind,
} from './utils/hashNavigation';

function MonaWorkspace() {
  const session = useAuthSession();
  const initialParsed = parseHashRoute(window.location.hash);
  const [activeTab, setActiveTab] = useState<MonaTab>(initialParsed.tab);
  const [activeQuickModal, setActiveQuickModal] = useState<QuickActionKind | null>(
    initialParsed.action || null
  );
  const [chatInitialPrompt, setChatInitialPrompt] = useState<string | undefined>(
    initialParsed.prompt
  );
  const [savingConsent, setSavingConsent] = useState(false);
  const [quickFeedback, setQuickFeedback] = useState<string | null>(null);
  const [proactiveItem, setProactiveItem] = useState<ProactiveNotificationItem | null>(null);
  const [notificationPermission, setNotificationPermission] = useState(() =>
    getBrowserNotificationPermission()
  );

  const { setThemeMode, toggleLightDark } = useTheme(session.bundle?.preferences.themeMode);
  const uid = session.firebaseUser?.uid;
  const timezone = session.bundle?.profile.timezone;
  const { snapshot, loading: loadingRecords } = useDailyRecords(uid, timezone);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      setActiveTab(parsed.tab);
      if (parsed.action) {
        setActiveQuickModal(parsed.action);
      }
      if (parsed.prompt) {
        setChatInitialPrompt(parsed.prompt);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTab = useCallback((tab: MonaTab) => {
    setActiveTab(tab);
    const nextHash = buildHashRoute({ tab });
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  // Avalia lembretes proativos ao abrir e quando o contexto do usuário carrega
  useEffect(() => {
    if (!uid || !session.bundle || !session.bundle.account.privacyAccepted || loadingRecords) {
      return;
    }

    let cancelled = false;
    const runProactiveCheck = () => {
      void evaluateAndDispatchProactive({
        uid,
        profile: session.bundle!.profile,
        preferences: session.bundle!.preferences,
        snapshot,
        dispatchOsNotification: true,
      }).then((res) => {
        if (!cancelled) {
          setProactiveItem(res.activeItem);
        }
      });
    };

    runProactiveCheck();
    const timer = window.setInterval(runProactiveCheck, 15 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [uid, session.bundle, snapshot, loadingRecords]);

  const handleQuickWater250 = useCallback(async () => {
    if (!uid || !session.bundle) return;
    await logQuickWater250(uid, session.bundle.profile.timezone);
    setQuickFeedback('+250 ml adicionados à sua hidratação de hoje.');
  }, [uid, session.bundle]);

  const handleActivateProactive = useCallback(
    (item: ProactiveNotificationItem) => {
      if (!uid || !session.bundle) return;
      void markProactiveItemClicked(uid, item, session.bundle.profile.timezone);
      const parsed = parseHashRoute(item.hashTarget);
      setActiveTab(parsed.tab);
      if (parsed.action) {
        setActiveQuickModal(parsed.action);
      }
      if (parsed.prompt) {
        setChatInitialPrompt(parsed.prompt);
      }
      setProactiveItem(null);
    },
    [uid, session.bundle]
  );

  const handleDismissProactive = useCallback(
    (item: ProactiveNotificationItem) => {
      if (!uid || !session.bundle) return;
      void dismissProactiveItem(uid, item, session.bundle.profile.timezone);
      setProactiveItem(null);
    },
    [uid, session.bundle]
  );

  const handleRequestBrowserPermission = useCallback(async () => {
    if (!uid || !session.bundle) return;
    const perm = await requestBrowserNotificationPermission(uid, session.bundle.profile.timezone);
    setNotificationPermission(perm);
  }, [uid, session.bundle]);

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
        <HomePage
          bundle={session.bundle}
          snapshot={snapshot}
          proactiveItem={proactiveItem}
          notificationPermission={notificationPermission}
          quickFeedback={quickFeedback}
          onNavigate={navigateTab}
          onQuickAction={setActiveQuickModal}
          onQuickWater250={handleQuickWater250}
          onActivateProactive={handleActivateProactive}
          onDismissProactive={handleDismissProactive}
          onRequestBrowserPermission={handleRequestBrowserPermission}
        />
      )}
      {activeTab === 'mona' && (
        <MonaPage
          uid={session.firebaseUser.uid}
          bundle={session.bundle}
          snapshot={snapshot}
          initialPrompt={chatInitialPrompt}
          onConsumeInitialPrompt={() => setChatInitialPrompt(undefined)}
          onUpdated={session.reloadBundle}
        />
      )}
      {activeTab === 'diario' && (
        <DiaryPage
          uid={session.firebaseUser.uid}
          bundle={session.bundle}
          snapshot={snapshot}
          onNavigate={navigateTab}
          onQuickAction={setActiveQuickModal}
          onQuickWater250={handleQuickWater250}
        />
      )}
      {activeTab === 'evolucao' && (
        <EvolutionPage
          bundle={session.bundle}
          snapshot={snapshot}
          onNavigate={navigateTab}
        />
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

      <UniversalQuickAdd
        onSelectAction={setActiveQuickModal}
        onSelectChat={() => navigateTab('mona')}
      />

      <QuickLogModals
        uid={session.firebaseUser.uid}
        profile={session.bundle.profile}
        activeAction={activeQuickModal}
        onClose={() => setActiveQuickModal(null)}
        onSaved={(msg) => setQuickFeedback(msg)}
      />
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
