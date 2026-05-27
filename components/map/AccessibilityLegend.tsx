"use client";

import { NODE_ICON_CONFIG, type NodeType } from "./mapIcons";

const VISIBLE_TYPES: NodeType[] = [
  "ENTRANCE",
  "BUILDING",
  "ELEVATOR",
  "RAMP",
  "ACCESSIBLE_BATHROOM",
  "QUIET_ZONE",
];

export default function AccessibilityLegend() {
  return (
    <aside
      aria-label="Leyenda del mapa"
      className="bg-white border border-[var(--ca-border)] rounded-lg p-3 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-[var(--ca-text)] mb-2">
        Referencias
      </h2>
      <ul className="flex flex-col gap-1.5" role="list">
        {VISIBLE_TYPES.map((type) => {
          const config = NODE_ICON_CONFIG[type];
          return (
            <li key={type} className="flex items-center gap-2 text-sm">
              <span
                className="campus-marker flex-shrink-0"
                style={{
                  background: config.color,
                  width: 28,
                  height: 28,
                  fontSize: "0.8rem",
                }}
                aria-hidden="true"
              >
                {config.emoji}
              </span>
              <span className="text-[var(--ca-text-muted)]">{config.label}</span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
