export default function LoadingSpinner({ size = 'md', text = '' }) {
  return (
    <div className="loading-center" role="status" aria-label={text || 'Loading'}>
      <div>
        <div className={`spinner${size === 'sm' ? ' spinner-sm' : ''}`} />
        {text && <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)', textAlign: 'center', fontSize: '.9rem' }}>{text}</p>}
      </div>
    </div>
  );
}
