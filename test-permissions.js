const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPermissions() {
    console.log("Fetching project_permissions...");
    const { data: permissions, error: permError } = await supabase
        .from('project_permissions')
        .select('*');

    if (permError) {
        console.error("Error fetching project permissions:", permError);
        return;
    }

    console.log("Permissions Data:", permissions);

    console.log("Fetching users and roles...");
    const { data: users, error: userError } = await supabase
        .from('profiles')
        .select('id, full_name, email, role');

    if (userError) {
        console.error("Error fetching users:", userError);
        return;
    }

    console.log("User Data:");
    users.filter(u => u.role === 'auditor').forEach(u => console.log(u));
}

checkPermissions();
