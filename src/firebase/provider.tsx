
'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore, doc, getDoc } from 'firebase/firestore';
import { Auth, User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import type { User } from '@/lib/types';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

interface FirebaseProviderProps {
  children: ReactNode;
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
}

export interface FirebaseContextState {
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null;
  user: User | null;
  loading: boolean;
  error: Error | null;
}

export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({
  children,
  firebaseApp,
  firestore,
  auth,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!auth || !firestore) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(firestore, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const docData = userDoc.data();
            
            const profileData = docData.profile || {};

            const appUser: User = {
                // Base Firebase Auth data
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                
                // Root-level fields from Firestore doc
                userId: docData.userId,
                role: docData.role, // 'Administrator' or 'Pharmacist'
                active: docData.active,
                isTest: docData.isTest,
                tempPassword: docData.tempPassword,
                createdAt: docData.createdAt,
                updatedAt: docData.updatedAt,
                uploadedAt: docData.uploadedAt,

                // Nested profile object from Firestore
                profile: {
                    name: profileData.name,
                    phone: profileData.phone,
                    dob: profileData.dob,
                    gender: profileData.gender,
                    cityId: profileData.cityId,
                    instituteId: profileData.instituteId,
                    education: profileData.education,
                    practiceType: profileData.practiceType,
                    license: profileData.license,
                    experienceYears: profileData.experienceYears,
                    specialization: profileData.specialization,
                    photoURL: profileData.photoURL,
                    photoStoragePath: profileData.photoStoragePath
                },

                // Derived/Convenience properties for UI
                displayName: profileData.name || firebaseUser.displayName,
                photoURL: profileData.photoURL || firebaseUser.photoURL,
                profileComplete: !!(profileData.name && profileData.cityId && profileData.instituteId),
            };
            setUser(appUser);
          } else {
             console.warn(`User document not found for uid: ${firebaseUser.uid}. This can happen during sign-up.`);
             // Create a temporary user object until the doc is created
             const tempUser: User = {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                userId: firebaseUser.uid,
                role: 'Pharmacist', // default assumption
                profile: {},
                profileComplete: false,
             }
             setUser(tempUser);
          }
        } catch (e: any) {
          if (e.code === 'permission-denied') {
              const contextualError = new FirestorePermissionError({
                path: `users/${firebaseUser.uid}`,
                operation: 'get',
              });
              setError(contextualError);
              errorEmitter.emit('permission-error', contextualError);
          } else {
              console.error("FirebaseProvider: Error fetching user document:", e);
              setError(e);
          }
          setUser(null);
        } finally {
            setLoading(false);
        }
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [auth, firestore]);

  const contextValue = useMemo(() => ({
    firebaseApp,
    firestore,
    auth,
    user,
    loading,
    error,
  }), [firebaseApp, firestore, auth, user, loading, error]);

  return (
    <FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider.');
  }
  return context;
};

export const useUser = () => {
    const { user, loading, error } = useFirebase();
    // Map the user object to a simplified one for easier use in components
    const mappedUser = useMemo(() => {
        if (!user) return null;
        // This mapping is where you can decide what components see.
        // For now, let's pass a structure that's easier to work with.
        return {
            ...user,
            // A simple role for logic: 'admin' or 'pharmacist'
            simpleRole: user.role === 'Administrator' ? 'admin' : 'pharmacist'
        }

    }, [user]);

    return { user: mappedUser, loading, error };
};

export const useAuth = (): Auth => {
    const { auth } = useFirebase();
    if (!auth) throw new Error('Firebase Auth not available.');
    return auth;
};

export const useFirestore = (): Firestore => {
    const { firestore } = useFirebase();
    if (!firestore) throw new Error('Firebase Firestore not available.');
    return firestore;
};

export const useFirebaseApp = (): FirebaseApp => {
    const { firebaseApp } = useFirebase();
    if (!firebaseApp) throw new Error('Firebase App not available.');
    return firebaseApp;
};
