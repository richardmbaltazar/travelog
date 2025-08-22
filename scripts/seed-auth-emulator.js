// scripts/seed-auth-emulator.js

const EMAIL = process.env.E2E_EMAIL || 'test@login.dev';
const PASSWORD = process.env.E2E_PASSWORD || 'Password123';
const HOST = process.env.AUTH_EMULATOR_HOST || 'http://127.0.0.1:9099';
const URL = `${HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key`;

(async () => {
  try {
    const res = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: EMAIL,
        password: PASSWORD,
        returnSecureToken: true,
      }),
    });

    if (!res.ok) {
      // Try to parse Firebase-style error; fall back to text
      let msg;
      try {
        const data = await res.json();
        msg = data?.error?.message || JSON.stringify(data);
      } catch {
        msg = await res.text();
      }

      if (typeof msg === 'string' && msg.includes('EMAIL_EXISTS')) {
        console.log(`ℹ️  User already exists: ${EMAIL} (ok)`);
        process.exit(0);
      }
      throw new Error(msg);
    }

    console.log(`✅ Seeded auth user: ${EMAIL}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err?.message || err);
    process.exit(1);
  }
})();
