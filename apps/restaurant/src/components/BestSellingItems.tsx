import {DashboardPanel} from "./DashboardPanel";
export function BestSellingItems(){return <DashboardPanel title="Best sellers" action="This month"><ol className="list">{[["Smoky chicken burger","428 sold"],["Butter paneer bowl","391 sold"],["Truffle fries","335 sold"]].map(([name,meta])=><li key={name}><b>{name}</b><span>{meta}</span></li>)}</ol></DashboardPanel>}
