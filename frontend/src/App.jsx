import "./App.css";
import { BrowserRouter, Navigate, Routes, Route, useLocation } from "react-router-dom";
import React, { lazy, Suspense, useEffect } from "react";
import Navigation from "./components/Navigation.jsx";
import ScrollToTop from "./components/ScrollToTop";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/ProtectedRoute";
import { DEMO_ONLY } from "./demo/demoStore";
import { BitFace } from "./components/ui";

const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const Dashboard = lazy(() => import("./pages/DashboardPage.jsx"));
const WatchlistPage = lazy(() => import("./pages/WatchlistPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage.jsx"));
const SavedPage = lazy(() => import("./pages/SavedPage.jsx"));
const ChatPage = lazy(() => import("./pages/ChatPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const WalletPage = lazy(() => import("./pages/WalletPage"));
const NewsPage = lazy(() => import("./pages/NewsPage"));
const ChatListPage = lazy(() => import("./pages/ChatlistPage.jsx"));
const CryptoDetailsPage = lazy(() => import("./pages/CryptoDetailsPage"));
const CryptoExplorePage = lazy(() => import("./pages/CryptoExplorePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

const protectedPage = (page) => <ProtectedRoute>{page}</ProtectedRoute>;
// Account pages need the API server, so a demo-only deployment sends them back to the start.
const accountPage = (page) => (DEMO_ONLY ? <Navigate to="/" replace /> : page);

const PageLoading = () => (
  <div
    className="flex min-h-[60vh] items-center justify-center gap-3 text-muted"
    role="status"
    aria-live="polite"
  >
    <BitFace mood="thinking" className="text-4xl" />
    <span>
      loading<span className="term-cursor ml-1" aria-hidden="true" />
    </span>
  </div>
);

function App() {
  useEffect(() => {
    document.title = "CryptoChat";
  }, []);

  return (
    <BrowserRouter>
       <ScrollToTop /> 
      <Main />  
    </BrowserRouter>
  );
}

function Main() {
  const location = useLocation();
  const noNavRoutes = ["/", "/register", "/forgot"];

  return (
    <div className="min-h-screen">
      {!noNavRoutes.includes(location.pathname) && <Navigation />}

      <main
        id="main"
        tabIndex={-1}
        className={noNavRoutes.includes(location.pathname) ? "" : "pb-20 md:pb-8"}
      >
        {/* Keyed by address: a page that fails shows the error card, but the menu stays and
            moving to another page starts fresh. */}
        <ErrorBoundary key={location.pathname}>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/dashboard" element={protectedPage(<Dashboard />)} />
            <Route path="/watchlist" element={protectedPage(<WatchlistPage />)} />
            <Route path="/register" element={accountPage(<RegisterPage />)} />
            <Route path="/saved" element={protectedPage(<SavedPage />)} />
            <Route path="/chat" element={protectedPage(<ChatListPage />)} />
            <Route path="/chat/:chatId" element={protectedPage(<ChatPage />)} />
            <Route path="/forgot" element={accountPage(<ForgotPasswordPage />)} />
            <Route
              path="/password/reset/:userId/:token"
              element={accountPage(<ResetPasswordPage />)}
            />
            <Route path="/profile" element={protectedPage(<ProfilePage />)} />
            <Route path="/editProfile" element={protectedPage(<EditProfile />)} />
            <Route path="/wallet" element={protectedPage(<WalletPage />)} />
            <Route path="/news" element={protectedPage(<NewsPage />)} />
            <Route
              path="/cryptoDetails/:cryptoId"
              element={protectedPage(<CryptoDetailsPage />)}
            />
            <Route path="/cryptos" element={protectedPage(<CryptoExplorePage />)} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
