import {DashboardPanel} from "./DashboardPanel";
export function InventoryManagement(){return <DashboardPanel title="Inventory" action="View stock"><ul className="list">{[["Brioche buns","76%"],["Chicken patties","31%"],["House sauce","18%"]].map(([item,level])=><li key={item}><b>{item}</b><span className={level==="18%"?"warning":""}>{level}</span></li>)}</ul></DashboardPanel>}
