export default function Pager({ meta, page, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn ghost sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {meta.page} of {meta.pages}</span>
      <button className="btn ghost sm" disabled={page >= meta.pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}
