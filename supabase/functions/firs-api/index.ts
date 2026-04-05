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
    const firId = pathParts[pathParts.length - 1];
    const searchParams = url.searchParams;

    if (req.method === 'GET') {
      if (firId && firId !== 'firs-api') {
        const { data, error } = await supabaseClient
          .from('firs')
          .select(`
            *,
            assigned_officer:user_profiles!firs_assigned_officer_id_fkey(id, full_name, badge_number),
            created_by_user:user_profiles!firs_created_by_fkey(id, full_name, badge_number)
          `)
          .eq('id', firId)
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
          .from('firs')
          .select(`
            *,
            assigned_officer:user_profiles!firs_assigned_officer_id_fkey(id, full_name, badge_number),
            created_by_user:user_profiles!firs_created_by_fkey(id, full_name, badge_number)
          `, { count: 'exact' })
          .order('created_at', { ascending: false });

        if (searchParams.get('status')) {
          query = query.eq('status', searchParams.get('status'));
        }

        if (searchParams.get('search')) {
          const search = searchParams.get('search');
          query = query.or(`fir_number.ilike.%${search}%,complainant_name.ilike.%${search}%`);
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

      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      const { data: firNumber } = await supabaseAdmin.rpc('generate_fir_number');

      const { data, error } = await supabaseClient
        .from('firs')
        .insert({
          fir_number: firNumber,
          complainant_name: body.complainant_name,
          complainant_contact: body.complainant_contact,
          complainant_address: body.complainant_address,
          incident_date: body.incident_date,
          incident_location: body.incident_location,
          incident_description: body.incident_description,
          assigned_officer_id: body.assigned_officer_id,
          status: 'registered',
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
          action: 'CREATE_FIR',
          resource_type: 'firs',
          resource_id: data.id,
          details: { fir_number: firNumber },
        });

      return new Response(
        JSON.stringify(data),
        {
          status: 201,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (req.method === 'PUT') {
      const body = await req.json();

      const { data, error } = await supabaseClient
        .from('firs')
        .update({
          complainant_name: body.complainant_name,
          complainant_contact: body.complainant_contact,
          complainant_address: body.complainant_address,
          incident_date: body.incident_date,
          incident_location: body.incident_location,
          incident_description: body.incident_description,
          assigned_officer_id: body.assigned_officer_id,
          status: body.status,
        })
        .eq('id', firId)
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
          action: 'UPDATE_FIR',
          resource_type: 'firs',
          resource_id: firId,
          details: { status: body.status },
        });

      return new Response(
        JSON.stringify(data),
        {
          status: 200,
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