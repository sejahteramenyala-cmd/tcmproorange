
import { UserAccount } from '../types';
import { db as localDb } from './db';
import { auth, signInWithPopup, signInWithRedirect, getRedirectResult, googleProvider, signOut } from '../firebase';

// Ensure DB is initialized
export const getUsers = async (): Promise<UserAccount[]> => {
  return await localDb.users.getAll();
};

export const saveUser = async (user: UserAccount): Promise<{ success: boolean, message: string }> => {
  // Simple validation
  if (!user.username || !user.password) {
      return { success: false, message: 'Username and password are required.' };
  }
  
  const success = await localDb.users.add(user);
  if (success) {
      return { success: true, message: 'User successfully saved to database.' };
  } else {
      return { success: false, message: 'Username already exists.' };
  }
};

export const deleteUser = async (username: string): Promise<{ success: boolean, message: string }> => {
  if (username === 'admin') {
      return { success: false, message: 'Cannot delete the main admin account.' };
  }
  
  const success = await localDb.users.delete(username);
  if (success) {
      return { success: true, message: 'User deleted from database.' };
  } else {
      return { success: false, message: 'User not found.' };
  }
};

const mapFirebaseUserToAccount = (user: any): UserAccount => ({
  uid: user.uid,
  username: user.displayName || user.email || 'User',
  password: '', // Don't store password in memory
  role: 'REGULAR',
  createdAt: new Date(user.metadata.creationTime || Date.now()).getTime()
});

export const handleRedirectResult = async (): Promise<UserAccount | null> => {
  try {
    const result = await getRedirectResult(auth);
    if (result && result.user) {
      const userAccount = mapFirebaseUserToAccount(result.user);
      await localDb.users.add(userAccount);
      return userAccount;
    }
  } catch (error) {
    console.error("Redirect Login Result Error:", error);
  }
  return null;
};

export const loginWithGoogle = async (): Promise<UserAccount | null> => {
  try {
    // Attempt redirect first as it is safer for iframes
    await signInWithRedirect(auth, googleProvider);
    return null; // Page will redirect
  } catch (error: any) {
    console.error("Firebase Redirect Login Error:", error);
    
    // Only fallback to popup if redirect is explicitly not supported
    // or if another specific error occurs that makes popup viable
    if (error.code === 'auth/operation-not-supported-in-this-environment' || 
        error.code === 'auth/api-key-not-valid') {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const userAccount = mapFirebaseUserToAccount(result.user);
        await localDb.users.add(userAccount);
        return userAccount;
      } catch (popupError: any) {
        console.error("Popup Fallback Error:", popupError);
        throw popupError;
      }
    }
    throw error;
  }
};

export const logout = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Firebase Logout Error:", error);
  }
};

// Legacy login for local storage fallback
export const login = async (email: string, password: string): Promise<UserAccount | null> => {
  const users = await getUsers();
  const user = users.find(u => u.username === email && u.password === password);
  return user || null;
};

export const register = async (email: string, password: string, fullName: string): Promise<{ success: boolean, message: string }> => {
  const ok = await localDb.users.register({ username: email, password });
  return ok ? { success: true, message: 'Registrasi berhasil!' } : { success: false, message: 'Registrasi gagal.' };
};

