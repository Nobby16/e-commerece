export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="alert alert-error" role="alert">
      <strong>Error: </strong>{message}
      {onRetry && (
        <button onClick={onRetry} className="btn btn-sm btn-secondary" style={{ marginLeft: '1rem' }}>
          Retry
        </button>
      )}
    </div>
  );
}
