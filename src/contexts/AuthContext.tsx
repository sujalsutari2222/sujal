import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, UserProfile } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, profileData: Partial<UserProfile>) => Promise<void>;
  signOut: () => Promise<void>;
  createProfile: (userId: string, profileData: Partial<UserProfile>) => Promise<void>; // Temporary
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state change:', _event, { user: !!session?.user, userId: session?.user?.id, email: session?.user?.email });
      (async () => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
          setLoading(false);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      console.log('Loading profile for user:', userId);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      console.log('Profile load result:', { data: !!data, error, profileData: data });

      if (error) {
        // If it's a "relation does not exist" error, the table hasn't been created
        if (error.message?.includes('relation "user_profiles" does not exist')) {
          console.error('user_profiles table does not exist. Please run the database migration.');
          setProfile(null);
          return;
        }
        throw error;
      }

      if (!data) {
        // Profile doesn't exist, create a default one
        console.log('Profile not found, creating default profile...');
        await createProfile(userId, {
          full_name: 'Officer',
          role: 'officer',
          department: 'Police Department',
          badge_number: 'AUTO' + userId.slice(0, 8).toUpperCase(),
        });
        return;
      }

      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    console.log('Attempting to sign in with email:', email);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      console.error('Sign in error:', error);
      throw error;
    }
    console.log('Sign in successful');
  };

  const signUp = async (email: string, password: string, profileData: Partial<UserProfile>) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;

    if (data.user) {
      // Create user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert({
          id: data.user.id,
          full_name: profileData.full_name || '',
          role: profileData.role || 'viewer',
          department: profileData.department || '',
          badge_number: profileData.badge_number || '',
          is_active: true,
        });

      if (profileError) {
        // If the table doesn't exist, provide a helpful error message
        if (profileError.code === 'PGRST116' || profileError.message?.includes('relation "user_profiles" does not exist')) {
          throw new Error('Database not set up yet. Please run the migration in Supabase dashboard first.');
        }
        throw profileError;
      }
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
  };

  // Temporary function to create profile manually (for testing)
  const createProfile = async (userId: string, profileData: Partial<UserProfile>) => {
    console.log('Manually creating profile for user:', userId);
    const { error } = await supabase
      .from('user_profiles')
      .insert({
        id: userId,
        full_name: profileData.full_name || 'Test User',
        role: profileData.role || 'officer',
        department: profileData.department || 'Test Department',
        badge_number: profileData.badge_number || 'TEST123',
        is_active: true,
      });
    if (error) {
      console.error('Error creating profile:', error);
      throw error;
    }
    console.log('Profile created successfully');
    // Reload the profile
    await loadProfile(userId);
  };

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    createProfile, // Temporary for testing
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
