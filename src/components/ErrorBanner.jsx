export function ErrorBanner({ message }) {
  if (!message) return null;

  return (
    <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </div>
  );
}

export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.request) return 'Could not reach the server. Please check your connection and try again.';
  return fallback;
}
