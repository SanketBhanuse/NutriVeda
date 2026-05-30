"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import RoleToggle from "@/components/ui/RoleToggle";
import { useToast } from "@/components/ui/Toast";
import Link from "next/link";

export default function SignUpPage() {
  const router = useRouter();
  const showToast = useToast();

  const [isDoctorRole, setIsDoctorRole] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [nameError, setNameError] = useState(null);
  const [emailError, setEmailError] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  function validateName(v) { if (!v) setNameError("Full name is required"); else if (v.length < 3) setNameError("Name must be at least 3 characters"); else setNameError(null); }
  function validateEmail(v) { if (!v) setEmailError("Email is required"); else if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(v)) setEmailError("Please enter a valid email"); else setEmailError(null); }
  function validatePassword(v) { if (!v) setPasswordError("Password is required"); else if (v.length < 6) setPasswordError("Password must be at least 6 characters"); else setPasswordError(null); }

  const isFormValid = !nameError && !emailError && !passwordError && fullName && email && password;

  async function handleSignUp(e) {
    e.preventDefault();
    if (!isFormValid) return;
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password: password.trim(),
          role: isDoctorRole ? "doctor" : "patient",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || "Sign up failed", "error");
        return;
      }

      // Auto-login
      const loginResult = await signIn("credentials", {
        email: email.trim(),
        password: password.trim(),
        role: isDoctorRole ? "doctor" : "patient",
        redirect: false,
      });

      if (loginResult?.error) {
        showToast("Account created! Please login.", "success");
        router.push("/login");
      } else {
        const sessionRes = await fetch("/api/auth/session");
        const sessionData = await sessionRes.json();
        const actualRole = sessionData?.user?.role;

        if (data.linkedRecords > 0) {
          showToast(`🎉 Welcome ${fullName}! Your doctor's diet charts have been linked to your account.`, "success");
        } else {
          showToast(`Welcome ${fullName}!`, "success");
        }

        if (actualRole === "doctor") {
          router.push("/doctor/dashboard");
        } else {
          router.push("/patient/dashboard");
        }
        router.refresh();
      }
    } catch (err) {
      showToast("Something went wrong", "error");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/30 to-emerald-50/20 flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 shadow-xl shadow-teal-600/20 mb-4">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-slate-800">NutriVeda</h1>
          <p className="text-slate-500 mt-1 text-sm">Smart Nutrition Management</p>
        </div>

        {/* Card */}
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 border border-white/60 p-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Create Your Account</h2>
            <p className="text-slate-500 text-sm mt-1">
              Sign up to access your {isDoctorRole ? "doctor" : "health"} dashboard
            </p>
          </div>

          <div className="mb-6">
            <RoleToggle isDoctorRole={isDoctorRole} onRoleChanged={setIsDoctorRole} />
          </div>

          <form onSubmit={handleSignUp} className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg className="w-4.5 h-4.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </div>
                <input type="text" value={fullName} onChange={(e) => { setFullName(e.target.value); validateName(e.target.value); }} placeholder="Enter your full name"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border ${nameError ? "border-red-300" : "border-slate-200"} bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all`} />
              </div>
              {nameError && <p className="text-red-500 text-xs mt-1.5">{nameError}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg className="w-4.5 h-4.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                </div>
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); validateEmail(e.target.value); }} placeholder="Enter your email"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border ${emailError ? "border-red-300" : "border-slate-200"} bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all`} />
              </div>
              {emailError && <p className="text-red-500 text-xs mt-1.5">{emailError}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg className="w-4.5 h-4.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </div>
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); validatePassword(e.target.value); }} placeholder="Create a password"
                  className={`w-full pl-11 pr-10 py-3 rounded-xl border ${passwordError ? "border-red-300" : "border-slate-200"} bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600">
                  {showPassword ? <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L6.59 6.59m7.532 7.532l3.29 3.29M3 3l18 18" /></svg> : <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
                </button>
              </div>
              {passwordError && <p className="text-red-500 text-xs mt-1.5">{passwordError}</p>}
            </div>

            <button type="submit" disabled={!isFormValid || isLoading}
              className={`w-full py-3.5 rounded-xl text-white font-semibold text-sm transition-all duration-300 ${isFormValid && !isLoading ? "bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-lg shadow-teal-600/25 active:scale-[0.98]" : "bg-slate-300 cursor-not-allowed"}`}
            >
              {isLoading ? <span className="inline-flex items-center gap-2"><svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Creating account...</span> : "Sign Up"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-teal-600 font-semibold hover:text-teal-700 transition-colors">Sign In</Link>
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white/60 backdrop-blur-sm border border-slate-200/60">
          <svg className="w-4 h-4 text-teal-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
          <span className="text-xs font-medium text-slate-500">HIPAA Compliant & Secure</span>
        </div>
      </div>
    </div>
  );
}
