import {
  cert,
  getApps,
  initializeApp
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

console.log("Firebase project loaded:", Boolean(projectId));
console.log("Firebase email loaded:", Boolean(clientEmail));
console.log("Firebase private key loaded:", Boolean(privateKey));

if (!projectId || !clientEmail || !privateKey) {
  throw new Error("Firebase Admin environment variables are missing");
}

const firebaseApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey
        })
      });

export const firebaseAuth = getAuth(firebaseApp);