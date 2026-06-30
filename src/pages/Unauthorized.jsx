export default function Unauthorized() {
  return (
    <div className="flex h-screen items-center justify-center bg-bg">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-fg">Unauthorized</h1>
        <p className="mt-2 text-muted">You don't have access to this page.</p>
      </div>
    </div>
  );
}
