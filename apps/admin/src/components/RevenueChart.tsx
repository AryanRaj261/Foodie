import { DashboardPanel } from "./DashboardPanel";
export function RevenueChart() { return <DashboardPanel title="Revenue" action="This week"><div className="bar-chart">{[45,62,48,76,58,91,84].map((height,index)=><i key={index} style={{ height: `${height}%` }}><span>₹{height}k</span></i>)}</div></DashboardPanel>; }
