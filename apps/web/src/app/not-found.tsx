import Link from "next/link";

export default function NotFound() {
  return <main className="route-state"><p className="eyebrow">404</p><h1>That table doesn’t exist.</h1><p>Let’s get you back to something delicious.</p><Link className="ink-button" href="/">Return home <span>→</span></Link></main>;
}
