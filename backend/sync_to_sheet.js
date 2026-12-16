const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GOOGLE_SHEET_WEBAPP_URL = process.env.GOOGLE_SHEET_WEBAPP_URL;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
    process.exit(1);
}

if (!GOOGLE_SHEET_WEBAPP_URL) {
    console.error('❌ Missing GOOGLE_SHEET_WEBAPP_URL in .env');
    console.log('👉 Please add your Google Apps Script Web App URL to backend/.env:');
    console.log('   GOOGLE_SHEET_WEBAPP_URL=https://script.google.com/macros/s/.../exec');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function pushAllToSheet() {
    console.log('🚀 Starting full sync of database loans to Google Sheet...');
    
    let allLoans = [];
    let from = 0;
    const step = 999;
    let hasMore = true;

    try {
        while (hasMore) {
            const { data, error } = await supabase
                .from('loans')
                .select('*, members(member_no)')
                .order('id', { ascending: true })
                .range(from, from + step);

            if (error) throw error;

            if (data && data.length > 0) {
                const formatted = data.map(l => ({
                    ...l,
                    member_no: l.members?.member_no || (l.member_id ? `MB-${l.member_id}` : '')
                }));
                allLoans = allLoans.concat(formatted);
                from += data.length;
                console.log(`📥 Fetched ${allLoans.length} loans from Supabase...`);
                if (data.length <= step) hasMore = false;
            } else {
                hasMore = false;
            }
        }

        console.log(`📤 Sending ${allLoans.length} total loans to Google Sheet Webhook...`);
        const response = await axios.post(GOOGLE_SHEET_WEBAPP_URL, {
            action: 'sync_batch',
            loans: allLoans
        }, { timeout: 60000 });

        console.log('✅ Google Sheet Response:', response.data);
        console.log('🎉 Full database sync completed successfully!');
    } catch (err) {
        console.error('❌ Sync failed:', err.response?.data || err.message);
    }
}

pushAllToSheet();
