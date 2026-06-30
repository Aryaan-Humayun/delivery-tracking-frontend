import { useEffect, useState } from 'react';
import { listDrivers } from '../../api/drivers';
import { approveDriver, listPendingDrivers, rejectDriver } from '../../api/dispatcher';
import { listOrders, updateOrderStatus } from '../../api/orders';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';
import { BoxIcon, PersonIcon } from '../../components/Icons';
import { Spinner } from '../../components/Spinner';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { socket } from '../../socket/socket';

const DRIVER_STATUS_DOT = {
  online: 'bg-success',
  offline: 'bg-gray-500',
  busy: 'bg-warning',
};

const SELECT_CLASSES =
  'mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent';

export default function Dashboard() {
  const [drivers, setDrivers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pendingDrivers, setPendingDrivers] = useState([]);
  const [pendingActionId, setPendingActionId] = useState(null);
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
      const [driversRes, ordersRes, pendingRes] = await Promise.all([
        listDrivers(),
        listOrders(),
        listPendingDrivers(),
      ]);
      setDrivers(driversRes.data.drivers);
      setOrders(ordersRes.data.orders);
      setPendingDrivers(pendingRes.data.drivers);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the dashboard.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(driverId) {
    setPendingActionId(driverId);
    try {
      await approveDriver(driverId);
      setPendingDrivers((prev) => prev.filter((d) => d.id !== driverId));
      addToast('Driver approved.', 'success');
      load();
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not approve this driver.'), 'error');
    } finally {
      setPendingActionId(null);
    }
  }

  async function handleReject(driverId) {
    setPendingActionId(driverId);
    try {
      await rejectDriver(driverId);
      setPendingDrivers((prev) => prev.filter((d) => d.id !== driverId));
      addToast('Driver application rejected.', 'info');
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not reject this driver.'), 'error');
    } finally {
      setPendingActionId(null);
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
        addToast(payload.message, 'success');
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
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-fg">Dispatcher Dashboard</h1>

      {loading && <Spinner label="Loading dashboard..." />}
      {!loading && error && <div className="mt-4"><ErrorBanner message={error} /></div>}

      {!loading && !error && pendingDrivers.length > 0 && (
        <section className="mt-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
            Pending Drivers
            <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-bold text-gray-900">
              {pendingDrivers.length}
            </span>
          </h2>
          <Card className="mt-3 overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Vehicle</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingDrivers.map((driver) => (
                  <tr key={driver.id} className="border-b border-border/60 last:border-b-0">
                    <td className="px-4 py-3 text-fg">{driver.name}</td>
                    <td className="px-4 py-3 text-fg">{driver.email}</td>
                    <td className="px-4 py-3 text-fg">{driver.phone}</td>
                    <td className="px-4 py-3 capitalize text-fg">{driver.vehicleType}</td>
                    <td className="px-4 py-3 text-fg">{new Date(driver.registeredAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={pendingActionId === driver.id}
                          onClick={() => handleApprove(driver.id)}
                          className="rounded-lg bg-success px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={pendingActionId === driver.id}
                          onClick={() => handleReject(driver.id)}
                          className="rounded-lg bg-danger px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      )}

      {!loading && !error && (
        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <section className="shrink-0 lg:w-[340px]">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Active Drivers</h2>
            <Card className="mt-3 p-3">
              {drivers.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted">
                  <PersonIcon className="h-8 w-8 text-muted" />
                  <span>No active drivers.</span>
                </div>
              ) : (
                <div className="space-y-1">
                  {drivers.map((driver, index) => {
                    const status = liveStatus[driver.id] ?? driver.status;
                    const location = liveLocation[driver.id];
                    return (
                      <div
                        key={driver.id}
                        className={`flex items-center gap-3 px-2 py-2.5 ${index !== 0 ? 'border-t border-border' : ''}`}
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${DRIVER_STATUS_DOT[status] ?? 'bg-gray-500'}`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-fg">{driver.name}</p>
                          <p className="truncate text-xs capitalize text-muted">
                            {driver.vehicleType}
                            {location && ` · last seen ${new Date(location.timestamp).toLocaleTimeString()}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </section>

          <section className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">All Orders</h2>
            <Card className="mt-3 overflow-x-auto p-0">
              {orders.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted">
                  <BoxIcon className="h-8 w-8 text-muted" />
                  <span>No orders yet.</span>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                      <th className="px-4 py-3 font-medium">Order #</th>
                      <th className="px-4 py-3 font-medium">Customer</th>
                      <th className="px-4 py-3 font-medium">Driver</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id} className="border-b border-border/60 last:border-b-0">
                        <td className="px-4 py-3 text-fg">#{order.id}</td>
                        <td className="px-4 py-3 text-fg">Customer #{order.customerId}</td>
                        <td className="px-4 py-3 text-fg">{driverName(order.driverId)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3">
                          {order.status === 'created' && (
                            <Button variant="secondary" className="px-3 py-1.5 text-sm" onClick={() => openAssignModal(order)}>
                              Assign Driver
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </section>
        </div>
      )}

      {assigningOrder && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-sm">
            <h3 className="text-lg font-semibold text-fg">Assign Driver to Order #{assigningOrder.id}</h3>

            <label htmlFor="driver-select" className="mt-4 block text-sm font-medium text-muted">
              Driver
            </label>
            <select
              id="driver-select"
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              className={SELECT_CLASSES}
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
              <Button variant="secondary" onClick={closeAssignModal}>
                Cancel
              </Button>
              <Button disabled={assigning} onClick={confirmAssign}>
                {assigning ? 'Assigning...' : 'Confirm'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
