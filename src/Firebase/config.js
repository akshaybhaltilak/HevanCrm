import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

const firebaseConfig = {
  apiKey: "AIzaSyCLNX_o5eMGhd1iMEUyC2WFDtyM2_Rj5vc",
  authDomain: "hevancrm.firebaseapp.com",
  projectId: "hevancrm",
  storageBucket: "hevancrm.firebasestorage.app",
  messagingSenderId: "170513027550",
  appId: "1:170513027550:web:8112f0323f79b91ec5cd4f",
  measurementId: "G-3NVWQZ52C0",
  databaseURL: "https://hevancrm-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig)
export const database = getDatabase(app)