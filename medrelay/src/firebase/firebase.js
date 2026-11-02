import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyDvQig6qp3vOvBsRWEEZxqvdnvkMiq7-nU",
    authDomain: "medrelay-a1da6.firebaseapp.com",
    projectId: "medrelay-a1da6",
    storageBucket: "medrelay-a1da6.firebasestorage.app",
    messagingSenderId: "1075593710474",
    appId: "1:1075593710474:web:c133188c052261198c1673",
    measurementId: "G-F70MPVCXGQ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
export { app, auth, db };
