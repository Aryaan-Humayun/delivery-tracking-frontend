import { useEffect, useState } from 'react';
import { listDrivers } from '../../api/drivers';
import { listOrders, updateOrderStatus } from '../../api/orders';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { socket } from '../../socket/socket';

const DRIVER_STATUS_DOT = {
  online: 'bg-green-500',
  offline: 'bg-gray-400',
  busy: 'bg-yellow-500',
};

export default function Dashboard() {
  const [drivers, setDrivers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [assigningOrder, setAssigningOrder] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [liveStatus, setLiveStatus] = useState({});
  const [liveLocation, setLiveLocation] = useState({});
  const { addToast } = useToast();

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [driversRes, ordersRes] = await Promise.all([listDrivers(), listOrders()]);
      setDrivers(driversRes.data.drivers);
      setOrders(ordersRes.data.orders);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the dashboard.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    function handleActiveDrivers(payload) {
      setLiveLocation((prev) => ({
        ...prev,
        [payload.driverId]: { latitude: payload.latitude, longitude: payload.longitude, timestamp: payload.timestamp },
      }));
    }

    function handleStatusUpdate(payload) {
      setLiveStatus((prev) => ({ ...prev, [payload.driverId]: payload.status }));
    }

    function handleNotification(payload) {
      if (payload.status === 'delivered') {
        addToast(payload.message);
      }
    }

    socket.on('active:drivers', handleActiveDrivers);
    socket.on('status:update', handleStatusUpdate);
    socket.on('notification', handleNotification);

    return () => {
      socket.off('active:drivers', handleActiveDrivers);
      socket.off('status:update', handleStatusUpdate);
      socket.off('notification', handleNotification);
    };
  }, [addToast]);

  function driverName(driverId) {
    if (!driverId) return 'Unassigned';
    const driver = drivers.find((d) => d.id === driverId);
    return driver ? driver.name : `Driver #${driverId}`;
  }

  function openAssignModal(order) {
    setAssigningOrder(order);
    setSelectedDriverId('');
    setAssignError('');
  }

  function closeAssignModal() {
    setAssigningOrder(null);
    setSelectedDriverId('');
    setAssignError('');
  }

  async function confirmAssign() {
    if (!selectedDriverId) {
      setAssignError('Please select a driver.');
      return;
    }
    setAssigning(true);
    setAssignError('');
    try {
      await updateOrderStatus(assigningOrder.id, { status: 'assigned', driverId: Number(selectedDriverId) });
      closeAssignModal();
      await load();
    } catch (err) {
      setAssignError(getErrorMessage(err, 'Could not assign this driver.'));
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl p-8">
      <h1 className="text-2xl font-semibold text-gray-900">Dispatcher Dashboard</h1>

      {loading && <Spinner label="Loading dashboard..." />}
      {!loading && error && <div className="mt-4"><ErrorBanner message={error} /></div>}

      {!loading && !error && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section>
            <h2 className="text-lg font-medium text-gray-900">Active Drivers</h2>
            <div className="mt-3 space-y-2">
              {drivers.length === 0 && (
                <p className="rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                  No active drivers.
                </p>
              )}
              {drivers.map((driver) => {
                const status = liveStatus[driver.id] ?? driver.status;
                const location = liveLocation[driver.id];
                return (
                  <div
                    key={driver.id}
                    className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">{driver.name}</p>
                      <p className="text-xs text-gray-500 capitalize">{driver.vehicleType}</p>
                      {location && (
                        <p className="mt-0.5 text-xs text-gray-400">
                          Last seen: {location.latitude.toFixed(3)}, {location.longitude.toFixed(3)} at{' '}
                          {new Date(location.timestamp).toLocaleTimeString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${DRIVER_STATUS_DOT[status] ?? 'bg-gray-400'}`} />
                      <span className="text-xs capitalize text-gray-600">{status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-medium text-gray-900">All Orders</h2>
            <div className="mt-3 space-y-2">
              {orders.length === 0 && (
                <p className="rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                  No orders yet.
                </p>
              )}
              {orders.map((order) => (
                <div key={order.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900">Order #{order.id}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <dl className="mt-2 space-y-1 text-sm text-gray-600">
                    <div className="flex gap-2">
                      <dt className="font-medium text-gray-500">Customer:</dt>
                      <dd>Customer #{order.customerId}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-medium text-gray-500">Driver:</dt>
                      <dd>{driverName(order.driverId)}</dd>
                    </div>
                  </dl>

                  {order.status === 'created' && (
                    <button
                      type="button"
                      onClick={() => openAssignModal(order)}
                      className="mt-3 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      Assign Driver
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {assigningOrder && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900">Assign Driver to Order #{assigningOrder.id}</h3>

            <label htmlFor="driver-select" className="mt-4 block text-sm font-medium text-gray-700">
              Driver
            </label>
            <select
              id="driver-select"
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Select a driver...</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.name} ({driver.vehicleType}, {liveStatus[driver.id] ?? driver.status})
                </option>
              ))}
            </select>

            {assignError && (
              <div className="mt-3">
                <ErrorBanner message={assignError} />
              </div>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeAssignModal}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={assigning}
                onClick={confirmAssign}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {assigning ? 'Assigning...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
