
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile,
  type User
} from "firebase/auth";

import { auth } from "../config/firebase";
import { api } from "./api";

const TOKEN_KEY = "ercp_token";
const ORGANIZATION_KEY = "ercp_organization_id";

const saveToken = async (user: User) => {
  const token = await user.getIdToken();
  localStorage.setItem(TOKEN_KEY, token);
};

export const getFirebaseToken = async () => {
  const user = auth.currentUser;

  if (!user || !user.emailVerified) {
    return null;
  }

  const token = await user.getIdToken();
  localStorage.setItem(TOKEN_KEY, token);

  return token;
};

export const registerWithFirebase = async (
  name: string,
  email: string,
  password: string
) => {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  await updateProfile(credential.user, {
    displayName: name.trim()
  });

  await sendEmailVerification(credential.user);

  return {
    success: true,
    message: "Verification email sent. Verify your email before logging in."
  };
};

export const loginWithFirebase = async (
  email: string,
  password: string
) => {
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  await credential.user.reload();

  if (!credential.user.emailVerified) {
    await signOut(auth);
    throw new Error("Please verify your email before logging in.");
  }

  await saveToken(credential.user);

  try {
    const response = await api.get("/auth/me");

    return {
      success: true,
      user: response.data.user
    };
  } catch (error) {
    localStorage.removeItem(TOKEN_KEY);
    await signOut(auth);
    throw error;
  }
};

export const logoutFromFirebase = async () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ORGANIZATION_KEY);

  await signOut(auth);
};
