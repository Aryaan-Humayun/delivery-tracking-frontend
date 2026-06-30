import { ConnectionBanner } from './ConnectionBanner';
import { Sidebar } from './Sidebar';

export function Layout({ children }) {
  return (
    <div className="min-h-screen bg-bg">
      <Sidebar />
      <div className="ml-60 flex min-h-screen flex-col">
        <ConnectionBanner />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
