// Shows a loading line or an error coming from the server.
export function Loading({ text = 'Loading…' }) {
  return <p className="loading">{text}</p>;
}

export function ErrorMessage({ error, onClose }) {
  if (!error) return null;
  const details = error.details ?? [];
  return (
    <div className="error" role="alert">
      <strong>{error.message}</strong>
      {details.length > 0 && (
        <ul>
          {details.map((d) => (
            <li key={`${d.field}-${d.message}`}>
              {d.field}: {d.message}
            </li>
          ))}
        </ul>
      )}
      {onClose && (
        <button type="button" className="link" onClick={onClose}>
          dismiss
        </button>
      )}
    </div>
  );
}
