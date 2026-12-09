import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

// =========================================================================
// APNA FIREBASE CONFIG YAHAN PASTE KAREIN (Firebase Console -> Project Settings)
// =========================================================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const isConfigured = firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";

let auth = null;
let confirmationResult = null;
let recaptchaVerifier = null;
let isSignUpMode = false;

if (isConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Session hamesha browser/app mein saved rakhne ke liye:
  setPersistence(auth, browserLocalPersistence).catch(console.error);
}

// 1. Login UI ko sabse pehle screen par load karein
async function mountAuthUI() {
  try {
    const res = await fetch("./src/components/login.html");
    const html = await res.text();
    const wrapper = document.createElement("div");
    wrapper.id = "harmonium-auth-root";
    wrapper.innerHTML = html;
    document.body.prepend(wrapper);
    initAuthEvents();
  } catch (err) {
    console.error("Login component load error:", err);
  }
}

function showMessage(text, type = "error") {
  const box = document.getElementById("auth-message");
  if (!box) return;
  box.textContent = text;
  box.className = type;
}

function clearMessage() {
  const box = document.getElementById("auth-message");
  if (!box) return;
  box.style.display = "";
  box.className = "";
}

function unlockApp(user) {
  const overlay = document.getElementById("auth-gate-overlay");
  const pill = document.getElementById("auth-user-pill");
  const avatar = document.getElementById("user-avatar");
  const nameSpan = document.getElementById("user-display-name");

  if (overlay) overlay.classList.add("auth-hidden");
  if (pill) pill.style.display = "flex";

  const label = user.displayName || user.email || user.phoneNumber || "Member";
  if (nameSpan) nameSpan.textContent = label;

  if (avatar) {
    if (user.photoURL) {
      avatar.innerHTML = `<img src="${user.photoURL}" alt="User" />`;
    } else {
      avatar.textContent = label.charAt(0).toUpperCase();
    }
  }

  // Local backup save
  localStorage.setItem("harmonium_user", JSON.stringify({
    uid: user.uid,
    name: label
  }));
}

function lockApp() {
  const overlay = document.getElementById("auth-gate-overlay");
  const pill = document.getElementById("auth-user-pill");
  if (overlay) overlay.classList.remove("auth-hidden");
  if (pill) pill.style.display = "none";
  localStorage.removeItem("harmonium_user");
}

function formatFriendlyError(code) {
  const map = {
    "auth/invalid-email": "Email address sahi format mein nahi hai.",
    "auth/user-not-found": "Is email se koi account nahi mila. Pehle Sign Up karein.",
    "auth/wrong-password": "Password galat hai. Dobara try karein.",
    "auth/invalid-credential": "Email ya password galat hai.",
    "auth/email-already-in-use": "Yeh email pehle se registered hai. Sign In karein.",
    "auth/weak-password": "Password kam se kam 6 characters ka hona chahiye.",
    "auth/too-many-requests": "Bahut zyada attempts ho gaye. Thodi der baad try karein.",
    "auth/invalid-phone-number": "Mobile number sahi nahi hai. Country code check karein.",
    "auth/invalid-verification-code": "OTP galat hai. Sahi 6-digit code daalein.",
    "auth/popup-closed-by-user": "Google sign-in window band ho gayi thi."
  };
  return map[code] || `Authentication error (${code || "unknown"})`;
}

