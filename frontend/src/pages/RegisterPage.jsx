import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../services/userAPI";
import { Button, Input } from "../components/ui/index";
import AuthShell from "../components/AuthShell";

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Register - CryptoChat";
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await registerUser(formData);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      console.error("Registration error:", err);
    } finally {
      setLoading(false);
    }
  };




  return (
    <AuthShell
      title="New account"
      heading="Join CryptoChat"
      subheading="Set up a terminal of your own."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/" className="font-bold text-amber hover:underline">
            Sign in
          </Link>
        </>
      }
    >
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p role="alert" className="border border-down px-3 py-2 text-sm text-down">
          <span aria-hidden="true">[x_x] </span>
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          type="text"
          name="firstName"
          label="First name"
          placeholder="Satoshi"
          value={formData.firstName}
          onChange={handleChange}
          required
        />

        <Input
          type="text"
          name="lastName"
          label="Last name"
          placeholder="Nakamoto"
          value={formData.lastName}
          onChange={handleChange}
          required
        />
      </div>

      <Input
        type="email"
        name="email"
        label="Email address"
        placeholder="you@example.com"
        value={formData.email}
        onChange={handleChange}
        required
      />

      <Input
        type="password"
        name="password"
        label="Password"
        placeholder="at least 8 characters"
        value={formData.password}
        onChange={handleChange}
        required
      />

      <Button
        type="submit"
        size="lg"
        loading={loading}
        className="w-full"
      >
        Create account
      </Button>
    </form>
    </AuthShell>
  );
};

export default RegisterPage;
