import Link from "next/link";

type RoutePageProps = { eyebrow: string; title: string; description: string; primary?: { label: string; href: string } };

export function RoutePage({ eyebrow, title, description, primary = { label: "Browse Foodie", href: "/" } }: RoutePageProps) {
  return <main className="route-state route-page"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p><Link className="ink-button" href={primary.href}>{primary.label} <span>→</span></Link></main>;
}
