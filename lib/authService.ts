import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

const googleProvider = new GoogleAuthProvider();

export async function loginWithEmail(
  email: string,
  password: string,
  rememberMe: boolean,
) {
  await setPersistence(
    auth,
    rememberMe ? browserLocalPersistence : browserSessionPersistence,
  );
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(
  fullName: string,
  email: string,
  password: string,
) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );
  await updateProfile(credential.user, { displayName: fullName.trim() });
  return credential;
}

export async function loginWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function sendRecoveryEmail(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser() {
  localStorage.removeItem("melonpulse_demo");
  return signOut(auth);
}

export function mapAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  if (msg.includes("invalid-credential") || msg.includes("wrong-password")) {
    return "Invalid email or password. Double-check your credentials or use 1-Click Demo Access.";
  }
  if (msg.includes("email-already-in-use")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (msg.includes("weak-password")) {
    return "Password must be at least 6 characters long.";
  }
  if (msg.includes("popup-closed-by-user")) {
    return "Google sign-in popup was closed before completing.";
  }
  return "Authentication failed. Verify your Firebase config or try 1-Click Demo Access.";
}
