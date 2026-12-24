import { DashboardPanel } from "./DashboardPanel";
export function UserManagementTable() { return <DashboardPanel title="Customer management" action="Export"><Table rows={[["Aryan Raj", "Customer", "Active"], ["Maya Shah", "Customer", "Active"], ["Karan Bose", "Customer", "Review"]]}/></DashboardPanel>; }
function Table({ rows }: { rows: string[][] }) { return <table><thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead><tbody>{rows.map(row=><tr key={row[0]}>{row.map(cell=><td key={cell}>{cell}</td>)}</tr>)}</tbody></table>; }
