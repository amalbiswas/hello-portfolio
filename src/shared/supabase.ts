/** Both values are meant to be public. What they can reach is decided by the database's own rules, in each demo's schema.sql. */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://twvjvmhzeozsgqynxabp.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_2VlfJeEOvGguuScfrRVB6g_owIFhxdE";

/** Calls a database function. Throws when the database can't be reached or refuses. */
export async function callDatabase(name: string, args: Record<string, unknown>, timeout = 10_000): Promise<unknown> {
  const response = await fetch(`${URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`${name} failed with ${response.status}`);
  return response.json();
}
