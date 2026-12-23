// Optional self-host Firebase config (leave null to use Canvas Cloud globals or Duo tab UI config).
export const CUSTOM_FIREBASE_CONFIG = {
  apiKey: "AIzaSyA7hG7yBZuYc4M7JqWxGzSmsk4V5X8OnWI",
  authDomain: "tandem-vj.firebaseapp.com",
  projectId: "tandem-vj",
  storageBucket: "tandem-vj.firebasestorage.app",
  messagingSenderId: "882586958942",
  appId: "1:882586958942:web:ee2a3249a0f51ba46b08cf"
};

export const MINIMAL_FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /artifacts/{appId}/public/data/{roomCol}/{docId} {
      allow read, write: if request.auth != null
        && roomCol.matches('^tandem_r_[a-zA-Z0-9_-]+$');
    }
  }
}`;
