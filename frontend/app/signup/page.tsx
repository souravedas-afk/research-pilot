
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  Orbit,
  Atom,
  BookOpen,
  Network,
  Microscope,
  Sparkles,
} from "lucide-react";

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [notice, setNotice] = useState("");

  
async function handleSubmit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  setNotice("");

  const form = e.currentTarget;
  const data = new FormData(form);

  const fullName = String(data.get("fullName") || "").trim();
  const email = String(data.get("email") || "").trim();
  const password = String(data.get("password") || "");
  const confirmPassword = String(data.get("confirmPassword") || "");

  if (!fullName) {
    setNotice("Please enter your full name.");
    return;
  }

  if (password.length < 8) {
    setNotice("Password must contain at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    setNotice("Passwords do not match. Please try again.");
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    await updateProfile(userCredential.user, {
      displayName: fullName,
    });

    await sendEmailVerification(userCredential.user);

    setNotice(
      "Your account has been created successfully! Please check your email to verify your account."
    );

    form.reset();

  } catch (error: unknown) {
    const errorCode =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? String(error.code)
        : "";

    if (errorCode === "auth/email-already-in-use") {
      setNotice("This email is already registered. Please sign in.");
    } else if (errorCode === "auth/invalid-email") {
      setNotice("Please enter a valid email address.");
    } else if (errorCode === "auth/weak-password") {
      setNotice("Please choose a stronger password.");
    } else if (errorCode === "auth/operation-not-allowed") {
      setNotice("Email registration is not enabled in Firebase.");
    } else if (errorCode === "auth/too-many-requests") {
      setNotice("Too many attempts. Please try again later.");
    } else {
      console.error("Signup error:", error);
      setNotice("Registration failed. Please try again.");
    }
  }
}


  return (
    <main className="rp-split">
      <style>{`
        .rp-split {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 55% 45%;
          background: #fff;
          font-family: Arial, Helvetica, sans-serif;
        }

        .rp-split * { box-sizing: border-box; }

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
          width: 52px;
          height: 52px;
          display: grid;
          place-items: center;
          color: white;
          background: #f97316;
          border-radius: 13px;
        }

        .rp-brand-name {
          font-size: 28px;
          font-weight: 800;
          letter-spacing: -1px;
          color: #fff;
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
          right: 23%;
          top: 30%;
          background: #93c5fd;
          box-shadow: 0 0 18px #3b82f6;
          animation-delay: 2s;
        }
        .rp-p3 { left: 31%; bottom: 25%; animation-delay: 3s; }
        .rp-p4 {
          right: 27%;
          bottom: 30%;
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
          color: #fff;
          font-weight: 800;
        }

        .rp-left-content h1 span { color: #fb923c; }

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

        .rp-right {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 35px clamp(25px, 6vw, 85px);
          background: #fff;
        }

        .rp-form-container {
          width: 100%;
          max-width: 430px;
          animation: rpEnter .7s ease both;
        }

        .rp-welcome { margin-bottom: 24px; }

        .rp-welcome h2 {
          margin: 0 0 12px;
          color: #111827;
          font-size: clamp(30px, 3vw, 39px);
          font-weight: 800;
          letter-spacing: -1.7px;
        }

        .rp-welcome p {
          margin: 0;
          color: #475569;
          font-size: 14px;
          line-height: 1.8;
        }

        .rp-google {
          width: 100%;
          height: 48px;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          background: #fff;
          color: #1e293b;
          font-size: 13px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          cursor: pointer;
        }

        .rp-google:hover { background: #f8fafc; }

        .rp-google-icon {
          color: #4285f4;
          font-size: 21px;
          font-weight: 800;
        }

        .rp-divider {
          display: flex;
          align-items: center;
          gap: 14px;
          margin: 20px 0;
          color: #64748b;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .rp-divider span {
          flex: 1;
          height: 1px;
          background: #e2e8f0;
        }

        .rp-form {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .rp-form label {
          color: #1e293b;
          font-size: 12px;
          font-weight: 750;
          margin-top: 4px;
        }

        .rp-input {
          height: 45px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 13px;
          border: 1px solid #cbd5e1;
          border-radius: 9px;
          color: #64748b;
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
          font-size: 13px;
        }

        .rp-input input::placeholder { color: #94a3b8; }

        .rp-eye {
          border: none;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          display: grid;
          place-items: center;
        }

        .rp-submit {
          height: 49px;
          width: 100%;
          margin-top: 10px;
          border: none;
          border-radius: 9px;
          background: #f97316;
          color: white;
          font-size: 14px;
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
          padding: 11px;
          margin: 7px 0 0;
          border-radius: 8px;
          background: #fff7ed;
          color: #9a3412;
          font-size: 12px;
          line-height: 1.6;
        }

        .rp-signup {
          margin: 19px 0;
          text-align: center;
          color: #475569;
          font-size: 12px;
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
          padding-top: 16px;
          border-top: 1px solid #e2e8f0;
          color: #64748b;
          font-size: 10px;
        }

        .rp-security svg { color: #16a34a; }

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
          .rp-right { padding: 30px 25px; }
        }

        @media(max-width: 650px) {
          .rp-split { grid-template-columns: 1fr; }

          .rp-left {
            min-height: 240px;
            padding: 25px;
          }

          .rp-brand-name { font-size: 23px; }

          .rp-left-content {
            padding: 35px 0 10px;
          }

          .rp-left-content h1 {
            font-size: 34px;
            margin: 15px 0 10px;
          }

          .rp-left-content p { font-size: 13px; }

          .rp-features, .rp-left-footer { display: none; }

          .rp-visual { width: 110%; opacity: .7; }

          .rp-right {
            min-height: auto;
            padding: 35px 25px 45px;
          }

          .rp-welcome h2 { font-size: 31px; }
        }

        @media(prefers-reduced-motion: reduce) {
          .rp-split * { animation: none !important; }
        }
      `}</style>

      {/* LEFT ANIMATED PANEL */}

      <section className="rp-left">
        <div className="rp-left-glow" />

        <div className="rp-brand">
          <div className="rp-brand-icon"><Orbit size={28} /></div>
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
            <Sparkles size={15} /> START YOUR RESEARCH JOURNEY
          </span>

          <h1>
            Your Ideas.
            <br />
            Your <span>Discoveries.</span>
          </h1>

          <p>
            Join a smarter research workspace.
            Discover academic knowledge, organize
            literature and explore new possibilities
            with AI-powered research assistance.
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

      {/* RIGHT SIGNUP PANEL */}

      <section className="rp-right">
        <div className="rp-form-container">

          <div className="rp-welcome">
            <h2>Create your account.</h2>
            <p>
              Join Research Pilot and start exploring
              the world of academic research.
            </p>
          </div>

          <button
            type="button"
            className="rp-google"
            onClick={() =>
              setNotice("Google registration will be connected later.")
            }
          >
            <span className="rp-google-icon">G</span>
            Continue with Google
          </button>

          <div className="rp-divider">
            <span /> OR REGISTER WITH EMAIL <span />
          </div>

          <form className="rp-form" onSubmit={handleSubmit}>

            <label htmlFor="rp-name">Full name</label>
            <div className="rp-input">
              <UserRound size={18} />
              <input
                id="rp-name"
                name="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </div>

            <label htmlFor="rp-email">Email address</label>
            <div className="rp-input">
              <Mail size={18} />
              <input
                id="rp-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <label htmlFor="rp-password">Password</label>
            <div className="rp-input">
              <LockKeyhole size={18} />
              <input
                id="rp-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <button
                type="button"
                className="rp-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="rp-confirm">Confirm password</label>
            <div className="rp-input">
              <LockKeyhole size={18} />
              <input
                id="rp-confirm"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                placeholder="Enter your password again"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <button
                type="button"
                className="rp-eye"
                onClick={() => setShowConfirm(!showConfirm)}
                aria-label="Toggle confirmation visibility"
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {notice && (
              <p className="rp-notice" role="status">
                {notice}
              </p>
            )}

            <button type="submit" className="rp-submit">
              Create Account <ArrowRight size={18} />
            </button>
          </form>

          <p className="rp-signup">
            Already have an account?{" "}
            <Link href="/login">Sign in</Link>
          </p>

          <div className="rp-security">
            <LockKeyhole size={14} />
            Your research journey starts here
          </div>
        </div>
      </section>
    </main>
  );
}
