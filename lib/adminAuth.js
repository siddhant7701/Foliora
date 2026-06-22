// Shared admin auth. Set ADMIN_TOKEN in the environment to enable the admin panel
// and protected endpoints. With no token set, admin access is denied by default.
export function isAdmin(req) {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return false;
  const header = req.headers.get("authorization") || "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  return bearer === token;
}

export function adminEnabled() {
  return Boolean(process.env.ADMIN_TOKEN);
}
