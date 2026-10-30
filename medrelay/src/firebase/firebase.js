import { initializeApp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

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

export { app, auth };