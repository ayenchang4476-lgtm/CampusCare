"use client";

import React, { useState } from "react";
import { AuthBranding } from "./AuthBranding";
import { AlertCircleIcon, CheckCircleIcon } from "./AuthIcons";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import {
  AuthFeedback,
  AuthMode,
  LoginCredentials,
  RegisterPayload,
} from "./types";

interface AuthFormProps {
  initialMode?: AuthMode;
  /**
   * Optional async handlers for future Supabase integration:
   * - onLoginSubmit: call supabase.auth.signInWithPassword(...)
   * - onRegisterSubmit: call supabase.auth.signUp(...)
   */
  onLoginSubmit?: (credentials: LoginCredentials) => Promise<void>;
  onRegisterSubmit?: (payload: RegisterPayload) => Promise<void>;
}

export function AuthForm({
  initialMode = "login",
  onLoginSubmit,
  onRegisterSubmit,
}: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);

  const handleModeChange = (nextMode: AuthMode) => {
    if (isSubmitting || nextMode === mode) return;
    setMode(nextMode);
    setFeedback(null);
  };

  const handleLogin = async (credentials: LoginCredentials) => {
    setIsSubmitting(true);
    setFeedback(null);

    try {
      if (onLoginSubmit) {
        await onLoginSubmit(credentials);
      } else {
        // Frontend-only preview delay; replace with Supabase signInWithPassword later.
        await new Promise((resolve) => setTimeout(resolve, 900));
      }

      setFeedback({
        type: "success",
        title: "Sign-in validated",
        message: `Ready to authenticate ${credentials.email} once Supabase is connected.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        title: "Unable to sign in",
        message:
          error instanceof Error
            ? error.message
            : "Please verify your credentials and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (payload: RegisterPayload) => {
    setIsSubmitting(true);
    setFeedback(null);

    try {
      if (onRegisterSubmit) {
        await onRegisterSubmit(payload);
      } else {
        // Frontend-only preview delay; replace with Supabase signUp later.
        await new Promise((resolve) => setTimeout(resolve, 950));
      }

      setFeedback({
        type: "success",
        title: "Account details ready",
        message: `Registration for ${payload.fullName} (${payload.studentId}) passed validation. Connect Supabase to persist accounts.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        title: "Unable to create account",
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please review your details.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="cc-auth-page">
      <main className="cc-auth-main">
        <div className="cc-auth-container">
          <AuthBranding />

          <section className="cc-auth-card" aria-label="Authentication">
            <div className="cc-card-accent" aria-hidden="true" />

            <div className="cc-card-body">
              <div
                className="cc-segmented-toggle"
                role="tablist"
                aria-label="Switch between Login and Register"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "login"}
                  className={`cc-segment-btn ${
                    mode === "login" ? "cc-segment-btn--active" : ""
                  }`}
                  onClick={() => handleModeChange("login")}
                  disabled={isSubmitting}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "register"}
                  className={`cc-segment-btn ${
                    mode === "register" ? "cc-segment-btn--active" : ""
                  }`}
                  onClick={() => handleModeChange("register")}
                  disabled={isSubmitting}
                >
                  Register
                </button>
              </div>

              {feedback && (
                <div
                  className={`cc-feedback-banner cc-feedback-banner--${feedback.type}`}
                  role={feedback.type === "error" ? "alert" : "status"}
                >
                  <span className="cc-feedback-icon" aria-hidden="true">
                    {feedback.type === "success" ? (
                      <CheckCircleIcon />
                    ) : (
                      <AlertCircleIcon />
                    )}
                  </span>
                  <div className="cc-feedback-content">
                    <strong className="cc-feedback-title">
                      {feedback.title}
                    </strong>
                    <p className="cc-feedback-message">{feedback.message}</p>
                  </div>
                </div>
              )}

              <div className="cc-form-stage" key={mode}>
                {mode === "login" ? (
                  <LoginForm
                    isSubmitting={isSubmitting}
                    onSubmit={handleLogin}
                    onSwitchToRegister={() => handleModeChange("register")}
                    onInfoFeedback={setFeedback}
                  />
                ) : (
                  <RegisterForm
                    isSubmitting={isSubmitting}
                    onSubmit={handleRegister}
                    onSwitchToLogin={() => handleModeChange("login")}
                  />
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
