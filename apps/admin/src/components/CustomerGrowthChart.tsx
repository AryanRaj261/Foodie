import { DashboardPanel } from "./DashboardPanel";
export function CustomerGrowthChart() { return <DashboardPanel title="Customer growth"><div className="line-chart"><svg viewBox="0 0 300 100" role="img" aria-label="Customer growth line chart"><path d="M0 85 C30 65 48 76 72 57 S112 70 139 43 S191 56 218 26 S265 43 300 9"/></svg><span>+2,846 new customers this week</span></div></DashboardPanel>; }
