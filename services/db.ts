
import { UserAccount, SavedPatient, AppSettings } from '../types';
import { supabase } from './supabaseClient';

export const DEFAULT_ADMIN: UserAccount = {
  uid: 'admin-init',
  username: 'admin',
  password: 'admin123', 
  role: 'SUPER_SAINT',
  createdAt: Date.now()
};

export const db = {
  settings: {
    get: async (): Promise<AppSettings | null> => {
      const local = localStorage.getItem('tcm_app_settings');
      const localData = local ? JSON.parse(local) : null;

      try {
        const { data, error } = await supabase
          .from('app_settings')
          .select('*')
          .eq('id', 'global')
          .single();

        if (error) {
          if (error.code !== 'PGRST116') { // PGRST116 is "no rows found"
            console.error('Supabase Error (settings.get):', error);
          }
          return localData;
        }
        
        if (data) {
          const fetchedSettings = data.config as AppSettings;
          const mergedData = {
            ...fetchedSettings,
            geminiApiKeys: fetchedSettings.geminiApiKeys || []
          };
          localStorage.setItem('tcm_app_settings', JSON.stringify(mergedData));
          return mergedData;
        }
        
        return localData;
      } catch (e) {
        console.error('Supabase Error (settings.get exception):', e);
        return localData;
      }
    },
    update: async (settings: AppSettings): Promise<{ success: boolean; error?: string }> => {
      try {
        const settingsString = JSON.stringify(settings);
        localStorage.setItem('tcm_app_settings', settingsString);

        const { error } = await supabase
          .from('app_settings')
          .upsert({ 
            id: 'global',
            config: settings,
            updated_at: new Date().toISOString()
          });

        if (error) throw error;
        return { success: true };
      } catch (e: any) {
        console.error('Supabase Error in settings.update', e);
        return { success: false, error: e.message || "An unexpected error occurred while saving." };
      }
    }
  },
  users: {
    getAll: async (): Promise<UserAccount[]> => {
      try {
        const { data, error } = await supabase
          .from('app_users')
          .select('*');

        if (error) throw error;
        
        if (data && data.length > 0) {
          return data.map(u => ({
            uid: u.id,
            username: u.username,
            password: u.password,
            role: u.role,
            createdAt: new Date(u.created_at).getTime()
          }));
        }
      } catch (e) {
        console.error('Supabase Error (users.getAll):', e);
      }

      // Fallback to local if empty or error
      const local = localStorage.getItem('tcm_users');
      if (local) {
        try {
          return JSON.parse(local);
        } catch (e) {
          console.error('Error parsing local users', e);
        }
      }
      return [DEFAULT_ADMIN];
    },
    add: async (user: UserAccount): Promise<boolean> => {
      try {
        const { error } = await supabase
          .from('app_users')
          .upsert({
            id: user.uid || Date.now().toString(),
            username: user.username,
            password: user.password,
            role: user.role,
            created_at: new Date(user.createdAt).toISOString()
          });

        if (error) throw error;

        // Sync local
        const users = await db.users.getAll();
        const existingIndex = users.findIndex(u => u.username === user.username);
        if (existingIndex >= 0) {
          users[existingIndex] = user;
        } else {
          users.push(user);
        }
        localStorage.setItem('tcm_users', JSON.stringify(users));
        return true;
      } catch (e) {
        console.error('Error (users.add):', e);
        return false;
      }
    },
    register: async (user: Omit<UserAccount, 'uid' | 'createdAt' | 'role'>): Promise<boolean> => {
      try {
        const newUser: UserAccount = {
          uid: Date.now().toString(),
          username: user.username,
          password: user.password,
          role: 'REGULAR',
          createdAt: Date.now()
        };
        return await db.users.add(newUser);
      } catch (e) {
        console.error('Error (users.register):', e);
        return false;
      }
    },
    delete: async (uid: string): Promise<boolean> => {
      try {
        const { error } = await supabase
          .from('app_users')
          .delete()
          .eq('id', uid);

        if (error) throw error;

        const users = await db.users.getAll();
        const filtered = users.filter(u => u.uid !== uid && u.username !== uid);
        localStorage.setItem('tcm_users', JSON.stringify(filtered));
        return true;
      } catch (e) {
        console.error('Error (users.delete):', e);
        return false;
      }
    }
  },
  patients: {
    getAll: async (): Promise<SavedPatient[]> => {
      try {
        const { data, error } = await supabase
          .from('patients')
          .select('*')
          .order('timestamp', { ascending: false });

        if (error) throw error;
        return (data || []) as SavedPatient[];
      } catch (e) {
        console.error('Supabase Error (patients.getAll):', e);
        return [];
      }
    },
    add: async (patient: SavedPatient) => {
      try {
        const { error } = await supabase
          .from('patients')
          .upsert(patient);
          
        if (error) throw error;
      } catch (e) {
        console.error('Supabase Error (patients.add):', e);
      }
    },
    delete: async (id: string) => {
      try {
        const { error } = await supabase
          .from('patients')
          .delete()
          .eq('id', id);
          
        if (error) throw error;
      } catch (e) {
        console.error('Supabase Error (patients.delete):', e);
      }
    }
  }
};

