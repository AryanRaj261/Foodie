"use client";
import { useRef, type ReactNode } from "react";
export function SpotlightEffect({ children, className = "" }: { children: ReactNode; className?: string }) { const ref = useRef<HTMLDivElement>(null); return <div ref={ref} className={`motion-spotlight ${className}`} onPointerMove={event => { if (event.pointerType !== "mouse") return; const box = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--spot-x", `${event.clientX - box.left}px`); event.currentTarget.style.setProperty("--spot-y", `${event.clientY - box.top}px`); }}>{children}</div>; }
