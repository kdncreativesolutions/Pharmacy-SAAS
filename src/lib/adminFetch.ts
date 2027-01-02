/**
 * Wrapper around fetch for authenticated Admin Panel API requests.
 * Redirects straight to /admin/login?reason=timeout if the 20-min session expired (401).
 */
export async function adminFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status === 401 && typeof window !== "undefined") {
    window.location.href = "/admin/login?reason=timeout";
  }
  return res;
}
