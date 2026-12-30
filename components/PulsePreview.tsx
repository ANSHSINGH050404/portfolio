"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./PulsePreview.module.css";

const history = [12, 14, 10, 8, 13, 18, 10, 14, 35, 48, 39, 32, 18, 16, 21, 12, 16, 19, 24, 21, 32, 68, 84, 71, 49, 42, 30, 26, 28, 42, 52, 59, 46, 40, 34, 30, 24, 21, 18, 19, 15, 17, 21, 25, 32, 52, 70, 63, 76, 57, 46, 42];
const processes = [
  { pid: 2160, cpu: 24.3, rss: 384, command: "clang" },
  { pid: 1904, cpu: 11.1, rss: 932, command: "firefox" },
  { pid: 2201, cpu: 3.5, rss: 126, command: "node" },
  { pid: 1053, cpu: 0.8, rss: 52, command: "foot" },
];
const columns = ["pid", "cpu", "rss"] as const;
type Column = (typeof columns)[number];

export function PulsePreview() {
  const root = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (!motion.matches && !document.hidden && root.current && root.current.getBoundingClientRect().bottom > 0 && root.current.getBoundingClientRect().top < innerHeight) setTick(v => v + 1);
    }, 750);
    return () => clearInterval(timer);
  }, []);
  const [sort, setSort] = useState<Column>("cpu");
  const rows = [...processes].sort((a, b) =>
    sort === "pid" ? a.pid - b.pid : b[sort] - a[sort],
  );

  return (
    <div ref={root} className={styles.terminal}>
      <div className={styles.title}>
        <strong><span aria-hidden>◆</span> PULSE</strong>
        <span>Sample data</span>
      </div>
      <div className={styles.reading}>CPU history <span>42%</span></div>
      <div className={styles.chart} aria-hidden>
        {history.map((_, i) => <span key={i} style={{ height: `${history[(i + tick) % history.length]}%` }} />)}
      </div>
      <table aria-label="Sample processes. Select a column to sort.">
        <thead>
          <tr>
            {columns.map((key) => (
              <th key={key} scope="col" aria-sort={
                key !== sort ? undefined : sort === "pid" ? "ascending" : "descending"
              }>
                <button type="button" onClick={() => setSort(key)}>
                  {key.toUpperCase()} <span aria-hidden>{key !== sort ? "↕" : key === "pid" ? "↑" : "↓"}</span>
                </button>
              </th>
            ))}
            <th scope="col">Command</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.pid}>
              <td>{row.pid}</td>
              <td>{row.cpu}%</td>
              <td>{row.rss} MiB</td>
              <td>{row.command}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
