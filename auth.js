// ============================================================================
// KX VAULT — AUTHENTICATION & STRICT WHITELIST GATE MODULE
// Supports: Email+Password, Phone Number+Password, and 1-Tap Google Sign-In
// ============================================================================
window.KXAuth = (function () {
  let sbClient = null;
  let currentUser = null;
  let isDemoMode = false;

  function init() {
    if (!window.supabase || !window.KX_CONFIG) {
      throw new Error("Supabase SDK or KX_CONFIG missing.");
    }
    sbClient = window.supabase.createClient(
      window.KX_CONFIG.SUPABASE_URL,
      window.KX_CONFIG.SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );
    return sbClient;
  }

  function getClient() {
    return sbClient || init();
  }

  function isEmailAllowed(email) {
    if (!email) return false;
    const norm = String(email).trim().toLowerCase();
    return (window.KX_CONFIG.ALLOWED_EMAILS || []).some(
      (e) => String(e).trim().toLowerCase() === norm
    );
  }

  function resolveLoginEmail(identifier) {
    const clean = String(identifier || "").trim();
    const digits = clean.replace(/\D/g, "");
    // Check if user entered a 10-digit phone number (with optional +91)
    const phone10 = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
    if (/^\d{10}$/.test(phone10)) {
      const mapped = (window.KX_CONFIG.PHONE_LOGIN_MAP || {})[phone10];
      if (mapped) return mapped;
      return `${phone10}@phone.kxvault.local`;
    }
    return clean.toLowerCase();
  }

  async function signInWithCredentials(identifier, password) {
    const email = resolveLoginEmail(identifier);
    if (!isEmailAllowed(email)) {
      throw new Error("Access Denied: This email/phone is not authorised for this private vault.");
    }
    const { data, error } = await getClient().auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = data.user;
    isDemoMode = false;
    return currentUser;
  }

  async function signInWithGoogle() {
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await getClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo }
    });
    if (error) throw error;
  }

  async function changePassword(newPassword) {
    if (isDemoMode) return true;
    if (!newPassword || newPassword.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }
    const { error } = await getClient().auth.updateUser({ password: newPassword });
    if (error) throw error;
    return true;
  }

  async function checkSession() {
    const { data } = await getClient().auth.getSession();
    const user = data?.session?.user || null;
    if (user) {
      if (!isEmailAllowed(user.email)) {
        await getClient().auth.signOut();
        throw new Error("Access Denied: Account (" + user.email + ") is not whitelisted.");
      }
      currentUser = user;
      isDemoMode = false;
      return user;
    }
    return null;
  }

  async function signOut() {
    isDemoMode = false;
    currentUser = null;
    try {
      await getClient().auth.signOut();
    } catch (_) {}
  }

  function enterDemoMode() {
    if (!window.KX_CONFIG.ALLOW_DEMO_PREVIEW) {
      throw new Error("Demo preview is disabled in production.");
    }
    isDemoMode = true;
    currentUser = { email: window.KX_CONFIG.ALLOWED_EMAILS[0] || "demo@kxvault.local", demo: true };
    return currentUser;
  }

  function getUser() { return currentUser; }
  function isDemo() { return isDemoMode; }

  return {
    init,
    getClient,
    isEmailAllowed,
    resolveLoginEmail,
    signInWithCredentials,
    signInWithGoogle,
    changePassword,
    checkSession,
    signOut,
    enterDemoMode,
    getUser,
    isDemo
  };
})();
