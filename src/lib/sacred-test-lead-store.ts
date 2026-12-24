import { cleanSacredName } from "./sacred-test-script-pdf";

/**
 * Isolated lead name store for The Sacred Test / Time to Flourish (/sacred-test).
 * Uses `member_progress` rows keyed by `"sacred-test-lead:<email>"` in Supabase
 * so it requires no schema changes, never touches `checkout_leads`, and cannot
 * collide with `/members` progress rows (which require a valid email login token).
 */

const LEAD_PREFIX = "sacred-test-lead:";
const MAX_MEMORY_ENTRIES = 2000;
const memoryLeadNames = new Map<string, string>();

export function sacredLeadKey(email: string): string {
  return `${LEAD_PREFIX}${email.trim().toLowerCase()}`;
}

function setMemoryLead(emailLower: string, name: string) {
  if (memoryLeadNames.size >= MAX_MEMORY_ENTRIES) memoryLeadNames.clear();
  memoryLeadNames.set(emailLower, name);
}

export function clearSacredLeadMemoryForTests() {
  memoryLeadNames.clear();
}

function hasSupabaseConfig(): boolean {
  return Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}

export async function saveSacredTestLead(rawEmail: string, rawName: string): Promise<{ ok: boolean; email: string; name: string }> {
  const emailLower = rawEmail.trim().toLowerCase();
  const cleanName = cleanSacredName(rawName);
  if (!emailLower || !cleanName) return { ok: false, email: emailLower, name: cleanName };

  setMemoryLead(emailLower, cleanName);

  if (hasSupabaseConfig()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const now = new Date().toISOString();
      const { error } = await supabaseAdmin.from("member_progress").upsert({
        email: sacredLeadKey(emailLower),
        data: { email: emailLower, first_name: cleanName, updated_at: now } as never,
        updated_at: now,
      });
      if (error) console.error("sacred-test-lead upsert failed", error.message);
    } catch (err) {
      console.error("sacred-test-lead upsert error", err);
    }
  }

  return { ok: true, email: emailLower, name: cleanName };
}

export async function findSacredTestLeadName(rawEmail: string | null | undefined): Promise<string> {
  if (typeof rawEmail !== "string") return "";
  const emailLower = rawEmail.trim().toLowerCase();
  if (!emailLower) return "";

  if (hasSupabaseConfig()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row, error } = await supabaseAdmin
        .from("member_progress")
        .select("data")
        .eq("email", sacredLeadKey(emailLower))
        .maybeSingle();
      if (error) console.error("sacred-test-lead lookup failed", error.message);
      const record = row?.data && typeof row.data === "object" && !Array.isArray(row.data)
        ? (row.data as Record<string, unknown>)
        : null;
      const fromDb = cleanSacredName(record?.["first_name"]);
      if (fromDb) return fromDb;
    } catch (err) {
      console.error("sacred-test-lead lookup error", err);
    }
  }

  return cleanSacredName(memoryLeadNames.get(emailLower));
}
