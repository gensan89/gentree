// ============================================================================
// GenTree - Firebase Configuration
// ============================================================================
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, deleteDoc, collection } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBGANxnAvEsH-GQC1dHMTNCNClD2gm_0KY",
  authDomain: "gentree-d1356.firebaseapp.com",
  projectId: "gentree-d1356",
  storageBucket: "gentree-d1356.firebasestorage.app",
  messagingSenderId: "127900541647",
  appId: "1:127900541647:web:945850d50a2b25ec13cdba",
  measurementId: "G-0FZ91WMQWE"
};

// Initialize Firebase (prevent duplicate initialization)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

// ---- Firebase CRUD helpers ----
export async function saveTreeToFirebase(treeId: string, data: unknown) {
  try {
    await setDoc(doc(db, 'trees', treeId), {
      data: JSON.stringify(data),
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.error('Firebase save error:', e);
  }
}

export async function loadTreeFromFirebase(treeId: string) {
  try {
    const snap = await getDoc(doc(db, 'trees', treeId));
    if (snap.exists()) {
      return JSON.parse(snap.data().data);
    }
  } catch (e) {
    console.error('Firebase load error:', e);
  }
  return null;
}

export async function deleteTreeFromFirebase(treeId: string) {
  try {
    await deleteDoc(doc(db, 'trees', treeId));
  } catch (e) {
    console.error('Firebase delete error:', e);
  }
}

export { db, collection, doc };
