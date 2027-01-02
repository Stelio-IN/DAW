import PropTypes from "prop-types";

// Estado de carregamento ou de erro comum às páginas de jibbitz.
export default function JibbitzFeedback({ loading, error, onRetry }) {
  if (error) return <div className="jibbitz-feedback">
    <p className="orders-feedback orders-feedback-error" role="alert">{error}</p>
    <button type="button" onClick={onRetry}>Tentar novamente</button>
  </div>;
  return loading ? <p className="loading" role="status">A carregar...</p> : null;
}

JibbitzFeedback.propTypes = {
  loading: PropTypes.bool, error: PropTypes.string, onRetry: PropTypes.func.isRequired,
};
