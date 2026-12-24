import { DashboardPanel } from "./DashboardPanel";
export function AuditLogs() { return <DashboardPanel title="Audit logs" action="View log"><div className="audit"><span>16:53</span><p><b>Admin demo</b> reviewed restaurant onboarding metadata.</p></div><div className="audit"><span>16:47</span><p><b>System</b> recorded an order transition event.</p></div></DashboardPanel>; }
