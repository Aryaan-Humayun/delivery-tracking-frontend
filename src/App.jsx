import { Navigate, Route, Routes } from 'react-router-dom';
import { ConnectionBanner } from './components/ConnectionBanner';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import Login from './pages/auth/Login';
import Unauthorized from './pages/Unauthorized';
import CustomerOrders from './pages/customer/CustomerOrders';
import CreateOrder from './pages/customer/CreateOrder';
import TrackOrder from './pages/customer/TrackOrder';
import DriverOrders from './pages/driver/DriverOrders';
import Dashboard from './pages/dispatcher/Dashboard';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route
        path="/customer/*"
        element={
          <ProtectedRoute role="customer">
            <div className="min-h-screen bg-gray-50">
              <Navbar />
              <ConnectionBanner />
              <Routes>
                <Route path="orders" element={<CustomerOrders />} />
                <Route path="create" element={<CreateOrder />} />
                <Route path="track/:orderId" element={<TrackOrder />} />
              </Routes>
            </div>
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/*"
        element={
          <ProtectedRoute role="driver">
            <div className="min-h-screen bg-gray-50">
              <Navbar />
              <ConnectionBanner />
              <Routes>
                <Route path="orders" element={<DriverOrders />} />
              </Routes>
            </div>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dispatcher/*"
        element={
          <ProtectedRoute role="dispatcher">
            <div className="min-h-screen bg-gray-50">
              <Navbar />
              <ConnectionBanner />
              <Routes>
                <Route path="dashboard" element={<Dashboard />} />
              </Routes>
            </div>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
