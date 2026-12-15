import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../services/userAPI";
import { Button, Input, GlassCard } from "../components/ui/index";
import { DEMO_ONLY, enableDemoMode } from "../demo/demoStore";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleDemo = () => {
    enableDemoMode();
    navigate("/dashboard");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await loginUser({ email, password, remember });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Login - CryptoChat";
  }, []);

  // Email icon
  const EmailIcon = () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
      />
    </svg>
  );

  // Lock icon
  const LockIcon = () => (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50 to-primary-100 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-r from-primary-400/20 to-secondary-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-secondary-400/20 to-primary-400/20 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-2xl flex items-center justify-center">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 mb-2">
            {DEMO_ONLY ? "CryptoChat" : "Welcome Back"}
          </h1>
          <p className="text-neutral-600 text-lg">
            {DEMO_ONLY ? (
              "An AI research assistant for crypto markets"
            ) : (
              <>
                Sign in to{" "}
                <span className="font-semibold text-primary-600">CryptoChat</span>
              </>
            )}
          </p>
        </div>

        {/* Login Form */}
        <GlassCard className="p-6 md:p-8">
          {DEMO_ONLY ? (
            <div className="space-y-5 text-center">
              <p className="text-neutral-700">
                Explore the dashboard, wallet, market pages, news and AI chat with sample data. No
                account needed.
              </p>
              <Button type="button" size="lg" className="w-full" onClick={handleDemo}>
                Enter the demo
              </Button>
              <p className="text-xs text-neutral-500">
                This hosted copy runs without a server, so prices, news and AI answers are
                samples. Sign-in, live data and live AI run in the full app:{" "}
                <a
                  href="https://github.com/eppm27/CryptoChat"
                  className="font-medium text-primary-600 hover:text-primary-700"
                >
                  code on GitHub
                </a>
                .
              </p>
            </div>
          ) : (
          <>
          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="p-4 bg-danger-50 border border-danger-200 text-danger-700 rounded-xl text-sm animate-slide-down">
                {error}
              </div>
            )}

            <Input
              name="email"
              type="email"
              label="Email Address"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<EmailIcon />}
              required
            />

            <Input
              name="password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<LockIcon />}
              required
            />

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 text-primary-600 bg-neutral-100 border-neutral-300 rounded focus:ring-primary-500 focus:ring-2"
                />
                <span className="ml-2 text-sm text-neutral-600">
                  Remember me
                </span>
              </label>
              <Link
                to="/forgot"
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="w-full"
            >
              Sign In
            </Button>

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-neutral-200" />
              <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">or</span>
              <span className="h-px flex-1 bg-neutral-200" />
            </div>

            <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleDemo}>
              Explore recruiter demo
            </Button>
            <p className="text-center text-xs text-neutral-500">
              Uses sample data. No account or API keys required.
            </p>
          </form>

          <div className="mt-6 text-center">
            <p className="text-neutral-600">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="text-primary-600 hover:text-primary-700 font-semibold"
              >
                Sign up
              </Link>
            </p>
          </div>
          </>
          )}
        </GlassCard>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-neutral-500 text-sm">
            Portfolio demonstration project. Crypto information is educational, not financial advice.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
