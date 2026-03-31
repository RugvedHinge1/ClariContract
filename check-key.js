// Quick script to check which Supabase key you're using
// Run: node check-key.js

require('dotenv').config();

const key = process.env.SUPABASE_KEY;

if (!key) {
  console.log("❌ No SUPABASE_KEY found in .env file!");
  console.log("\n📝 Create a .env file in the backend folder with:");
  console.log("SUPABASE_KEY=your_service_role_key_here");
  process.exit(1);
}

// Decode the JWT (it's base64 encoded)
try {
  const parts = key.split('.');
  if (parts.length !== 3) {
    console.log("❌ Invalid JWT format");
    process.exit(1);
  }

  const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
  
  console.log("\n🔍 Your Supabase Key Info:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`Role: ${payload.role}`);
  console.log(`Issuer: ${payload.iss}`);
  console.log(`Reference: ${payload.ref || 'N/A'}`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  if (payload.role === 'service_role') {
    console.log("✅ CORRECT! You're using the service_role key");
    console.log("   This key bypasses RLS policies.\n");
    console.log("⚠️  If you're still getting RLS errors, run this SQL:");
    console.log("   fix-rls-policies.sql in Supabase SQL Editor\n");
  } else if (payload.role === 'anon') {
    console.log("❌ WRONG KEY! You're using the anon key");
    console.log("   This key is subject to RLS policies.\n");
    console.log("📝 Fix:");
    console.log("   1. Go to Supabase Dashboard → Settings → API");
    console.log("   2. Copy the 'service_role' key (NOT anon key)");
    console.log("   3. Update backend/.env with the service_role key");
    console.log("   4. Restart backend: npm start\n");
  } else {
    console.log(`⚠️  Unknown role: ${payload.role}`);
  }

} catch (error) {
  console.log("❌ Error decoding key:", error.message);
  console.log("   Make sure your SUPABASE_KEY is valid");
}

