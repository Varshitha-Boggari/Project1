/**
 * One-time script to create an admin account in Supabase
 * Run: npx tsx src/scripts/create-admin.ts
 * Delete this file after use.
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function createAdmin() {
  const email = 'admin@farm2home.com';
  const password = 'admin@farm2home@chetan';

  console.log('🔧 Creating admin account...');

  // Step 1: Create user in Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // Auto-confirm email
  });

  if (authError) {
    // Check if user already exists
    if (authError.message.includes('already been registered') || authError.message.includes('already exists')) {
      console.log('⚠️  User already exists. Fetching and promoting to admin...');
      
      // Find existing user
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id, email, role')
        .eq('email', email)
        .single();

      if (existingUser) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ role: 'admin', is_verified: true, is_active: true })
          .eq('id', existingUser.id);

        if (updateError) {
          console.error('❌ Failed to update role:', updateError.message);
          process.exit(1);
        }

        console.log('✅ Existing user promoted to admin!');
        console.log(`   Email: ${email}`);
        console.log(`   ID: ${existingUser.id}`);
        process.exit(0);
      } else {
        console.error('❌ User exists in auth but not in profiles table');
        process.exit(1);
      }
    }

    console.error('❌ Failed to create user:', authError.message);
    process.exit(1);
  }

  const userId = authData.user.id;
  console.log(`✅ Auth user created: ${userId}`);

  // Step 2: Wait for the trigger to create the profile, then update role
  // The handle_new_user() trigger auto-creates a profile row
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Step 3: Update profile to admin role
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      role: 'admin',
      username: 'Admin',
      is_verified: true,
      is_active: true,
    })
    .eq('id', userId);

  if (profileError) {
    console.error('❌ Failed to set admin role:', profileError.message);
    // Try upsert as fallback
    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email,
        role: 'admin',
        username: 'Admin',
        is_verified: true,
        is_active: true,
      });

    if (upsertError) {
      console.error('❌ Upsert also failed:', upsertError.message);
      process.exit(1);
    }
  }

  console.log('');
  console.log('========================================');
  console.log('✅ Admin account created successfully!');
  console.log('========================================');
  console.log(`   Email:    ${email}`);
  console.log(`   Password: ${password}`);
  console.log(`   Role:     admin`);
  console.log(`   User ID:  ${userId}`);
  console.log('');
  console.log('You can now login at /auth and access /admin/dashboard');
  console.log('');

  process.exit(0);
}

createAdmin().catch((err) => {
  console.error('❌ Unexpected error:', err);
  process.exit(1);
});
