type Option = [string, string]
type Common = {name: string; legend: string; options: Option[]; hint?: string}

/** Tap one. */
export function Chips({name, legend, options, value, change}: Common & {value: string; change: (v: string) => void}) {
 return <fieldset><legend>{legend}</legend><div className="bf-chips">{options.map(([k, label]) => <label key={k}><input type="radio" name={name} value={k} required checked={value === k} onChange={() => change(k)}/><span>{label}</span></label>)}</div></fieldset>
}

/** Tap as many as you like. */
export function MultiChips({name, legend, options, hint, value, change}: Common & {value: string[]; change: (v: string[]) => void}) {
 return <fieldset><legend>{legend}</legend>{hint && <p className="bf-mute bf-hint">{hint}</p>}<div className="bf-chips">{options.map(([k, label]) => <label key={k}><input type="checkbox" name={name} value={k} checked={value.includes(k)} onChange={(e) => change(e.target.checked ? [...value, k] : value.filter((v) => v !== k))}/><span>{label}</span></label>)}</div></fieldset>
}
