# 🖤 Blove TV

Tu app de videollamadas aleatorias. Estilo negro y blanco, elegante y minimalista. Conecta con personas de diferentes paises al instante.

## Características

- 🎲 **Emparejamiento aleatorio** - Conecta con personas al azar
- 🌍 **Filtro por país** - Elige de qué país quieres conocer gente
- ⏭️ **Siguiente** - Pasa a la siguiente persona con un click
- 💬 **Chat de texto** - Escribe mensajes mientras hablas
- 📱 **Responsive** - Funciona perfecto en celular y computadora
- 🔒 **WebRTC P2P** - Video directo entre usuarios (no pasa por el servidor)
- 🚀 **Sin dependencias pesadas** - Solo Node.js nativo

## Requisitos

- Node.js 16 o superior
- Navegador moderno (Chrome, Firefox, Safari, Edge)
- Cámara y micrófono

## Instalación y Uso

```bash
# 1. Clonar o descargar el proyecto
git clone <tu-repo>
cd random-videochat

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor
npm start

# 4. Abrir en el navegador
# http://localhost:3000
```

## 🚀 Cómo desplegarlo GRATIS (para usarlo desde tu celular)

### Opción 1: Render.com (Recomendado - Gratis)

1. Sube el código a un repositorio de GitHub
2. Ve a [render.com](https://render.com) y crea una cuenta
3. Click en "New" → "Web Service"
4. Conecta tu repo de GitHub
5. Configuración:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** Free
6. Click "Create Web Service"
7. Te dará una URL tipo `https://tu-app.onrender.com`
8. ¡Abre esa URL desde tu celular!

### Opción 2: Railway.app (Gratis con límites)

1. Ve a [railway.app](https://railway.app)
2. Conecta tu GitHub
3. Selecciona el repo
4. Se despliega automáticamente
5. Te da una URL pública con HTTPS

### Opción 3: Glitch.com (Gratis - Desde el celular)

1. Ve a [glitch.com](https://glitch.com) desde tu celular
2. Crea un nuevo proyecto → "Import from GitHub"
3. Pega la URL de tu repo
4. ¡Se despliega solo! URL: `https://tu-proyecto.glitch.me`

### Opción 4: Replit (Desde el celular)

1. Descarga la app de Replit en tu celular
2. Crea un nuevo Repl → Import from GitHub
3. Click en "Run"
4. Te da una URL pública

## ⚠️ Importante para Producción

### HTTPS es obligatorio
Los navegadores requieren HTTPS para acceder a la cámara. Todos los servicios de hosting mencionados incluyen HTTPS gratis.

### Servidor TURN (para conexiones difíciles)
Si algunos usuarios no pueden conectarse (NAT estricto), necesitas un servidor TURN:
- [Metered.ca](https://www.metered.ca/) - 500MB gratis/mes
- [Xirsys](https://xirsys.com/) - Plan gratuito disponible

Para agregar TURN, edita `public/app.js` y agrega en `CONFIG.iceServers`:
```javascript
{
  urls: 'turn:tu-servidor-turn.com:3478',
  username: 'tu-usuario',
  credential: 'tu-contraseña'
}
```

## Estructura del Proyecto

```
random-videochat/
├── server.js          # Servidor WebSocket + HTTP (Node.js nativo)
├── package.json       # Configuración del proyecto
├── README.md          # Este archivo
└── public/
    ├── index.html     # Interfaz de usuario
    ├── styles.css     # Estilos (responsive, dark mode)
    └── app.js         # Lógica WebRTC del cliente
```

## Cómo Funciona

1. **Usuario A** abre la app → se conecta al WebSocket → entra en cola de espera
2. **Usuario B** abre la app → se conecta al WebSocket → el servidor los empareja
3. El servidor envía señal de "partner-found" a ambos
4. **Usuario A** (iniciador) crea una oferta WebRTC y la envía
5. **Usuario B** responde con una answer WebRTC
6. Se intercambian ICE candidates para establecer la conexión P2P
7. ¡Video y audio fluyen directamente entre ellos! (peer-to-peer)

## Tecnologías

- **Backend:** Node.js (módulos nativos: http, crypto, fs)
- **WebSocket:** Implementación manual del protocolo (sin socket.io)
- **Frontend:** HTML5, CSS3, JavaScript vanilla
- **Video:** WebRTC (getUserMedia + RTCPeerConnection)
- **Señalización:** WebSocket para intercambio de SDP/ICE

## Licencia

MIT - Usa este código como quieras.
