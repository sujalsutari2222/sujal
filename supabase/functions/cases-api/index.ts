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
    const caseId = pathParts[pathParts.length - 1];
    const searchParams = url.searchParams;
    const action = searchParams.get('action');

    if (req.method === 'GET') {
      if (action === 'notes' && caseId) {
        const { data, error } = await supabaseClient
          .from('case_notes')
          .select(`
            *,
            created_by_user:user_profiles!case_notes_created_by_fkey(id, full_name, badge_number)
          `)
          .eq('case_id', caseId)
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

      if (caseId && caseId !== 'cases-api') {
        const { data, error } = await supabaseClient
          .from('cases')
          .select(`
            *,
            fir:firs(id, fir_number, complainant_name),
            assigned_officer:user_profiles!cases_assigned_officer_id_fkey(id, full_name, badge_number),
            created_by_user:user_profiles!cases_created_by_fkey(id, full_name, badge_number)
          `)
          .eq('id', caseId)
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
          .from('cases')
          .select(`
            *,
            fir:firs(id, fir_number, complainant_name),
            assigned_officer:user_profiles!cases_assigned_officer_id_fkey(id, full_name, badge_number),
            created_by_user:user_profiles!cases_created_by_fkey(id, full_name, badge_number)
          `, { count: 'exact' })
          .order('created_at', { ascending: false });

        if (searchParams.get('status')) {
          query = query.eq('status', searchParams.get('status'));
        }

        if (searchParams.get('priority')) {
          query = query.eq('priority', searchParams.get('priority'));
        }

        if (searchParams.get('search')) {
          const search = searchParams.get('search');
          query = query.or(`case_number.ilike.%${search}%,title.ilike.%${search}%`);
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

      if (action === 'add-note') {
        const { data, error } = await supabaseClient
          .from('case_notes')
          .insert({
            case_id: body.case_id,
            note: body.note,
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
            action: 'ADD_CASE_NOTE',
            resource_type: 'case_notes',
            resource_id: data.id,
            details: { case_id: body.case_id },
          });

        return new Response(
          JSON.stringify(data),
          {
            status: 201,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      const { data: caseNumber } = await supabaseAdmin.rpc('generate_case_number');

      const { data, error } = await supabaseClient
        .from('cases')
        .insert({
          case_number: caseNumber,
          fir_id: body.fir_id,
          title: body.title,
          description: body.description,
          status: 'open',
          assigned_officer_id: body.assigned_officer_id,
          priority: body.priority || 'medium',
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
          action: 'CREATE_CASE',
          resource_type: 'cases',
          resource_id: data.id,
          details: { case_number: caseNumber },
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

      const updateData: any = {
        title: body.title,
        description: body.description,
        status: body.status,
        assigned_officer_id: body.assigned_officer_id,
        priority: body.priority,
      };

      if (body.status === 'closed') {
        updateData.closed_at = new Date().toISOString();
      }

      const { data, error } = await supabaseClient
        .from('cases')
        .update(updateData)
        .eq('id', caseId)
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
          action: 'UPDATE_CASE',
          resource_type: 'cases',
          resource_id: caseId,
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