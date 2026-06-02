import { createServer } from 'http'
import { WebSocketServer } from 'ws'
import app from './src/app.js'
import { setupDashboardWS } from './src/websocket/dashboard.ws.js'

const port = 3001

// Create HTTP server from Express app
const server = createServer(app)

// Attach WebSocket server on the same port
const wss = new WebSocketServer({ server })
setupDashboardWS(wss)

server.listen(port, () => {
  console.log(`Server is working on port ${port}`)
  console.log(`WebSocket ready on ws://localhost:${port}`)
})