function initAuthEvents() {
  // Check if already logged in (Live Firebase ya Demo mode)
  if (isConfigured && auth) {
    getRedirectResult(auth).catch((err) => showMessage(formatFriendlyError(err.code)));

    onAuthStateChanged(auth, (user) => {
      if (user) {
        unlockApp(user);
      } else {
        lockApp();
      }
    });
  } else {
    const savedDemo = localStorage.getItem("harmonium_demo_user");
    if (savedDemo) {
      unlockApp(JSON.parse(savedDemo));
    } else {
      lockApp();
    }
  }

  // Tab Switching (Email vs Phone)
  const tabEmail = document.getElementById("tab-email");
  const tabPhone = document.getElementById("tab-phone");
  const panelEmail = document.getElementById("panel-email");
  const panelPhone = document.getElementById("panel-phone");

  tabEmail.addEventListener("click", () => {
    clearMessage();
    tabEmail.classList.add("active");
    tabPhone.classList.remove("active");
    panelEmail.classList.remove("hidden-panel");
    panelPhone.classList.add("hidden-panel");
  });

  tabPhone.addEventListener("click", () => {
    clearMessage();
    tabPhone.classList.add("active");
    tabEmail.classList.remove("active");
    panelPhone.classList.remove("hidden-panel");
    panelEmail.classList.add("hidden-panel");
  });

  // Show / Hide Password
  const passInput = document.getElementById("auth-password");
  const togglePassBtn = document.getElementById("toggle-password");
  togglePassBtn.addEventListener("click", () => {
    const isHidden = passInput.type === "password";
    passInput.type = isHidden ? "text" : "password";
    togglePassBtn.textContent = isHidden ? "Hide" : "Show";
  });

  // Toggle Sign In <-> Sign Up
  const toggleModeBtn = document.getElementById("btn-toggle-email-mode");
  const modeText = document.getElementById("email-mode-text");
  const submitEmailBtn = document.getElementById("btn-email-submit");

  toggleModeBtn.addEventListener("click", () => {
    clearMessage();
    isSignUpMode = !isSignUpMode;
    if (isSignUpMode) {
      modeText.textContent = "Pehle se account hai?";
      toggleModeBtn.textContent = "Sign In";
      submitEmailBtn.textContent = "Create Account";
    } else {
      modeText.textContent = "Naya account?";
      toggleModeBtn.textContent = "Sign Up";
      submitEmailBtn.textContent = "Sign In with Email";
    }
  });

  // 1. GOOGLE SIGN IN
  const googleBtn = document.getElementById("btn-google-login");
  googleBtn.addEventListener("click", async () => {
    clearMessage();
    if (!isConfigured) {
      // Demo preview mode jab tak Firebase config nahi dala gaya
      const demoUser = { uid: "demo-google", displayName: "Google User", email: "user@gmail.com" };
      localStorage.setItem("harmonium_demo_user", JSON.stringify(demoUser));
      unlockApp(demoUser);
      return;
    }

    googleBtn.disabled = true;
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth, new GoogleAuthProvider());
      } else {
        showMessage(formatFriendlyError(err.code));
      }
    } finally {
      googleBtn.disabled = false;
    }
  });

  // 2. EMAIL SIGN IN / SIGN UP
  const emailForm = document.getElementById("email-form");
  emailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMessage();
    const email = document.getElementById("auth-email").value.trim();
    const password = passInput.value;

    if (!isConfigured) {
      const demoUser = { uid: "demo-email", displayName: email.split("@")[0], email };
      localStorage.setItem("harmonium_demo_user", JSON.stringify(demoUser));
      unlockApp(demoUser);
      return;
    }

    submitEmailBtn.disabled = true;
    try {
      if (isSignUpMode) {
        await createUserWithEmailAndPassword(auth, email, password);
        showMessage("Account ban gaya! Swagat hai.", "success");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      showMessage(formatFriendlyError(err.code));
    } finally {
      submitEmailBtn.disabled = false;
    }
  });

  // Forgot Password
  document.getElementById("btn-forgot-password").addEventListener("click", async () => {
    clearMessage();
    const email = document.getElementById("auth-email").value.trim();
    if (!email) {
      showMessage("Pehle upar apna Email address likhein.");
      return;
    }
    if (!isConfigured) {
      showMessage("Firebase config add karne par password reset link email par jayega.", "success");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      showMessage("Password reset link aapke email par bhej diya gaya hai!", "success");
    } catch (err) {
      showMessage(formatFriendlyError(err.code));
    }
  });

  // 3. PHONE OTP AUTHENTICATION
  const sendOtpBtn = document.getElementById("btn-send-otp");
  const verifyOtpBtn = document.getElementById("btn-verify-otp");
  const step1 = document.getElementById("phone-step-1");
  const step2 = document.getElementById("phone-step-2");

  sendOtpBtn.addEventListener("click", async () => {
    clearMessage();
    const code = document.getElementById("country-code").value;
    const rawPhone = document.getElementById("auth-phone").value.replace(/\D/g, "");

    if (rawPhone.length < 7) {
      showMessage("Sahi mobile number daalein.");
      return;
    }

    const fullPhone = `${code}${rawPhone}`;

    if (!isConfigured) {
      step1.classList.add("hidden-panel");
      step2.classList.remove("hidden-panel");
      showMessage("Demo OTP bheja gaya! Koi bhi 6-digit code daal kar verify karein.", "success");
      return;
    }

    sendOtpBtn.disabled = true;
    try {
      if (!recaptchaVerifier) {
        recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
          size: "invisible"
        });
      }
      confirmationResult = await signInWithPhoneNumber(auth, fullPhone, recaptchaVerifier);
      step1.classList.add("hidden-panel");
      step2.classList.remove("hidden-panel");
      showMessage(`${fullPhone} par OTP bhej diya gaya hai!`, "success");
    } catch (err) {
      showMessage(formatFriendlyError(err.code));
    } finally {
      sendOtpBtn.disabled = false;
    }
  });

  verifyOtpBtn.addEventListener("click", async () => {
    clearMessage();
    const otp = document.getElementById("auth-otp").value.trim();
    if (otp.length !== 6) {
      showMessage("6-digit OTP daalein.");
      return;
    }

    if (!isConfigured) {
      const code = document.getElementById("country-code").value;
      const rawPhone = document.getElementById("auth-phone").value.trim();
      const demoUser = { uid: "demo-phone", phoneNumber: `${code} ${rawPhone}` };
      localStorage.setItem("harmonium_demo_user", JSON.stringify(demoUser));
      unlockApp(demoUser);
      return;
    }

    verifyOtpBtn.disabled = true;
    try {
      await confirmationResult.confirm(otp);
    } catch (err) {
      showMessage(formatFriendlyError(err.code));
    } finally {
      verifyOtpBtn.disabled = false;
    }
  });

  document.getElementById("btn-change-phone").addEventListener("click", () => {
    clearMessage();
    step2.classList.add("hidden-panel");
    step1.classList.remove("hidden-panel");
  });

  // LOGOUT
  document.getElementById("btn-logout").addEventListener("click", async () => {
    if (isConfigured && auth) {
      await signOut(auth);
    } else {
      localStorage.removeItem("harmonium_demo_user");
      lockApp();
    }
  });
}

// Page khulte hi turant chalao
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountAuthUI);
} else {
  mountAuthUI();
}
