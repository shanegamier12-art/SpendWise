/**
 * SpendWise - Supabase Authentication & Session Management
 * Integrates with official Supabase Auth (signUp, signInWithPassword, signOut, onAuthStateChange)
 */

const Auth = {
  // Get current session user asynchronously
  async getCurrentUser() {
    if (!window.supabaseClient) return null;
    try {
      const { data: { session }, error } = await window.supabaseClient.auth.getSession();
      if (error || !session) return null;
      return session.user;
    } catch (err) {
      console.error('SpendWise Auth getSession error:', err);
      return null;
    }
  },

  // Register a new user with Supabase Auth
  async signUp(fullName, email, password, confirmPassword) {
    if (!window.supabaseClient) {
      return { success: false, message: 'Supabase client is not initialized.' };
    }

    const trimmedName = (fullName || '').trim();
    const trimmedEmail = (email || '').trim().toLowerCase();

    if (!trimmedName) {
      return { success: false, message: 'Please enter your full name.' };
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { success: false, message: 'Please enter a valid email address.' };
    }

    if (!password || password.length < 6) {
      return { success: false, message: 'Password must be at least 6 characters.' };
    }

    if (password !== confirmPassword) {
      return { success: false, message: 'Passwords do not match.' };
    }

    try {
      const { data, error } = await window.supabaseClient.auth.signUp({
        email: trimmedEmail,
        password: password,
        options: {
          data: {
            full_name: trimmedName
          }
        }
      });

      if (error) {
        return { success: false, message: error.message };
      }

      // If Supabase has email confirmation enabled and user has no active session yet
      if (data.user && !data.session) {
        return { 
          success: true, 
          user: data.user, 
          needsEmailConfirmation: true,
          message: 'Account created! Please check your email inbox to confirm your account, then log in.' 
        };
      }

      return { success: true, user: data.user, session: data.session };
    } catch (err) {
      return { success: false, message: err.message || 'An unexpected error occurred during sign up.' };
    }
  },

  // Log in user with email & password
  async logIn(email, password) {
    if (!window.supabaseClient) {
      return { success: false, message: 'Supabase client is not initialized.' };
    }

    const trimmedEmail = (email || '').trim().toLowerCase();

    if (!trimmedEmail || !password) {
      return { success: false, message: 'Please enter both your email and password.' };
    }

    try {
      const { data, error } = await window.supabaseClient.auth.signInWithPassword({
        email: trimmedEmail,
        password: password
      });

      if (error) {
        return { success: false, message: error.message };
      }

      return { success: true, user: data.user, session: data.session };
    } catch (err) {
      return { success: false, message: err.message || 'An unexpected error occurred during login.' };
    }
  },

  // Sign in / Sign up with Google OAuth
  async signInWithGoogle() {
    if (!window.supabaseClient) {
      return { success: false, message: 'Supabase client is not initialized.' };
    }

    try {
      // Clean redirect URL back to the current site origin + path (e.g. index.html)
      const redirectUrl = window.location.origin + window.location.pathname;

      const { data, error } = await window.supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl
        }
      });

      if (error) {
        return { success: false, message: error.message };
      }

      return { success: true, data };
    } catch (err) {
      return { success: false, message: err.message || 'Failed to initialize Google authentication.' };
    }
  },

  // Log out user
  async logOut() {
    if (!window.supabaseClient) return;
    try {
      await window.supabaseClient.auth.signOut();
    } catch (err) {
      console.error('Error signing out:', err);
    }
  },

  // Subscribe to auth state changes (login, logout, token refresh)
  onAuthStateChange(callback) {
    if (!window.supabaseClient) return null;
    return window.supabaseClient.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
  }
};

window.SpendWiseAuth = Auth;
