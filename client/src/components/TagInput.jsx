import { useState } from 'react';

/** A list of short choices (sizes, colours): type one and press Enter or comma, or tap a suggestion. */
export default function TagInput({ id, label, hint, values, suggestions = [], onChange }) {
  const [text, setText] = useState('');

  const add = (raw) => {
    const next = [...values];
    for (const part of raw.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (!next.some((v) => v.toLowerCase() === part.toLowerCase())) next.push(part);
    }
    if (next.length !== values.length) onChange(next.slice(0, 20));
    setText('');
  };

  const unused = suggestions.filter((s) => !values.includes(s));

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {values.length > 0 && (
        <div className="chips">
          {values.map((v) => (
            <button type="button" key={v} className="chip on" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
              {v} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input
          className="input"
          id={id}
          value={text}
          maxLength={60}
          placeholder={hint}
          style={{ flex: 1, minWidth: 0 }}
          onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault(); // don't save the whole product
              add(text);
            }
          }}
          onBlur={() => add(text)}
        />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => add(text)}>Add</button>
      </div>
      {unused.length > 0 && (
        <div className="chips">
          {unused.map((s) => (
            <button type="button" key={s} className="chip" onClick={() => onChange([...values, s].slice(0, 20))}>+ {s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
