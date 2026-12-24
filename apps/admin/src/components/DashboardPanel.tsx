import type { ReactNode } from "react";
export function DashboardPanel({ title, action, children }: { title: string; action?: string; children: ReactNode }) { return <section className="dashboard-panel"><header><h2>{title}</h2>{action && <button>{action}</button>}</header>{children}</section>; }
