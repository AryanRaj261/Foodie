import { DashboardPanel } from "./DashboardPanel";
export function SystemHealth() { return <DashboardPanel title="System health"><div className="health-grid"><span><i/> API <b>Operational</b></span><span><i/> Queue <b>Mock mode</b></span><span><i/> AI service <b>Available</b></span></div></DashboardPanel>; }
