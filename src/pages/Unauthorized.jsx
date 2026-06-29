export default function Unauthorized() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-gray-900">Unauthorized</h1>
        <p className="mt-2 text-gray-600">You don't have access to this page.</p>
      </div>
    </div>
  );
}
