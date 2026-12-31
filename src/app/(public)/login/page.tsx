"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_ACCOUNTS } from "@/constants/demoAccounts";
import { cityCoverImage } from "@/constants/city-images";
import { safeRedirectPath } from "@/lib/auth/urls";
import { authService } from "@/services/auth";
import { ApiError } from "@/lib/api/client";
import {
  MobilePhoneField,
  mobileFieldError,
} from "@/components/auth/MobilePhoneField";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { AuthCitySelect } from "@/components/auth/AuthCitySelect";
import { Mail, Lock, User, Eye, EyeOff, ArrowLeft, Smartphone } from "@/lib/icons/lucide";
import { motion, AnimatePresence } from "framer-motion";
import {
  handleClientError,
  notifySuccess,
  notifyWarning,
} from "@/lib/errors/handle-client-error";

const SHOW_DEMO_LOGIN = process.env.NODE_ENV !== "production";

const SLIDES = [
  {
    title: "Lakeside living",
    desc: "Curated waterfront homes and heritage estates across Udaipur.",
    label: "Udaipur",
  },
  {
    title: "Metro residences",
    desc: "Premium apartments and villas in Bengaluru’s growing corridors.",
    label: "Bengaluru",
  },
  {
    title: "Capital homes",
    desc: "Verified listings across Delhi NCR with trusted local dealers.",
    label: "Delhi",
  },
  {
    title: "City gateway",
    desc: "Modern homes and investment properties throughout Hyderabad.",
    label: "Hyderabad",
  },
];

const FIELD =
  "w-full bg-white/80 border border-sand/80 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold text-charcoal placeholder:text-charcoal/35 shadow-[var(--shadow-card-inset)] focus:outline-none focus:border-indigo/50 focus:bg-white focus:ring-2 focus:ring-indigo/15 transition-[border-color,box-shadow,background-color] duration-200";
const FIELD_ICON = "absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal/35 pointer-events-none";
const LABEL = "text-[11px] font-bold tracking-wide text-charcoal/55";
/** Pairs related sign-up fields once the form column is wide enough. */
const FIELD_PAIR = "grid gap-4 @min-[26rem]:grid-cols-2 @min-[26rem]:gap-3";

