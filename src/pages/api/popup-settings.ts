import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../utils/supabase';
import { genericApiError, jsonResponse } from '../../utils/security';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('popup_settings')
      .select('*')
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('id', { ascending: false });

    if (error) {
      throw error;
    }

    return new Response(JSON.stringify(data || []), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300"
      }
    });
  } catch (err: any) {
    console.error("Failed to query popup settings:", err);
    return genericApiError();
  }
};
