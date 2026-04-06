import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  setDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  serverTimestamp,
  getDocs,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA-7bgNB2Hs7ukHONRu-heRQ9e6wOqd4Rk",
  authDomain: "clinicease-a97d3.firebaseapp.com",
  projectId: "clinicease-a97d3",
  storageBucket: "clinicease-a97d3.firebasestorage.app",
  messagingSenderId: "71231046704",
  appId: "1:71231046704:web:e325bbbb270a513d8d99f5",
  measurementId: "G-Q8NZF5M1MN"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.db = db;
window.firebaseFns = {
  collection,
  addDoc,
  setDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  serverTimestamp,
  getDocs,
  updateDoc,
  deleteDoc
};