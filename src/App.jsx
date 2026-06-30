import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import PendingApproval from './pages/auth/PendingApproval';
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
      <Route path="/register" element={<Register />} />
      <Route path="/pending-approval" element={<PendingApproval />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route
        path="/customer/*"
        element={
          <ProtectedRoute role="customer">
            <Layout>
              <Routes>
                <Route path="orders" element={<CustomerOrders />} />
                <Route path="create" element={<CreateOrder />} />
                <Route path="track/:orderId" element={<TrackOrder />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/*"
        element={
          <ProtectedRoute role="driver">
            <Layout>
              <Routes>
                <Route path="orders" element={<DriverOrders />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dispatcher/*"
        element={
          <ProtectedRoute role="dispatcher">
            <Layout>
              <Routes>
                <Route path="dashboard" element={<Dashboard />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
