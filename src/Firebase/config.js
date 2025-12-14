import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

const firebaseConfig = {
  apiKey: "AIzaSyBjt94pnzZuoDvRLqugs-lDiCQjkIUIW-4",
  authDomain: "hotelmanagement-7130d.firebaseapp.com",
  projectId: "hotelmanagement-7130d",
  storageBucket: "hotelmanagement-7130d.firebasestorage.app",
  messagingSenderId: "838031903591",
  appId: "1:838031903591:web:bd1af8253b6c69dfa0bdc2",
  databaseURL:"https://hotelmanagement-7130d-default-rtdb.firebaseio.com/"
}

const app = initializeApp(firebaseConfig)
export const database = getDatabase(app)