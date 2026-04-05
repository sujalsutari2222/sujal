import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: profile } = await supabaseClient
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || !profile.is_active) {
      return new Response(
        JSON.stringify({ error: 'Forbidden' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const url = new URL(req.url);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const recordId = pathParts[pathParts.length - 1];
    const searchParams = url.searchParams;
    const action = searchParams.get('action');

    if (req.method === 'GET') {
      if (action === 'updates') {
        const { data, error } = await supabaseClient
          .from('criminal_record_updates')
          .select(`
            *,
            criminal_record:criminal_records(criminal_number, full_name),
            requested_by_user:user_profiles!criminal_record_updates_requested_by_fkey(full_name, badge_number),
            reviewed_by_user:user_profiles!criminal_record_updates_reviewed_by_fkey(full_name, badge_number)
          `)
          .order('created_at', { ascending: false });

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        return new Response(
          JSON.stringify(data),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (recordId && recordId !== 'criminal-records-api') {
        const { data, error } = await supabaseClient
          .from('criminal_records')
          .select(`
            *,
            created_by_user:user_profiles!criminal_records_created_by_fkey(id, full_name, badge_number)
          `)
          .eq('id', recordId)
          .maybeSingle();

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        return new Response(
          JSON.stringify(data),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      } else {
        let query = supabaseClient
          .from('criminal_records')
          .select(`
            *,
            created_by_user:user_profiles!criminal_records_created_by_fkey(id, full_name, badge_number)
          `, { count: 'exact' })
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (searchParams.get('search')) {
          const search = searchParams.get('search');
          query = query.or(`criminal_number.ilike.%${search}%,full_name.ilike.%${search}%`);
        }

        const { data, error, count } = await query;

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        return new Response(
          JSON.stringify({ data, count }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    if (req.method === 'POST') {
      if (profile.role !== 'officer' && profile.role !== 'admin') {
        return new Response(
          JSON.stringify({ error: 'Forbidden - Officer or Admin access required' }),
          {
            status: 403,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const body = await req.json();

      if (action === 'request-update') {
        const { data, error } = await supabaseClient
          .from('criminal_record_updates')
          .insert({
            criminal_record_id: body.criminal_record_id,
            requested_by: user.id,
            requested_changes: body.changes,
            status: 'pending',
          })
          .select()
          .single();

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        await supabaseClient
          .from('audit_logs')
          .insert({
            user_id: user.id,
            action: 'REQUEST_CRIMINAL_RECORD_UPDATE',
            resource_type: 'criminal_record_updates',
            resource_id: data.id,
            details: { criminal_record_id: body.criminal_record_id },
          });

        return new Response(
          JSON.stringify(data),
          {
            status: 201,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (action === 'approve-update') {
        if (profile.role !== 'admin') {
          return new Response(
            JSON.stringify({ error: 'Forbidden - Admin access required' }),
            {
              status: 403,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { data: updateRequest } = await supabaseClient
          .from('criminal_record_updates')
          .select('*')
          .eq('id', body.update_id)
          .maybeSingle();

        if (!updateRequest) {
          return new Response(
            JSON.stringify({ error: 'Update request not found' }),
            {
              status: 404,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { data: record } = await supabaseClient
          .from('criminal_records')
          .select('*')
          .eq('id', updateRequest.criminal_record_id)
          .single();

        const updatedData = { ...record, ...updateRequest.requested_changes, version: record.version + 1 };

        await supabaseClient
          .from('criminal_records')
          .update(updatedData)
          .eq('id', updateRequest.criminal_record_id);

        const { data, error } = await supabaseClient
          .from('criminal_record_updates')
          .update({
            status: 'approved',
            reviewed_by: user.id,
            review_notes: body.review_notes,
          })
          .eq('id', body.update_id)
          .select()
          .single();

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        await supabaseClient
          .from('audit_logs')
          .insert({
            user_id: user.id,
            action: 'APPROVE_CRIMINAL_RECORD_UPDATE',
            resource_type: 'criminal_record_updates',
            resource_id: data.id,
            details: { criminal_record_id: updateRequest.criminal_record_id },
          });

        return new Response(
          JSON.stringify(data),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (action === 'reject-update') {
        if (profile.role !== 'admin') {
          return new Response(
            JSON.stringify({ error: 'Forbidden - Admin access required' }),
            {
              status: 403,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const { data, error } = await supabaseClient
          .from('criminal_record_updates')
          .update({
            status: 'rejected',
            reviewed_by: user.id,
            review_notes: body.review_notes,
          })
          .eq('id', body.update_id)
          .select()
          .single();

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        await supabaseClient
          .from('audit_logs')
          .insert({
            user_id: user.id,
            action: 'REJECT_CRIMINAL_RECORD_UPDATE',
            resource_type: 'criminal_record_updates',
            resource_id: data.id,
          });

        return new Response(
          JSON.stringify(data),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      const { data: criminalNumber } = await supabaseAdmin.rpc('generate_criminal_number');

      const { data, error } = await supabaseClient
        .from('criminal_records')
        .insert({
          criminal_number: criminalNumber,
          full_name: body.full_name,
          aliases: body.aliases,
          date_of_birth: body.date_of_birth,
          gender: body.gender,
          address: body.address,
          identification_marks: body.identification_marks,
          photo_url: body.photo_url,
          fingerprint_data: body.fingerprint_data,
          criminal_history: body.criminal_history || [],
          created_by: user.id,
        })
        .select()
        .single();

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      await supabaseClient
        .from('audit_logs')
        .insert({
          user_id: user.id,
          action: 'CREATE_CRIMINAL_RECORD',
          resource_type: 'criminal_records',
          resource_id: data.id,
          details: { criminal_number: criminalNumber },
        });

      return new Response(
        JSON.stringify(data),
        {
          status: 201,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});