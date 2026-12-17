import React, { useState, useEffect } from "react";
import usePageTitle from "../utils/usePageTitle";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import AuthShell from "../components/AuthShell";
import { BitMessage, Button, Input } from "../components/ui";

const ResetPasswordPage = () => {
  usePageTitle("Reset password");
  const { userId, token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isValidToken, setIsValidToken] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const response = await axios.get(
          `/auth/password/reset/${userId}/${token}`
        );
        if (response.data.message === "Token verified") {
          setIsValidToken(true);
        }
      } catch (error) {
        setMessage(error.response?.data?.message || "Invalid or expired token");
      }
    };

    verifyToken();
  }, [userId, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setMessage("Passwords don't match");
      return;
    }

    setIsLoading(true);
    try {
      await axios.post("/auth/password/update", { userId, token, password });
      setMessage("Password updated successfully! Redirecting to login...");
      setTimeout(() => navigate("/"), 2000);
    } catch (error) {
      setMessage(error.response?.data?.message || "Error updating password");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isValidToken && message) {
    return (
      <AuthShell title="Error" heading="Link expired">
        <BitMessage
          mood="error"
          title="Error"
          action={<Button onClick={() => navigate("/forgot")}>Request a new link</Button>}
        >
          {message}
        </BitMessage>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" heading="New password">
      {message && (
        <p
          role="status"
          className={`mb-4 text-sm ${message.includes("Error") || message.includes("match") ? "text-down" : "text-up"}`}
        >
          {message}
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          type="password"
          id="password"
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Input
          type="password"
          id="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <Button type="submit" size="lg" className="w-full" disabled={isLoading || !isValidToken}>
          {isLoading ? "Updating..." : "Update password"}
        </Button>
      </form>
    </AuthShell>
  );
};

export default ResetPasswordPage;
