const DEMO_ADMIN_SESSION_KEY = "barberflow_demo_admin";

export function startDemoAdminSession(): void {
  sessionStorage.setItem(DEMO_ADMIN_SESSION_KEY, "true");
}

export function isDemoAdminSession(): boolean {
  return import.meta.env.DEV && sessionStorage.getItem(DEMO_ADMIN_SESSION_KEY) === "true";
}

export function clearDemoAdminSession(): void {
  sessionStorage.removeItem(DEMO_ADMIN_SESSION_KEY);
}
