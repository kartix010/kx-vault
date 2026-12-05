// ============================================================================
// KX VAULT — MODULAR CONFIGURATION (EDIT ONLY THIS FILE FOR ANY NEW CLIENT!)
// ============================================================================
window.KX_CONFIG = {
  // 1. Branding (Change in 1 line for Physics Sir or any other teacher!)
  APP_NAME: "KX Private Vault",
  APP_TAGLINE: "Encrypted Personal Cloud Gallery & Documents",
  OWNER_LABEL: "Kartik • KX Edge",

  // 2. Supabase Backend (Auth + PostgreSQL + Private Docs Bucket)
  SUPABASE_URL: "https://crmdeenfvlcszgbtrqik.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_4BTtoIZ2pS124VvCEnxvOg_nFe5iaE6",
  DOCS_BUCKET: "vault-docs",

  // 3. Cloudinary Media Cloud (Photos & HD Videos — Direct Unsigned Upload)
  CLOUDINARY_CLOUD_NAME: "zlf3lcb3",
  CLOUDINARY_UPLOAD_PRESET: "kx_vault_unsigned",
  CLOUDINARY_FOLDER: "kx_vault",

  // 4. Strict Access Whitelist (Add Sir's email & phone here anytime!)
  ALLOWED_EMAILS: [
    "kartix.edge@gmail.com",
    "kartik421kartik@gmail.com",
    // "sir.email@gmail.com"  <-- Uncomment & add Sir's email here!
  ],
  // Map 10-digit phone numbers to their authorized email for ₹0 Phone Login
  PHONE_LOGIN_MAP: {
    // "9876543210": "sir.email@gmail.com"
  },

  // 5. Storage Quota & Plans (Teacher-Friendly Pricing)
  DEFAULT_QUOTA_GB: 25,
  PLANS: [
    {
      id: "starter",
      name: "Starter Free",
      gb: 25,
      monthly: 0,
      yearly: 0,
      badge: "CURRENT PLAN",
      features: [
        "25 GB Effective Smart-HD Cloud",
        "Photos, Videos & Private PDFs",
        "Built-in Crop & Filter Photo Editor",
        "30-Day Trash Recovery & 1-Tap Share"
      ]
    },
    {
      id: "plus",
      name: "Plus Cloud",
      gb: 50,
      monthly: 99,
      yearly: 999,
      badge: "POPULAR",
      features: [
        "50 GB High-Speed Private Storage",
        "Original Uncompressed Raw Photos",
        "Full HD Video Streaming (Zero Lag)",
        "Priority Support & Custom Albums"
      ]
    },
    {
      id: "pro",
      name: "Pro Vault",
      gb: 100,
      monthly: 149,
      yearly: 1499,
      badge: "BEST VALUE",
      features: [
        "100 GB Dedicated Cloud Storage",
        "4K Video & Unlimited PDF Archive",
        "Multi-Device Instant Sync",
        "Zero Bandwidth / Download Limits"
      ]
    },
    {
      id: "max",
      name: "Max Archive",
      gb: 500,
      monthly: 499,
      yearly: 4999,
      badge: "HEAVY VIDEO",
      features: [
        "500 GB Enterprise Cloud Archive",
        "Lifetime Backup Peace of Mind",
        "Dedicated Personal Domain Option",
        "Direct WhatsApp Concierge Support"
      ]
    }
  ],

  // 6. Demo Preview Switch (Set to false before handing over to Sir!)
  ALLOW_DEMO_PREVIEW: true,
  UPGRADE_CONTACT_WHATSAPP: "919999999999" // Replace with your WhatsApp number for upgrade requests
};
