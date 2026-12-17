import { FLIGHT_CONTROLS } from "@/lib/flightControls";

export function FlightControls({ compact = false }: { compact?: boolean }) {
  const controls = compact ? FLIGHT_CONTROLS.filter(control => control.essential) : FLIGHT_CONTROLS;
  return (
    <ul className="divide-y divide-wf-hair">
      {controls.map(({ label, keys }) => (
        <li key={label} className="flex items-center justify-between gap-2 py-2 text-[15px] last:pb-0">
          <span>{label}</span>
          <span className="flex gap-1">
            {keys.map(key => <kbd key={key} className="wf-key">{key}</kbd>)}
          </span>
        </li>
      ))}
    </ul>
  );
}
