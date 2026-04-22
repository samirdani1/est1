import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDRlFZwIFCjtilAR_nsdEeixGR3etScw6A",
  authDomain: "estm-2f3a4.firebaseapp.com",
  projectId: "estm-2f3a4",
  storageBucket: "estm-2f3a4.firebasestorage.app",
  messagingSenderId: "344294752267",
  appId: "1:344294752267:web:6639ae02362f375169870e"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
