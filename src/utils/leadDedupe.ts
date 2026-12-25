import type { SupabaseClient } from '@supabase/supabase-js';

export const ALREADY_REGISTERED_MESSAGE =
  'Inquiry is already registered with this email or phone number. You can register again once your current inquiry is completed.';

export interface ActiveLeadMatch {
  id: number | string;
  status: string | null;
  phone: string | null;
  email: string | null;
  created_at: string | null;
}

/**
 * Checks whether an active (non-completed, non-deleted) lead already exists
 * for the given leadType matching either email (case-insensitive) or the last
 * 10 digits of phone. Uses parameterized queries (no raw .or() interpolation).
 */
export async function findActiveLeadByContact(
  supabase: SupabaseClient,
  params: {
    leadType: string;
    phone?: string | null;
    email?: string | null;
    excludeId?: number | string | null;
  }
): Promise<ActiveLeadMatch | null> {
  const { leadType, phone, email, excludeId } = params;
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  const phoneDigits = phone ? String(phone).replace(/\D/g, '') : '';
  const last10 = phoneDigits.length >= 10 ? phoneDigits.slice(-10) : '';

  const isRealEmail =
    cleanEmail.length > 3 &&
    cleanEmail.includes('@') &&
    cleanEmail !== 'n/a' &&
    !cleanEmail.endsWith('@example.com') &&
    !cleanEmail.endsWith('@dummy.com');

  const checkPhone = async (): Promise<ActiveLeadMatch | null> => {
    if (!last10) return null;
    let q = supabase
      .from('leads')
      .select('id, status, phone, email, created_at')
      .eq('lead_type', leadType)
      .neq('status', 'completed')
      .is('deleted_at', null)
      .ilike('phone', `%${last10}`)
      .order('created_at', { ascending: false })
      .limit(5);

    if (excludeId !== undefined && excludeId !== null && excludeId !== '') {
      q = q.neq('id', excludeId);
    }

    const { data, error } = await q;
    if (error || !data) return null;
    return (
      data.find((row: ActiveLeadMatch) => {
        const rowDigits = (row.phone || '').replace(/\D/g, '');
        return rowDigits.length >= 10 && rowDigits.slice(-10) === last10;
      }) || null
    );
  };

  const checkEmail = async (): Promise<ActiveLeadMatch | null> => {
    if (!isRealEmail) return null;
    let q = supabase
      .from('leads')
      .select('id, status, phone, email, created_at')
      .eq('lead_type', leadType)
      .neq('status', 'completed')
      .is('deleted_at', null)
      .ilike('email', cleanEmail)
      .order('created_at', { ascending: false })
      .limit(5);

    if (excludeId !== undefined && excludeId !== null && excludeId !== '') {
      q = q.neq('id', excludeId);
    }

    const { data, error } = await q;
    if (error || !data) return null;
    return (
      data.find(
        (row: ActiveLeadMatch) => (row.email || '').trim().toLowerCase() === cleanEmail
      ) || null
    );
  };

  const [phoneMatch, emailMatch] = await Promise.all([checkPhone(), checkEmail()]);
  return phoneMatch || emailMatch || null;
}
