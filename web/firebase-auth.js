import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth, GoogleAuthProvider, signInWithPopup, signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';

export async function setupFirebase(config){
 const auth=getAuth(initializeApp(config,'seva'));
 await auth.authStateReady();
 return {
   async token(){return (await auth.currentUser?.getIdToken())||null;},
   async signIn(){await signInWithPopup(auth,new GoogleAuthProvider());},
   async signOut(){await signOut(auth);},
 };
}
