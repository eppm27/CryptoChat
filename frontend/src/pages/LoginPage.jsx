import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../services/userAPI";
import { Button, Input } from "../components/ui/index";
import AuthShell from "../components/AuthShell";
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

  const errorBox = error && (
    <p role="alert" className="border border-down px-3 py-2 text-sm text-down">
      <span aria-hidden="true">[x_x] </span>
      {error}
    </p>
  );

  if (DEMO_ONLY) {
    return (
      <AuthShell
        title="Demo"
        heading="CryptoChat"
        subheading="An AI research assistant for crypto markets"
      >
        <div className="space-y-4">
          <p>
            Explore the dashboard, wallet, market pages, news and AI chat with sample data. No
            account needed.
          </p>
          <Button type="button" size="lg" className="w-full" onClick={handleDemo}>
            Enter the demo
          </Button>
          <p className="text-xs text-muted">
            This hosted copy runs without a server, so prices, news and AI answers are samples.
            Sign-in, live data and live AI run in the full app:{" "}
            <a href="https://github.com/eppm27/CryptoChat" className="text-bit hover:underline">
              code on GitHub
            </a>
            .
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Login"
      heading="Welcome Back"
      subheading="Sign in to CryptoChat"
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to="/register" className="font-bold text-amber hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {errorBox}
        <Input
          name="email"
          type="email"
          label="Email Address"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          name="password"
          type="password"
          label="Password"
          placeholder="••••••••"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 accent-amber"
            />
            Remember me
          </label>
          <Link to="/forgot" className="text-bit hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Sign In
        </Button>
        <p className="text-center text-xs text-muted" aria-hidden="true">
          ── or ──
        </p>
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleDemo}>
          Explore recruiter demo
        </Button>
        <p className="text-center text-xs text-muted">
          Uses sample data. No account or API keys required.
        </p>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
