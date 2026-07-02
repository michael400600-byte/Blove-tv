/**
 * Random VideoChat - Servidor de señalización WebRTC
 * Usa módulos nativos de Node.js (sin dependencias externas)
 * 
 * Funcionalidades:
 * - WebSocket para señalización en tiempo real
 * - Emparejamiento aleatorio de usuarios
 * - Filtro por país/región
 * - Chat de texto entre usuarios conectados
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;

// ============ MIME Types ============
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// ============ Estado del servidor ============
const users = new Map();        // socketId -> { ws, country, inCall, partnerId }
const waitingQueue = [];        // Cola de usuarios esperando emparejamiento
const countryQueues = new Map(); // country -> [socketIds] - colas por país

// ============ Servidor HTTP ============
const server = http.createServer((req, res) => {
  // Servir archivos estáticos desde /public
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = path.join(__dirname, 'public', filePath);

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

// ============ WebSocket Server (implementación manual) ============
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/ws') {
    socket.destroy();
    return;
  }

  // Handshake WebSocket
  const key = req.headers['sec-websocket-key'];
  const acceptKey = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-5AB9FE97BE9C')
    .digest('base64');

  const responseHeaders = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${acceptKey}`,
    '',
    ''
  ].join('\r\n');

  socket.write(responseHeaders);

  const socketId = crypto.randomUUID();
  const ws = new WebSocketConnection(socket, socketId);

  users.set(socketId, {
    ws,
    country: null,
    inCall: false,
    partnerId: null
  });

  // Enviar ID al usuario
  ws.send(JSON.stringify({ type: 'connected', id: socketId }));

  console.log(`[+] Usuario conectado: ${socketId}`);

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      handleMessage(socketId, message);
    } catch (e) {
      console.error('Error parsing message:', e);
    }
  });

  ws.on('close', () => {
    handleDisconnect(socketId);
  });
});

// ============ Clase WebSocket Connection ============
class WebSocketConnection {
  constructor(socket, id) {
    this.socket = socket;
    this.id = id;
    this.listeners = {};
    this.closed = false;

    this.buffer = Buffer.alloc(0);

    socket.on('data', (data) => this._handleData(data));
    socket.on('close', () => this._handleClose());
    socket.on('error', () => this._handleClose());
  }

  on(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }

  send(data) {
    if (this.closed) return;
    const payload = Buffer.from(data);
    let frame;

    if (payload.length < 126) {
      frame = Buffer.alloc(2 + payload.length);
      frame[0] = 0x81; // FIN + texto
      frame[1] = payload.length;
      payload.copy(frame, 2);
    } else if (payload.length < 65536) {
      frame = Buffer.alloc(4 + payload.length);
      frame[0] = 0x81;
      frame[1] = 126;
      frame.writeUInt16BE(payload.length, 2);
      payload.copy(frame, 4);
    } else {
      frame = Buffer.alloc(10 + payload.length);
      frame[0] = 0x81;
      frame[1] = 127;
      frame.writeBigUInt64BE(BigInt(payload.length), 2);
      payload.copy(frame, 10);
    }

    try {
      this.socket.write(frame);
    } catch (e) {
      this._handleClose();
    }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    try {
      const frame = Buffer.from([0x88, 0x00]);
      this.socket.write(frame);
      this.socket.end();
    } catch (e) {}
  }

  _handleData(data) {
    this.buffer = Buffer.concat([this.buffer, data]);

    while (this.buffer.length >= 2) {
      const firstByte = this.buffer[0];
      const opcode = firstByte & 0x0f;
      const secondByte = this.buffer[1];
      const masked = (secondByte & 0x80) !== 0;
      let payloadLength = secondByte & 0x7f;
      let offset = 2;

      if (payloadLength === 126) {
        if (this.buffer.length < 4) return;
        payloadLength = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLength === 127) {
        if (this.buffer.length < 10) return;
        payloadLength = Number(this.buffer.readBigUInt64BE(2));
        offset = 10;
      }

      const maskSize = masked ? 4 : 0;
      const totalLength = offset + maskSize + payloadLength;

      if (this.buffer.length < totalLength) return;

      let payload;
      if (masked) {
        const mask = this.buffer.slice(offset, offset + 4);
        payload = Buffer.alloc(payloadLength);
        for (let i = 0; i < payloadLength; i++) {
          payload[i] = this.buffer[offset + 4 + i] ^ mask[i % 4];
        }
      } else {
        payload = this.buffer.slice(offset, offset + payloadLength);
      }

      this.buffer = this.buffer.slice(totalLength);

      // Opcode 0x8 = close
      if (opcode === 0x8) {
        this._handleClose();
        return;
      }

      // Opcode 0x9 = ping -> responder con pong
      if (opcode === 0x9) {
        const pong = Buffer.alloc(2 + payload.length);
        pong[0] = 0x8A;
        pong[1] = payload.length;
        payload.copy(pong, 2);
        try { this.socket.write(pong); } catch(e) {}
        continue;
      }

      // Opcode 0x1 = texto
      if (opcode === 0x1) {
        this.emit('message', payload.toString('utf8'));
      }
    }
  }

  _handleClose() {
    if (this.closed) return;
    this.closed = true;
    this.emit('close');
    try { this.socket.destroy(); } catch(e) {}
  }
}

// ============ Manejo de mensajes ============
function handleMessage(socketId, message) {
  const user = users.get(socketId);
  if (!user) return;

  switch (message.type) {
    case 'set-country':
      user.country = message.country || 'unknown';
      console.log(`[i] ${socketId} país: ${user.country}`);
      break;

    case 'find-partner':
      findPartner(socketId, message.preferredCountry);
      break;

    case 'offer':
    case 'answer':
    case 'ice-candidate':
      // Reenviar señalización WebRTC al partner
      forwardToPartner(socketId, message);
      break;

    case 'chat-message':
      // Reenviar mensaje de chat al partner
      if (user.partnerId) {
        const partner = users.get(user.partnerId);
        if (partner) {
          partner.ws.send(JSON.stringify({
            type: 'chat-message',
            text: message.text,
            from: 'partner'
          }));
        }
      }
      break;

    case 'next':
      // Desconectar del partner actual y buscar nuevo
      disconnectFromPartner(socketId);
      findPartner(socketId, message.preferredCountry);
      break;

    case 'end-call':
      disconnectFromPartner(socketId);
      break;

    default:
      console.log(`[?] Mensaje desconocido: ${message.type}`);
  }
}

// ============ Emparejamiento ============
function findPartner(socketId, preferredCountry) {
  const user = users.get(socketId);
  if (!user) return;

  // Quitar de cualquier cola anterior
  removeFromQueues(socketId);

  // Si hay preferencia de país, buscar en cola de ese país
  if (preferredCountry && preferredCountry !== 'any') {
    const countryQueue = countryQueues.get(preferredCountry) || [];
    
    // Buscar alguien de ese país que no sea el mismo usuario
    const partnerIndex = countryQueue.findIndex(id => id !== socketId);
    
    if (partnerIndex !== -1) {
      const partnerId = countryQueue.splice(partnerIndex, 1)[0];
      // También remover de la cola general
      const generalIndex = waitingQueue.indexOf(partnerId);
      if (generalIndex !== -1) waitingQueue.splice(generalIndex, 1);
      
      connectUsers(socketId, partnerId);
      return;
    }
  }

  // Buscar en cola general
  const partnerIndex = waitingQueue.findIndex(id => id !== socketId);

  if (partnerIndex !== -1) {
    const partnerId = waitingQueue.splice(partnerIndex, 1)[0];
    // Remover de colas de país
    removeFromCountryQueues(partnerId);
    connectUsers(socketId, partnerId);
  } else {
    // Agregar a las colas de espera
    waitingQueue.push(socketId);
    if (user.country) {
      if (!countryQueues.has(user.country)) {
        countryQueues.set(user.country, []);
      }
      countryQueues.get(user.country).push(socketId);
    }

    user.ws.send(JSON.stringify({
      type: 'waiting',
      message: 'Buscando a alguien...',
      queueSize: waitingQueue.length
    }));
  }
}

function connectUsers(userId1, userId2) {
  const user1 = users.get(userId1);
  const user2 = users.get(userId2);

  if (!user1 || !user2) return;

  user1.inCall = true;
  user1.partnerId = userId2;
  user2.inCall = true;
  user2.partnerId = userId1;

  // Notificar a ambos
  user1.ws.send(JSON.stringify({
    type: 'partner-found',
    partnerId: userId2,
    partnerCountry: user2.country || 'Desconocido',
    initiator: true  // user1 crea la oferta
  }));

  user2.ws.send(JSON.stringify({
    type: 'partner-found',
    partnerId: userId1,
    partnerCountry: user1.country || 'Desconocido',
    initiator: false
  }));

  console.log(`[*] Emparejados: ${userId1} (${user1.country}) <-> ${userId2} (${user2.country})`);
}

function forwardToPartner(socketId, message) {
  const user = users.get(socketId);
  if (!user || !user.partnerId) return;

  const partner = users.get(user.partnerId);
  if (partner) {
    partner.ws.send(JSON.stringify(message));
  }
}

function disconnectFromPartner(socketId) {
  const user = users.get(socketId);
  if (!user || !user.partnerId) return;

  const partnerId = user.partnerId;
  const partner = users.get(partnerId);

  user.inCall = false;
  user.partnerId = null;

  if (partner) {
    partner.inCall = false;
    partner.partnerId = null;
    partner.ws.send(JSON.stringify({ type: 'partner-disconnected' }));
  }
}

function removeFromQueues(socketId) {
  const index = waitingQueue.indexOf(socketId);
  if (index !== -1) waitingQueue.splice(index, 1);
  removeFromCountryQueues(socketId);
}

function removeFromCountryQueues(socketId) {
  for (const [country, queue] of countryQueues.entries()) {
    const index = queue.indexOf(socketId);
    if (index !== -1) {
      queue.splice(index, 1);
      if (queue.length === 0) countryQueues.delete(country);
      break;
    }
  }
}

// ============ Desconexión ============
function handleDisconnect(socketId) {
  console.log(`[-] Usuario desconectado: ${socketId}`);
  
  disconnectFromPartner(socketId);
  removeFromQueues(socketId);
  users.delete(socketId);
}

// ============ Iniciar servidor ============
server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║     🖤 BLOVE TV Server                  ║
║     Corriendo en puerto ${PORT}             ║
║     http://localhost:${PORT}               ║
╚══════════════════════════════════════════╝
  `);
});
