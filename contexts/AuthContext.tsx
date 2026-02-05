import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { Role } from '../types';

interface UserProfile {
    id: string;
    email: string;
    name: string;
    avatar: string;
    role: Role;
}

interface AuthContextType {
    session: Session | null;
    user: UserProfile | null;
    loading: boolean;
    isAdmin: boolean;
    isGestor: boolean;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    session: null,
    user: null,
    loading: true,
    isAdmin: false,
    isGestor: false,
    signOut: async () => { },
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    // Helper to map DB roles (lowercase) to App roles (Enum) if necessary
    // Assuming DB stores 'admin', 'gestor' strings
    const mapRole = (dbRole: string): Role => {
        switch (dbRole) {
            case 'super_admin': return Role.SUPER_ADMIN;
            case 'admin': return Role.ADMIN;
            case 'gestor': return Role.GESTOR;
            case 'membro': return Role.MEMBRO;
            case 'parceiro': return Role.PARCEIRO;
            default: return Role.MEMBRO;
        }
    };

    useEffect(() => {
        // 1. Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session?.user) {
                fetchProfile(session.user);
            } else {
                setLoading(false);
            }
        });

        // 2. Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            if (session?.user) {
                fetchProfile(session.user);
            } else {
                setUser(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const fetchProfile = async (authUser: SupabaseUser) => {
        try {
            // Fetch profile from 'profiles' table
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', authUser.id)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.error('Error fetching profile:', error);
            }

            // Default profile if not found or error
            const profileData = data || {
                role: 'membro',
                full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0],
                avatar_url: authUser.user_metadata?.avatar_url
            };

            setUser({
                id: authUser.id,
                email: authUser.email!,
                name: profileData.full_name,
                avatar: profileData.avatar_url,
                role: mapRole(profileData.role)
            });
        } catch (err) {
            console.error('Auth Error:', err);
        } finally {
            setLoading(false);
        }
    };

    const signOut = async () => {
        await supabase.auth.signOut();
        setUser(null);
        setSession(null);
    };

    const value = {
        session,
        user,
        loading,
        isAdmin: user?.role === Role.SUPER_ADMIN || user?.role === Role.ADMIN,
        isGestor: user?.role === Role.GESTOR,
        signOut
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    return useContext(AuthContext);
};
