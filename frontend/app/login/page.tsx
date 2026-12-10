"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import {
  Eye, EyeOff, Mail, LockKeyhole, UserRound,
  ArrowRight, Orbit, Atom, Microscope,
  BookOpen, Network, Sparkles
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { continueAsGuest } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("");

    const cleanEmail = email.trim();
    const formData = new FormData(e.currentTarget);
    const password = String(formData.get("password") || "");

    if (!cleanEmail) {
      setNotice("Please enter your email address.");
      return;
    }

    if (!password) {
      setNotice("Please enter your password.");
      return;
    }

    setIsLoading(true);

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

      if (!credential.user.emailVerified) {
        await signOut(auth);
        setNotice(
          "Please verify your email before signing in. Check your inbox for the verification message."
        );
        return;
      }

      router.push("/");
    } catch (error: unknown) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : "";

      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        setNotice("Incorrect email or password. Please try again.");
      } else if (code === "auth/invalid-email") {
        setNotice("Please enter a valid email address.");
      } else if (code === "auth/too-many-requests") {
        setNotice("Too many attempts. Please wait and try again later.");
      } else if (code === "auth/network-request-failed") {
        setNotice("Network error. Check your internet connection and try again.");
      } else if (code === "auth/user-disabled") {
        setNotice("This account has been disabled. Please contact support.");
      } else {
        console.error("Login error:", error);
        setNotice("We couldn't sign you in. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("");
    const data = new FormData(e.currentTarget);
    const fullName = String(data.get("fullName") || "").trim();
    const signupEmail = String(data.get("signupEmail") || "").trim();
    const password = String(data.get("signupPassword") || "");
    const confirmPassword = String(data.get("confirmPassword") || "");

    if (!fullName) return setNotice("Please enter your full name.");
    if (password.length < 8) return setNotice("Password must contain at least 8 characters.");
    if (password !== confirmPassword) return setNotice("Passwords do not match.");

    setIsLoading(true);
    try {
      const credential = await createUserWithEmailAndPassword(auth, signupEmail, password);
      await updateProfile(credential.user, { displayName: fullName });
      await sendEmailVerification(credential.user);
      await signOut(auth);
      setEmail(signupEmail);
      setMode("login");
      setNotice("Account created. Please verify your email using the link we sent, then sign in.");
    } catch (error: unknown) {
      const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
      if (code === "auth/email-already-in-use") setNotice("This email is already registered. Please sign in.");
      else if (code === "auth/invalid-email") setNotice("Please enter a valid email address.");
      else if (code === "auth/weak-password") setNotice("Please choose a stronger password.");
      else setNotice("We couldn't create your account. Please try again.");
    } finally { setIsLoading(false); }
  }

  function handleGuest() {
    continueAsGuest();
    router.push("/");
  }

  async function handleGoogleSignIn() {
    setNotice("");
    setIsGoogleLoading(true);

    try {
      await signInWithPopup(auth, googleProvider);
      router.push("/");
    } catch (error: unknown) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : "";

      if (code === "auth/popup-closed-by-user") {
        setNotice("Google sign-in was cancelled.");
      } else if (code === "auth/popup-blocked") {
        setNotice("Your browser blocked the Google sign-in popup. Allow popups and try again.");
      } else if (code === "auth/unauthorized-domain") {
        setNotice("This domain is not authorized in Firebase Authentication settings.");
      } else if (code === "auth/account-exists-with-different-credential") {
        setNotice("An account already exists with this email using another sign-in method. Sign in with that method first.");
      } else {
        console.error("Google sign-in error:", error);
        setNotice("Google sign-in failed. Please try again.");
      }
    } finally {
      setIsGoogleLoading(false);
    }
  }

  async function handleForgotPassword() {
    setNotice("");
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setNotice("Enter your email address first, then select Forgot password.");
      return;
    }

    setIsResetting(true);

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setNotice("Password reset email sent. Check your inbox and follow the instructions.");
    } catch (error: unknown) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : "";

      if (code === "auth/invalid-email") {
        setNotice("Please enter a valid email address.");
      } else if (code === "auth/user-not-found") {
        setNotice("No account was found with this email address.");
      } else if (code === "auth/too-many-requests") {
        setNotice("Too many requests. Please wait before trying again.");
      } else {
        console.error("Password reset error:", error);
        setNotice("We couldn't send the password reset email. Please try again.");
      }
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <main className="rp-split">
      <style>{`
        .rp-split {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 55% 45%;
          font-family: Arial, Helvetica, sans-serif;
          background: #ffffff;
        }

        .rp-split * { box-sizing: border-box; }

        /* LEFT PANEL */

        .rp-left {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 48px 7%;
          color: white;
          background: #111827;
        }

        .rp-left-glow {
          position: absolute;
          inset: -30%;
          z-index: -2;
          background:
            radial-gradient(circle at 25% 25%, #f9731635, transparent 32%),
            radial-gradient(circle at 80% 75%, #2563eb30, transparent 35%);
          filter: blur(35px);
          animation: rpGlow 12s ease-in-out infinite alternate;
        }

        .rp-brand {
          display: flex;
          align-items: center;
          gap: 13px;
          position: relative;
          z-index: 2;
        }

        .rp-brand-icon {
          width: 45px;
          height: 45px;
          display: grid;
          place-items: center;
          color: white;
          background: #f97316;
          border-radius: 13px;
        }

        .rp-brand-name {
  font-size: 45px;
  font-weight: 800;
  letter-spacing: -1px;
  color: #ffffff;
}

        .rp-visual {
          position: absolute;
          width: min(85%, 660px);
          aspect-ratio: 1;
          left: 50%;
          top: 48%;
          transform: translate(-50%, -50%);
          z-index: -1;
          pointer-events: none;
        }

        .rp-ring {
          position: absolute;
          left: 50%;
          top: 50%;
          border: 1px solid #ffffff25;
          border-radius: 50%;
        }

        .rp-ring.r1 {
          width: 40%;
          height: 40%;
          border-color: #f9731670;
          animation: rpRotate 25s linear infinite;
        }

        .rp-ring.r2 {
          width: 65%;
          height: 39%;
          border-color: #93c5fd55;
          transform: translate(-50%, -50%) rotate(-35deg);
          animation: rpReverse 35s linear infinite;
        }

        .rp-ring.r3 {
          width: 88%;
          height: 57%;
          border-color: #ffffff25;
          transform: translate(-50%, -50%) rotate(45deg);
          animation: rpRotate 45s linear infinite;
        }

        .rp-ring.r4 {
          width: 95%;
          height: 70%;
          border-color: #f9731625;
          transform: translate(-50%, -50%) rotate(70deg);
          animation: rpReverse 55s linear infinite;
        }

        .rp-core {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 90px;
          height: 90px;
          display: grid;
          place-items: center;
          color: #fdba74;
          border: 1px solid #f9731680;
          border-radius: 50%;
          background: #f9731618;
          box-shadow: 0 0 65px #f9731640;
        }

        .rp-particle {
          position: absolute;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #fb923c;
          box-shadow: 0 0 18px #f97316;
          animation: rpFloat 8s ease-in-out infinite;
        }

        .rp-p1 { left: 22%; top: 32%; }
        .rp-p2 {
          right: 23%; top: 30%;
          background: #93c5fd;
          box-shadow: 0 0 18px #3b82f6;
          animation-delay: 2s;
        }
        .rp-p3 { left: 31%; bottom: 25%; animation-delay: 3s; }
        .rp-p4 {
          right: 27%; bottom: 30%;
          background: #93c5fd;
          box-shadow: 0 0 18px #3b82f6;
          animation-delay: 1s;
        }

        .rp-left-content {
          position: relative;
          z-index: 2;
          max-width: 520px;
          margin-top: auto;
          margin-bottom: auto;
          padding: 75px 0;
        }

        .rp-label {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: #fdba74;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .rp-left-content h1 {
          margin: 24px 0 18px;
          font-size: clamp(38px, 4.4vw, 62px);
          line-height: 1.12;
          letter-spacing: -2.5px;
          color: #ffffff;
          font-weight: 800;
        }

        .rp-left-content h1 span {
          color: #fb923c;
        }

        .rp-left-content p {
          max-width: 430px;
          color: #d1d5db;
          font-size: 16px;
          line-height: 1.85;
        }

        .rp-features {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 32px;
        }

        .rp-feature {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 11px 13px;
          border: 1px solid #ffffff25;
          border-radius: 9px;
          background: #ffffff0d;
          color: #f8fafc;
          font-size: 12px;
          font-weight: 600;
        }

        .rp-feature svg { color: #fb923c; }

        .rp-left-footer {
          position: relative;
          z-index: 2;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: #cbd5e1;
          font-size: 10px;
          letter-spacing: 1.3px;
        }

        /* RIGHT PANEL */

        .rp-right {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 55px clamp(25px, 6vw, 85px);
          background: #ffffff;
        }

        .rp-form-container {
          width: 100%;
          max-width: 430px;
          animation: rpEnter .7s ease both;
        }

        .rp-mobile-brand { display: none; }

        .rp-welcome {
          margin-bottom: 34px;
        }

        .rp-welcome h2 {
          margin: 0 0 12px;
          color: #111827;
          font-size: clamp(32px, 3.2vw, 43px);
          font-weight: 800;
          letter-spacing: -1.7px;
        }

        .rp-welcome p {
          margin: 0;
          color: #475569;
          font-size: 15px;
          line-height: 1.8;
        }

        .rp-google {
          width: 100%;
          height: 54px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          background: #ffffff;
          color: #1e293b;
          font-size: 14px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          cursor: pointer;
          transition: .2s;
        }

        .rp-google:hover {
          background: #f8fafc;
          border-color: #94a3b8;
        }

        .rp-google-icon {
          color: #4285f4;
          font-size: 21px;
          font-weight: 800;
        }

        .rp-divider {
          display: flex;
          align-items: center;
          gap: 14px;
          margin: 29px 0;
          color: #64748b;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.1px;
        }

        .rp-divider span {
          flex: 1;
          height: 1px;
          background: #e2e8f0;
        }

        .rp-form {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .rp-form label {
          color: #1e293b;
          font-size: 13px;
          font-weight: 750;
          margin-top: 6px;
        }

        .rp-input {
          height: 54px;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 0 15px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          color: #64748b;
          transition: .2s;
        }

        .rp-input:focus-within {
          border-color: #f97316;
          box-shadow: 0 0 0 3px #f9731618;
        }

        .rp-input input {
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: #111827;
          font-size: 14px;
        }

        .rp-input input::placeholder {
          color: #94a3b8;
        }

        .rp-password-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 8px;
        }

        .rp-password-heading a,
        .rp-password-heading button {
          color: #c2410c;
          font-size: 12px;
          font-weight: 750;
          text-decoration: none;
        }

        .rp-password-heading button {
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
        }

        .rp-password-heading a:hover,
        .rp-password-heading button:hover,
        .rp-signup a:hover {
          text-decoration: underline;
        }

        .rp-google:disabled,
        .rp-submit:disabled {
          opacity: .65;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .rp-eye {
          border: none;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          display: grid;
          place-items: center;
        }

        .rp-submit {
          height: 55px;
          width: 100%;
          margin-top: 17px;
          border: none;
          border-radius: 10px;
          background: #f97316;
          color: #ffffff;
          font-size: 15px;
          font-weight: 800;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          transition: .2s;
        }

        .rp-submit:hover {
          background: #ea580c;
          transform: translateY(-2px);
          box-shadow: 0 9px 22px #f9731635;
        }

        .rp-notice {
          padding: 12px;
          margin: 8px 0 0;
          border-radius: 8px;
          background: #fff7ed;
          color: #9a3412;
          font-size: 12px;
          line-height: 1.6;
        }

        .rp-signup {
          margin: 27px 0;
          text-align: center;
          color: #475569;
          font-size: 13px;
        }

        .rp-signup a {
          color: #c2410c;
          font-weight: 800;
          text-decoration: none;
        }

        .rp-security {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding-top: 22px;
          border-top: 1px solid #e2e8f0;
          color: #64748b;
          font-size: 11px;
        }

        .rp-security svg { color: #16a34a; }


        .rp-mode-switch { display:grid; grid-template-columns:1fr 1fr; gap:6px; padding:5px; margin:0 0 22px; background:#f1f5f9; border-radius:11px; }
        .rp-mode-switch button { border:0; border-radius:8px; padding:11px 8px; background:transparent; color:#475569; font-weight:750; cursor:pointer; }
        .rp-mode-switch button[aria-pressed="true"] { background:#fff; color:#c2410c; box-shadow:0 1px 5px #0f172a18; }
        .rp-guest { width:100%; min-height:46px; margin-top:14px; padding:12px 16px; display:flex; align-items:center; justify-content:center; gap:7px; border:1px solid #fed7aa; border-radius:10px; background:#fff7ed; color:#c2410c; font-weight:750; line-height:1.2; cursor:pointer; }
        .rp-guest:hover { background:#ffedd5; }

        @keyframes rpRotate {
          from { transform: translate(-50%, -50%) rotate(0); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }

        @keyframes rpReverse {
          from { transform: translate(-50%, -50%) rotate(0); }
          to { transform: translate(-50%, -50%) rotate(-360deg); }
        }

        @keyframes rpFloat {
          50% { transform: translate(18px, -20px); }
        }

        @keyframes rpGlow {
          to { transform: translate(2%, 2%) scale(1.1); }
        }

        @keyframes rpEnter {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media(max-width: 850px) {
          .rp-split { grid-template-columns: 48% 52%; }
          .rp-left { padding: 35px 7%; }
          .rp-left-content h1 { font-size: 39px; }
          .rp-right { padding: 35px 28px; }
          .rp-features { gap: 8px; }
        }

        @media(max-width: 650px) {
          .rp-split { grid-template-columns: 1fr; }

          .rp-left {
            min-height: 260px;
            padding: 25px 25px;
          }

          .rp-brand-name { font-size: 18px; }

          .rp-left-content {
            padding: 40px 0 15px;
          }

          .rp-left-content h1 {
            font-size: 35px;
            margin: 15px 0 10px;
          }

          .rp-left-content p {
            font-size: 13px;
          }

          .rp-features { display: none; }

          .rp-left-footer { display: none; }

          .rp-visual { width: 110%; opacity: .7; }

          .rp-right {
            min-height: auto;
            padding: 45px 25px 55px;
          }

          .rp-welcome h2 { font-size: 32px; }
        }

        @media(prefers-reduced-motion: reduce) {
          .rp-split * { animation: none !important; }
        }
      `}</style>

      {/* LEFT ANIMATED PANEL */}

      <section className="rp-left">
        <div className="rp-left-glow" />

        <div className="rp-brand">
          <div className="rp-brand-icon"><Orbit size={25} /></div>
          <span className="rp-brand-name">Research Pilot</span>
        </div>

        <div className="rp-visual" aria-hidden="true">
          <div className="rp-ring r1" />
          <div className="rp-ring r2" />
          <div className="rp-ring r3" />
          <div className="rp-ring r4" />
          <div className="rp-core"><Atom size={43} /></div>
          <span className="rp-particle rp-p1" />
          <span className="rp-particle rp-p2" />
          <span className="rp-particle rp-p3" />
          <span className="rp-particle rp-p4" />
        </div>

        <div className="rp-left-content">
          <span className="rp-label">
            <Sparkles size={15} /> YOUR RESEARCH WORKSPACE
          </span>

          <h1>
            Explore Beyond
            <br />
            the <span>Literature.</span>
          </h1>

          <p>
            Discover academic knowledge, connect research
            ideas and turn complex literature into meaningful
            insights. Your entire research journey starts here.
          </p>

          <div className="rp-features">
            <div className="rp-feature">
              <BookOpen size={16} /> Discover Papers
            </div>
            <div className="rp-feature">
              <Network size={16} /> Connect Ideas
            </div>
            <div className="rp-feature">
              <Microscope size={16} /> Research with AI
            </div>
          </div>
        </div>

        <div className="rp-left-footer">
          <span>INTELLIGENT RESEARCH WORKSPACE</span>
          <span>EXPLORE · UNDERSTAND · DISCOVER</span>
        </div>
      </section>

      {/* RIGHT LOGIN PANEL */}

      <section className="rp-right">
        <div className="rp-form-container">
          <div className="rp-mobile-brand">
            Research Pilot
          </div>

          <div className="rp-welcome">
            <h2>{mode === "login" ? "Welcome back." : "Create your account."}</h2>
            <p>{mode === "login" ? "Sign in to your account and continue your research journey." : "Join Research Pilot and build your intelligent research workspace."}</p>
          </div>

          <div className="rp-mode-switch" role="group" aria-label="Account access">
            <button type="button" aria-pressed={mode === "login"} onClick={() => { setMode("login"); setNotice(""); }}>Sign In</button>
            <button type="button" aria-pressed={mode === "signup"} onClick={() => { setMode("signup"); setNotice(""); }}>Create Account</button>
          </div>

          {mode === "login" ? (<>
            <button type="button" className="rp-google" onClick={handleGoogleSignIn} disabled={isGoogleLoading || isLoading || isResetting}>
              <span className="rp-google-icon">G</span>
              {isGoogleLoading ? "Connecting to Google..." : "Continue with Google"}
            </button>
            <div className="rp-divider"><span /> OR CONTINUE WITH EMAIL <span /></div>
            <form className="rp-form" onSubmit={handleSubmit}>
              <label htmlFor="rp-email">Email address</label>
              <div className="rp-input"><Mail size={19} /><input id="rp-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
              <div className="rp-password-heading">
                <label htmlFor="rp-password">Password</label>
                <button type="button" onClick={handleForgotPassword} disabled={isResetting || isLoading || isGoogleLoading}>{isResetting ? "Sending..." : "Forgot password?"}</button>
              </div>
              <div className="rp-input"><LockKeyhole size={19} /><input id="rp-password" name="password" type={showPassword ? "text" : "password"} placeholder="Enter your password" autoComplete="current-password" required /><button type="button" className="rp-eye" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
              {notice && <p className="rp-notice" role="status">{notice}</p>}
              <button type="submit" className="rp-submit" disabled={isLoading || isGoogleLoading || isResetting}>{isLoading ? "Signing in..." : "Sign in"}{!isLoading && <ArrowRight size={19} />}</button>
            </form>
          </>) : (<>
            <button type="button" className="rp-google" onClick={handleGoogleSignIn} disabled={isGoogleLoading || isLoading}><span className="rp-google-icon">G</span>{isGoogleLoading ? "Connecting to Google..." : "Sign up with Google"}</button>
            <div className="rp-divider"><span /> OR CREATE WITH EMAIL <span /></div>
            <form className="rp-form" onSubmit={handleSignup}>
              <label htmlFor="rp-fullname">Full name</label>
              <div className="rp-input"><UserRound size={19} /><input id="rp-fullname" name="fullName" placeholder="Your full name" autoComplete="name" required /></div>
              <label htmlFor="rp-signup-email">Email address</label>
              <div className="rp-input"><Mail size={19} /><input id="rp-signup-email" name="signupEmail" type="email" placeholder="you@example.com" autoComplete="email" required /></div>
              <label htmlFor="rp-signup-password">Password</label>
              <div className="rp-input"><LockKeyhole size={19} /><input id="rp-signup-password" name="signupPassword" type="password" placeholder="At least 8 characters" autoComplete="new-password" required /></div>
              <label htmlFor="rp-confirm-password">Confirm password</label>
              <div className="rp-input"><LockKeyhole size={19} /><input id="rp-confirm-password" name="confirmPassword" type="password" placeholder="Re-enter your password" autoComplete="new-password" required /></div>
              {notice && <p className="rp-notice" role="status">{notice}</p>}
              <button type="submit" className="rp-submit" disabled={isLoading || isGoogleLoading}>{isLoading ? "Creating account..." : "Create account"}{!isLoading && <ArrowRight size={19} />}</button>
            </form>
          </>)}

          <button type="button" className="rp-guest" onClick={handleGuest}>
            <span>Continue as Guest</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <p className="rp-signup">{mode === "login" ? "New to Research Pilot? Create an account above." : "Already have an account? Sign in above."}</p>

          <div className="rp-security">
            <LockKeyhole size={15} />
            Secure access to your research workspace
          </div>
        </div>
      </section>
    </main>
  );
}