type LoginMethod = "email" | "mobile";
type SignupStep = "details" | "otp";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, loginWithMobile, signup, loginWithGoogle } = useAuth();

  const initialTab = searchParams.get("tab") === "signup" ? "signup" : "login";
  const [activeTab, setActiveTab] = useState<"login" | "signup">(initialTab);
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("email");
  const [signupStep, setSignupStep] = useState<SignupStep>("details");
  const [mobileLoginStep, setMobileLoginStep] = useState<"phone" | "otp">("phone");

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "signup") {
      setActiveTab("signup");
    } else {
      setActiveTab("login");
    }
  }, [searchParams]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const countryCode = "91";
  const [mobileNumber, setMobileNumber] = useState("");
  const [cityId, setCityId] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [otpChannel, setOtpChannel] = useState<string | null>(null);
  const [debugCode, setDebugCode] = useState<string | null>(null);
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (activeTab === "signup") {
      setEmail("");
      setPassword("");
      setSignupStep("details");
      setOtpCode("");
    } else {
      setMobileLoginStep("phone");
      setOtpCode("");
    }
  }, [activeTab]);

  useEffect(() => {
    const err = searchParams.get("error");
    if (!err) return;
    const messages: Record<string, string> = {
      auth_callback_failed: "Google sign-in failed. Please try again.",
      auth_callback_missing_code: "Google sign-in was cancelled or incomplete.",
      auth_not_configured: "Authentication is not configured on this server.",
    };
    handleClientError(messages[err] ?? "Sign-in failed. Please try again.", {
      tone: "danger",
    });
  }, [searchParams]);

  const redirectAfterAuth = (role: "user" | "broker" | "admin") => {
    const next = safeRedirectPath(searchParams.get("next"), "");
    // Always honor an explicit safe return path so gated flows can resume.
    if (next) {
      router.push(next);
      return;
    }
    if (role === "admin") {
      router.push("/admin");
      return;
    }
    if (role === "broker") {
      router.push("/dealer/dashboard");
      return;
    }
    router.push("/");
  };

  const startOtpCooldown = useCallback((seconds: number) => {
    setResendIn(Math.max(0, Math.floor(seconds)));
  }, []);

  const sendRegisterOtp = async () => {
    const phoneErr = mobileFieldError(countryCode, mobileNumber);
    if (phoneErr) {
      notifyWarning(phoneErr);
      return false;
    }
    const sent = await authService.sendMobileOtp({
      purpose: "register",
      countryCode,
      mobileNumber,
    });
    startOtpCooldown(sent.resendAfterSeconds);
    setOtpChannel(sent.channel);
    setDebugCode(sent.debugCode ?? null);
    setOtpCode(sent.debugCode ?? "");
    setSignupStep("otp");
    notifySuccess(
      sent.channel === "dev"
        ? "Dev mode: use the code shown below (MSG91 not configured)."
        : sent.channel === "sms"
          ? "We sent a verification code by SMS."
          : "We sent a verification code on WhatsApp.",
    );
    return true;
  };

  const sendLoginOtp = async () => {
    const phoneErr = mobileFieldError(countryCode, mobileNumber);
    if (phoneErr) {
      notifyWarning(phoneErr);
      return false;
    }
    const sent = await authService.sendMobileOtp({
      purpose: "login",
      countryCode,
      mobileNumber,
    });
    startOtpCooldown(sent.resendAfterSeconds);
    setOtpChannel(sent.channel);
    setDebugCode(sent.debugCode ?? null);
    setOtpCode(sent.debugCode ?? "");
    setMobileLoginStep("otp");
    notifySuccess(
      sent.channel === "dev"
        ? "Dev mode: use the code shown below (MSG91 not configured)."
        : sent.channel === "sms"
          ? "We sent a login code by SMS."
          : "We sent a login code on WhatsApp.",
    );
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setIsSubmitting(true);
    try {
      if (activeTab === "signup") {
        if (signupStep === "details") {
          if (email.trim().toLowerCase() === "admin@sqftgo.com") {
            notifyWarning("The admin account cannot be registered here.");
            return;
          }
          if (!name || !email || !password || !confirmPassword) return;
          if (password.length < 8) {
            notifyWarning("Password must be at least 8 characters.");
            return;
          }
          if (password !== confirmPassword) {
            notifyWarning("Passwords do not match.");
            return;
          }
          if (!cityId) {
            notifyWarning("Select your city.");
            return;
          }
          await sendRegisterOtp();
          return;
        }

        if (!/^[0-9]{6}$/.test(otpCode.trim())) {
          notifyWarning("Enter the 6-digit verification code.");
          return;
        }

        const verified = await authService.verifyMobileOtpForRegister({
          countryCode,
          mobileNumber,
          code: otpCode,
        });
        const result = await signup({
          name,
          email,
          password,
          countryCode,
          mobileNumber,
          mobileClaimToken: verified.claimToken,
          cityId,
        });
        if (result.status === "confirm_email") {
          setActiveTab("login");
          setLoginMethod("email");
          setPassword("");
          setConfirmPassword("");
          setSignupStep("details");
          notifySuccess(result.message);
          return;
        }
        redirectAfterAuth(result.session.role);
        return;
      }

      // Login
      if (loginMethod === "email") {
        if (!email || !password) return;
        const session = await login(email, password, keepLoggedIn);
        redirectAfterAuth(session.role);
        return;
      }

      if (mobileLoginStep === "phone") {
        await sendLoginOtp();
        return;
      }

      if (!/^[0-9]{6}$/.test(otpCode.trim())) {
        notifyWarning("Enter the 6-digit verification code.");
        return;
      }
      const session = await loginWithMobile({
        countryCode,
        mobileNumber,
        code: otpCode,
      });
      redirectAfterAuth(session.role);
    } catch (err) {
      if (err instanceof ApiError && err.resendAfterSeconds != null) {
        startOtpCooldown(err.resendAfterSeconds);
      }
      handleClientError(err, { fallback: "Authentication failed" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendIn > 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (activeTab === "signup") {
        await sendRegisterOtp();
      } else {
        await sendLoginOtp();
      }
    } catch (err) {
      if (err instanceof ApiError && err.resendAfterSeconds != null) {
        startOtpCooldown(err.resendAfterSeconds);
      }
      handleClientError(err, { fallback: "Couldn't resend code" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTabToggle = () => {
    const nextTab = activeTab === "login" ? "signup" : "login";
    setActiveTab(nextTab);

    const params = new URLSearchParams(window.location.search);
    if (nextTab === "signup") {
      params.set("tab", "signup");
    } else {
      params.delete("tab");
    }
    router.replace(`/login?${params.toString()}`);
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      // The checkbox only shows on email sign-in; elsewhere stay signed in.
      const choiceShown = activeTab === "login" && loginMethod === "email";
      await loginWithGoogle(searchParams.get("next"), choiceShown ? keepLoggedIn : true);
    } catch (err) {
      handleClientError(err, { fallback: "Google sign-in failed" });
      setIsSubmitting(false);
    }
  };

  const showOtpPanel =
    (activeTab === "signup" && signupStep === "otp") ||
    (activeTab === "login" && loginMethod === "mobile" && mobileLoginStep === "otp");

  const submitLabel = (() => {
    if (isSubmitting) return "Authenticating...";
    if (activeTab === "signup") {
      return signupStep === "details" ? "Continue" : "Verify & create account";
    }
    if (loginMethod === "mobile") {
      return mobileLoginStep === "phone" ? "Send OTP" : "Verify & sign in";
    }
    return "Sign In";
  })();

  return (
    <div className="fixed inset-0 z-50 flex bg-cream text-charcoal">
      {/* Form panel: scrolls on its own so long forms are never clipped */}
      <div
        className="flex h-full w-full flex-col overflow-y-auto px-6 sm:px-10 lg:w-[46%] xl:px-14"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 0% 0%, color-mix(in srgb, var(--brand-sand) 70%, transparent), transparent 55%), radial-gradient(ellipse 60% 40% at 100% 100%, color-mix(in srgb, var(--brand-gold) 12%, transparent), transparent 50%)",
        }}
      >
        <header className="flex shrink-0 items-center justify-between py-5">
          <Link href="/" aria-label="SqftGo home">
            <span className="font-logo text-[1.75rem] leading-none text-indigo transition-colors hover:text-indigo-hover">
              SqftGo
            </span>
          </Link>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            className="group -mr-2 flex min-h-10 cursor-pointer items-center gap-2 px-2 text-xs font-bold text-charcoal/65 transition-colors hover:text-indigo"
          >
            <ArrowLeft className="h-4 w-4 stroke-[2.5] transition-transform group-hover:-translate-x-0.5" />
            <span>Back</span>
          </button>
        </header>

        <div
          className={`@container mx-auto my-auto w-full shrink-0 pt-4 pb-10 ${
            activeTab === "signup" && !showOtpPanel ? "max-w-[30rem]" : "max-w-[25rem]"
          }`}
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
            className="mb-7"
          >
            <h1 className="font-serif text-[1.85rem] font-black leading-tight tracking-tight text-charcoal text-balance">
              {showOtpPanel
                ? "Verify your number"
                : activeTab === "login"
                  ? "Welcome back"
                  : "Create your account"}
            </h1>
            {!showOtpPanel ? (
              <p className="mt-2 text-sm font-medium leading-relaxed text-charcoal/65">
                {activeTab === "login"
                  ? "Sign in with email or mobile OTP."
                  : "Verified mobile signup for buyers and dealers."}
              </p>
            ) : null}
          </motion.div>

          <div className="flex flex-col gap-4">
            {activeTab === "login" && !showOtpPanel ? (
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-sand/40 p-1 shadow-[var(--shadow-card-inset)]">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("email");
                    setMobileLoginStep("phone");
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[0.85rem] py-2.5 text-[11px] font-extrabold transition-all duration-200 ${
                    loginMethod === "email"
                      ? "bg-white text-indigo shadow-[var(--shadow-card)]"
                      : "text-charcoal/45 hover:text-charcoal"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("mobile");
                    setMobileLoginStep("phone");
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[0.85rem] py-2.5 text-[11px] font-extrabold transition-all duration-200 ${
                    loginMethod === "mobile"
                      ? "bg-white text-indigo shadow-[var(--shadow-card)]"
                      : "text-charcoal/45 hover:text-charcoal"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Mobile OTP
                </button>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <AnimatePresence mode="wait" initial={false}>
                {showOtpPanel ? (
                  <motion.div
                    key="otp-panel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    className="flex flex-col gap-4"
                  >
                    <p className="text-sm font-medium leading-relaxed text-charcoal/55">
                      Enter the 6-digit code sent to{" "}
                      <span className="font-bold text-charcoal">
                        +{countryCode} {mobileNumber}
                      </span>
                      {otpChannel && otpChannel !== "dev" ? (
                        <span> via {otpChannel === "sms" ? "SMS" : "WhatsApp"}</span>
                      ) : null}
                      .
                    </p>
                    <OtpCodeInput value={otpCode} onChange={setOtpCode} disabled={isSubmitting} />
                    {debugCode ? (
                      <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                        Dev OTP: {debugCode}
                      </p>
                    ) : null}
                    <div className="flex items-center justify-between text-[12px]">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setOtpCode("");
                          setDebugCode(null);
                          if (activeTab === "signup") {
                            setSignupStep("details");
                          } else {
                            setMobileLoginStep("phone");
                          }
                        }}
                        className="cursor-pointer border-none bg-transparent font-bold text-charcoal/50 transition-colors hover:text-indigo"
                      >
                        Change number
                      </button>
                      <button
                        type="button"
                        disabled={resendIn > 0 || isSubmitting}
                        onClick={() => void handleResendOtp()}
                        className="cursor-pointer border-none bg-transparent font-extrabold text-indigo transition-opacity hover:opacity-80 disabled:opacity-40"
                      >
                        {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="main-fields"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    className="flex flex-col gap-4"
                  >
                    {activeTab === "signup" ? (
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="auth-name" className={LABEL}>Full name</label>
                        <div className="relative">
                          <input
                            id="auth-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your full name"
                            autoComplete="name"
                            className={FIELD}
                          />
                          <User className={FIELD_ICON} />
                        </div>
                      </div>
                    ) : null}

                    {activeTab === "login" && loginMethod === "mobile" ? (
                      <MobilePhoneField
                        mobileNumber={mobileNumber}
                        onMobileChange={setMobileNumber}
                        disabled={isSubmitting}
                      />
                    ) : null}

                    {(activeTab === "signup" || loginMethod === "email") && (
                      <>
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="auth-email" className={LABEL}>Email</label>
                          <div className="relative">
                            <input
                              id="auth-email"
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              autoComplete="email"
                              className={FIELD}
                            />
                            <Mail className={FIELD_ICON} />
                          </div>
                        </div>

                        <div className={activeTab === "signup" ? FIELD_PAIR : undefined}>
                          <div className="flex flex-col gap-1.5">
                            <label htmlFor="auth-password" className={LABEL}>Password</label>
                            <div className="relative">
                              <input
                                id="auth-password"
                                type={showPassword ? "text" : "password"}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={
                                  activeTab === "signup" ? "8+ characters" : "Your password"
                                }
                                autoComplete={
                                  activeTab === "signup" ? "new-password" : "current-password"
                                }
                                className={`${FIELD} pr-11`}
                              />
                              <Lock className={FIELD_ICON} />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-charcoal/35 transition-colors hover:text-indigo"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {activeTab === "signup" ? (
                            <div className="flex flex-col gap-1.5">
                              <label htmlFor="auth-confirm-password" className={LABEL}>Confirm password</label>
                              <div className="relative">
                                <input
                                  id="auth-confirm-password"
                                  type="password"
                                  required
                                  value={confirmPassword}
                                  onChange={(e) => setConfirmPassword(e.target.value)}
                                  placeholder="Repeat password"
                                  autoComplete="new-password"
                                  className={FIELD}
                                />
                                <Lock className={FIELD_ICON} />
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </>
                    )}

                    {activeTab === "signup" ? (
                      <div className={FIELD_PAIR}>
                        <MobilePhoneField
                          mobileNumber={mobileNumber}
                          onMobileChange={setMobileNumber}
                          disabled={isSubmitting}
                          label="WhatsApp / Mobile"
                        />

                        <AuthCitySelect
                          cityId={cityId}
                          required
                          onChange={(id) => setCityId(id)}
                          disabled={isSubmitting}
                        />
                      </div>
                    ) : null}

                    {activeTab === "login" && loginMethod === "email" ? (
                      <div className="mt-0.5 flex items-center justify-between text-[12px] font-bold text-charcoal/55">
                        <label className="group -my-1.5 flex cursor-pointer items-center gap-2.5 py-1.5 text-charcoal/65 transition-colors select-none hover:text-charcoal">
                          <span className="relative flex h-[1.125rem] w-[1.125rem] shrink-0">
                            <input
                              type="checkbox"
                              checked={keepLoggedIn}
                              onChange={(e) => setKeepLoggedIn(e.target.checked)}
                              className="peer h-full w-full cursor-pointer appearance-none rounded-md border-[1.5px] border-charcoal/45 bg-white transition-[background-color,border-color] duration-150 group-hover:border-indigo checked:border-indigo checked:bg-indigo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo forced-colors:appearance-auto"
                            />
                            <svg
                              viewBox="0 0 16 16"
                              fill="none"
                              aria-hidden
                              className="pointer-events-none absolute inset-0 h-full w-full scale-75 text-white opacity-0 transition-[opacity,scale] duration-150 peer-checked:scale-100 peer-checked:opacity-100 motion-reduce:transition-none forced-colors:hidden"
                            >
                              <path
                                d="M4.25 8.25 7 11l4.75-5.5"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </span>
                          <span>Keep me signed in</span>
                        </label>
                        <Link
                          href="/forgot-password"
                          className="text-indigo transition-opacity hover:opacity-80"
                        >
                          Forgot password?
                        </Link>
                      </div>
                    ) : null}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-indigo py-3.5 text-sm font-extrabold text-white shadow-[0_10px_28px_-8px_color-mix(in_srgb,var(--brand-indigo)_45%,transparent)] transition-all duration-200 hover:bg-indigo-hover hover:-translate-y-px active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <svg className="h-5 w-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Signing in…</span>
                  </>
                ) : (
                  <span>{submitLabel}</span>
                )}
              </button>
            </form>

            {!showOtpPanel ? (
              <>
                <div className="relative my-1 flex w-full items-center gap-3">
                  <div className="h-px flex-1 bg-sand/80" />
                  <span className="shrink-0 text-[10px] font-bold tracking-[0.16em] text-charcoal/35 uppercase">
                    or
                  </span>
                  <div className="h-px flex-1 bg-sand/80" />
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleGoogleSignIn()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-sand/90 bg-white/90 px-4 py-3.5 text-sm font-bold text-charcoal shadow-[var(--shadow-card-inset)] transition-all duration-200 hover:border-indigo/25 hover:bg-white active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden>
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span>{isSubmitting ? "Redirecting…" : "Continue with Google"}</span>
                </button>
              </>
            ) : null}
          </div>

          <p className="mt-6 text-center text-sm font-semibold text-charcoal/65">
            {activeTab === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={handleTabToggle}
                  className="ml-0.5 cursor-pointer border-none bg-transparent font-extrabold text-indigo outline-none transition-opacity hover:opacity-80"
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={handleTabToggle}
                  className="ml-0.5 cursor-pointer border-none bg-transparent font-extrabold text-indigo outline-none transition-opacity hover:opacity-80"
                >
                  Sign in
                </button>
              </>
            )}
          </p>

          {SHOW_DEMO_LOGIN && activeTab === "login" && loginMethod === "email" && (
            <div className="mt-6 flex flex-col gap-2 rounded-2xl bg-sand/35 px-3.5 py-3 text-[11px] font-semibold text-charcoal/60">
              <span className="text-[10px] font-extrabold tracking-[0.14em] text-indigo uppercase">
                Demo accounts
              </span>
              <p className="text-[10px] font-medium leading-snug text-charcoal/45">
                Fills email only — use seed passwords from{" "}
                <code className="rounded bg-white/70 px-1 py-0.5 text-[9px] font-mono">
                  .env.example
                </code>
                .
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => {
                      setEmail(account.email);
                      setPassword("");
                    }}
                    className="cursor-pointer whitespace-nowrap rounded-xl bg-white/90 px-2 py-2 text-center text-[11px] font-bold text-charcoal/75 shadow-[var(--shadow-card-inset)] transition-colors hover:bg-white hover:text-indigo"
                  >
                    {account.role === "broker" ? "Dealer" : "Client"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Visual panel */}
      <div className="relative hidden h-full flex-1 overflow-hidden bg-charcoal lg:block">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={SLIDES[activeSlide].label}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <img
              src={cityCoverImage(SLIDES[activeSlide].label)}
              alt=""
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/60 via-40% to-charcoal/5 to-75%" />
          </motion.div>
        </AnimatePresence>

        <div className="pointer-events-none absolute right-12 bottom-28 left-12 z-10 flex max-w-xl flex-col gap-3 text-left">
          <p className="text-[11px] font-extrabold tracking-[0.2em] text-gold uppercase">
            {SLIDES[activeSlide].label}
          </p>
          <h2 className="font-serif text-4xl font-black leading-[1.05] tracking-tight text-white text-balance xl:text-5xl">
            {SLIDES[activeSlide].title}
          </h2>
          <p className="max-w-md text-sm font-medium leading-relaxed text-white/85 text-pretty">
            {SLIDES[activeSlide].desc}
          </p>
        </div>

        <div className="absolute right-12 bottom-8 left-12 z-20 flex gap-4">
          {SLIDES.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <button
                key={slide.label}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className="group flex flex-1 cursor-pointer flex-col gap-1.5 border-none bg-transparent p-0 text-left"
              >
                <div className="relative h-0.5 overflow-hidden rounded-full bg-white/20 transition-colors group-hover:bg-white/35">
                  {isActive ? (
                    <motion.div
                      key={`progress-${activeSlide}`}
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 5, ease: "linear" }}
                      className="absolute inset-y-0 left-0 bg-gold"
                    />
                  ) : null}
                  {!isActive && idx < activeSlide ? (
                    <div className="absolute inset-0 bg-white/70" />
                  ) : null}
                </div>
                <span
                  className={`text-[10px] font-bold tracking-[0.12em] uppercase transition-colors ${
                    isActive ? "text-gold" : "text-white/70 group-hover:text-white"
                  }`}
                >
                  {slide.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cream">
          <span className="font-logo text-2xl text-indigo">SqftGo</span>
        </div>
      }
    >
      <AuthForm />
    </Suspense>
  );
}
