export default function PageHead({ title, lead, children }) {
  return (
    <div className="page-head">
      <h2>{title}</h2>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </div>
  );
}
