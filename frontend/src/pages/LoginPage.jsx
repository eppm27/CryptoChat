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

  const demoPoints = [
    ["Ask Bit,", "an AI assistant, about any coin or your portfolio."],
    ["See a sample wallet", "with what each coin cost and what it's worth now."],
    ["Look up a coin", "for its price chart, a plain summary and the news."],
  ];

  if (DEMO_ONLY) {
    return (
      <AuthShell
        title="Demo"
        heading="Crypto, in plain words"
        subheading="CryptoChat is an AI research assistant for crypto. Try it with a sample account."
      >
        <ul className="space-y-3">
          {demoPoints.map(([lead, rest]) => (
            <li key={lead} className="flex gap-3">
              <span className="text-amber" aria-hidden="true">›</span>
              <span>
                <span className="text-cream">{lead}</span>{" "}
                <span className="text-muted">{rest}</span>
              </span>
            </li>
          ))}
        </ul>
        <Button type="button" size="xl" className="mt-8 w-full" onClick={handleDemo}>
          Enter the demo
        </Button>
        <p className="mt-4 text-sm text-muted">
          No account needed. Prices, news and answers are samples, so nothing here is real
          money. The full app uses live data:{" "}
          <a
            href="https://github.com/eppm27/CryptoChat"
            className="text-cream underline decoration-neutral-300 underline-offset-4 hover:text-amber"
          >
            code on GitHub
          </a>
          .
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Login"
      heading="Welcome back"
      subheading="Sign in, or look around with the sample account."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-cream underline decoration-neutral-300 underline-offset-4 hover:text-amber">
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
          <Link to="/forgot" className="text-muted underline decoration-neutral-300 underline-offset-4 hover:text-cream">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Sign In
        </Button>
        <p className="text-center text-sm text-muted" aria-hidden="true">
          or
        </p>
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleDemo}>
          Try the demo account
        </Button>
        <p className="text-center text-sm text-muted">
          Sample data. No sign-up needed.
        </p>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
