import { useId } from 'react';

/** <Field label="Email" type="email" value={v} onChange={...} />
 *  <Field as="select" label="Role">...options</Field>  <Field as="textarea" rows={4} /> */
export default function Field({ label, as: Tag = 'input', hint, error, children, ...props }) {
  const id = useId();
  return (
    <div className="field">
      {label && <label htmlFor={id}>{label}</label>}
      <Tag id={id} {...props}>{children}</Tag>
      {hint && <small>{hint}</small>}
      {error && <small className="err">{error}</small>}
    </div>
  );
}
