const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Use Admin client to bypass RLS for inserting
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function testInsert() {
    console.log("Fetching a project and an auditor...");

    // Get any active project
    const { data: projects } = await supabaseAdmin.from('projects').select('id').limit(1);
    const projectId = projects?.[0]?.id;

    // Get any auditor
    const { data: auditors } = await supabaseAdmin.from('profiles').select('id').eq('role', 'auditor').limit(1);
    const auditorId = auditors?.[0]?.id;

    // Get any editor (to be the granter)
    const { data: editors } = await supabaseAdmin.from('profiles').select('id').eq('role', 'editor').limit(1);
    const editorId = editors?.[0]?.id;

    if (!projectId || !auditorId || !editorId) {
        console.error("Missing required data mapped:", { projectId, auditorId, editorId });
        return;
    }

    console.log(`Attempting to insert permission: Project: ${projectId}, Auditor: ${auditorId}, Granter: ${editorId}`);

    const { error } = await supabaseAdmin.from('project_permissions').insert({
        project_id: projectId,
        user_id: auditorId,
        role: 'auditor',
        granted_by: editorId
    });

    if (error) {
        console.error("Insertion failed:", error);
    } else {
        console.log("Insertion successful!");

        // Clean up
        await supabaseAdmin.from('project_permissions').delete().eq('user_id', auditorId);
        console.log("Cleaned up test insertion.");
    }
}

testInsert();
