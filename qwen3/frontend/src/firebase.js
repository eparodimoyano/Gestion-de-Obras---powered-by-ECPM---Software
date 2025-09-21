// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBXz9WQ-YxSYRlEI3s7ngWcpvBc_p2qnKc",
  authDomain: "ecpm-obras.firebaseapp.com",
  projectId: "ecpm-obras",
  storageBucket: "ecpm-obras.firebasestorage.app",
  messagingSenderId: "717747725398",
  appId: "1:717747725398:web:4b966c28ee946be0e647f7"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);  // ✅ Exporta 'auth' como constante