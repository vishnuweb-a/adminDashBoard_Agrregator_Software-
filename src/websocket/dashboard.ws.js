import Shipment from '../model/shipment.model.js'
import User from '../model/courierUser.model.js'

/**
 * Gather dashboard statistics from the database.
 * Returns counts by status, total users, and recent shipments.
 */
async function getDashboardStats() {
  try {
    const [
      totalShipments,
      paymentPending,
      booked,
      inTransit,
      delivered,
      totalUsers,
      recentShipments
    ] = await Promise.all([
      Shipment.countDocuments(),
      Shipment.countDocuments({ shipmentStatus: 'PAYMENT_PENDING' }),
      Shipment.countDocuments({ shipmentStatus: 'BOOKED' }),
      Shipment.countDocuments({ shipmentStatus: 'IN_TRANSIT' }),
      Shipment.countDocuments({ shipmentStatus: 'DELIVERED' }),
      User.countDocuments(),
      Shipment.find()
        .sort({ createdAt: -1 })
        .limit(20)
        .lean()
    ]);

    return {
      type: 'dashboard_stats',
      stats: {
        totalShipments,
        paymentPending,
        booked,
        inTransit,
        delivered,
        totalUsers
      },
      recentShipments
    };
  } catch (err) {
    console.error('Error fetching dashboard stats:', err.message);
    return null;
  }
}

/**
 * Broadcast a message to all connected WebSocket clients.
 */
function broadcast(wss, data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(payload);
    }
  });
}

/**
 * Set up the WebSocket server with MongoDB Change Streams.
 * @param {WebSocketServer} wss - The ws WebSocket server instance
 */
export function setupDashboardWS(wss) {

  // When a new client connects, send current stats immediately
  wss.on('connection', async (ws) => {
    console.log('WebSocket client connected');

    const stats = await getDashboardStats();
    if (stats && ws.readyState === 1) {
      ws.send(JSON.stringify(stats));
    }

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    ws.on('error', (err) => {
      console.error('WebSocket error:', err.message);
    });
  });

  // Watch the shipments collection for changes
  try {
    const shipmentStream = Shipment.watch([], { fullDocument: 'updateLookup' });

    shipmentStream.on('change', async (change) => {
      console.log('Shipment change detected:', change.operationType);
      const stats = await getDashboardStats();
      if (stats) broadcast(wss, stats);
    });

    shipmentStream.on('error', (err) => {
      console.error('Shipment change stream error:', err.message);
    });

    console.log('MongoDB Change Stream active on shipments collection');
  } catch (err) {
    console.error('Failed to set up Shipment Change Stream:', err.message);
    startPolling(wss);
  }

  // Watch the users collection for changes
  try {
    const userStream = User.watch([], { fullDocument: 'updateLookup' });

    userStream.on('change', async (change) => {
      console.log('User change detected:', change.operationType);
      const stats = await getDashboardStats();
      if (stats) broadcast(wss, stats);
    });

    userStream.on('error', (err) => {
      console.error('User change stream error:', err.message);
    });

    console.log('MongoDB Change Stream active on users collection');
  } catch (err) {
    console.error('Failed to set up User Change Stream:', err.message);
  }
}

// Fallback polling variable to ensure we only set it up once
let isPolling = false;
function startPolling(wss) {
  if (isPolling) return;
  isPolling = true;
  console.log('Real-time updates via Change Streams unavailable. Falling back to polling.');
  setInterval(async () => {
    const stats = await getDashboardStats();
    if (stats) broadcast(wss, stats);
  }, 10000);
}
