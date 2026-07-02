/**
 * BLOVE TV - Cliente WebRTC
 * Videollamadas aleatorias - Estilo negro y blanco elegante
 */

const CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' }
  ],
  mediaConstraints: {
    video: { width: { ideal: 640, max: 1280 }, height: { ideal: 480, max: 720 }, facingMode: 'user' },
    audio: true
  }
};

const COUNTRIES = [
  { code: 'AR', flag: '\u{1F1E6}\u{1F1F7}', name: 'Argentina' },
  { code: 'BO', flag: '\u{1F1E7}\u{1F1F4}', name: 'Bolivia' },
  { code: 'BR', flag: '\u{1F1E7}\u{1F1F7}', name: 'Brasil' },
  { code: 'CL', flag: '\u{1F1E8}\u{1F1F1}', name: 'Chile' },
  { code: 'CO', flag: '\u{1F1E8}\u{1F1F4}', name: 'Colombia' },
  { code: 'CR', flag: '\u{1F1E8}\u{1F1F7}', name: 'Costa Rica' },
  { code: 'CU', flag: '\u{1F1E8}\u{1F1FA}', name: 'Cuba' },
  { code: 'DO', flag: '\u{1F1E9}\u{1F1F4}', name: 'Rep. Dominicana' },
  { code: 'EC', flag: '\u{1F1EA}\u{1F1E8}', name: 'Ecuador' },
  { code: 'SV', flag: '\u{1F1F8}\u{1F1FB}', name: 'El Salvador' },
  { code: 'ES', flag: '\u{1F1EA}\u{1F1F8}', name: 'Espa\u00f1a' },
  { code: 'US', flag: '\u{1F1FA}\u{1F1F8}', name: 'Estados Unidos' },
  { code: 'GT', flag: '\u{1F1EC}\u{1F1F9}', name: 'Guatemala' },
  { code: 'HN', flag: '\u{1F1ED}\u{1F1F3}', name: 'Honduras' },
  { code: 'MX', flag: '\u{1F1F2}\u{1F1FD}', name: 'M\u00e9xico' },
  { code: 'NI', flag: '\u{1F1F3}\u{1F1EE}', name: 'Nicaragua' },
  { code: 'PA', flag: '\u{1F1F5}\u{1F1E6}', name: 'Panam\u00e1' },
  { code: 'PY', flag: '\u{1F1F5}\u{1F1FE}', name: 'Paraguay' },
  { code: 'PE', flag: '\u{1F1F5}\u{1F1EA}', name: 'Per\u00fa' },
  { code: 'PR', flag: '\u{1F1F5}\u{1F1F7}', name: 'Puerto Rico' },
  { code: 'UY', flag: '\u{1F1FA}\u{1F1FE}', name: 'Uruguay' },
  { code: 'VE', flag: '\u{1F1FB}\u{1F1EA}', name: 'Venezuela' },
  { code: 'DE', flag: '\u{1F1E9}\u{1F1EA}', name: 'Alemania' },
  { code: 'FR', flag: '\u{1F1EB}\u{1F1F7}', name: 'Francia' },
  { code: 'GB', flag: '\u{1F1EC}\u{1F1E7}', name: 'Reino Unido' },
  { code: 'IT', flag: '\u{1F1EE}\u{1F1F9}', name: 'Italia' },
  { code: 'PT', flag: '\u{1F1F5}\u{1F1F9}', name: 'Portugal' },
  { code: 'JP', flag: '\u{1F1EF}\u{1F1F5}', name: 'Jap\u00f3n' },
  { code: 'KR', flag: '\u{1F1F0}\u{1F1F7}', name: 'Corea del Sur' },
  { code: 'IN', flag: '\u{1F1EE}\u{1F1F3}', name: 'India' },
  { code: 'AU', flag: '\u{1F1E6}\u{1F1FA}', name: 'Australia' },
  { code: 'CA', flag: '\u{1F1E8}\u{1F1E6}', name: 'Canad\u00e1' },
  { code: 'RU', flag: '\u{1F1F7}\u{1F1FA}', name: 'Rusia' },
  { code: 'ZA', flag: '\u{1F1FF}\u{1F1E6}', name: 'Sud\u00e1frica' },
  { code: 'NG', flag: '\u{1F1F3}\u{1F1EC}', name: 'Nigeria' },
  { code: 'EG', flag: '\u{1F1EA}\u{1F1EC}', name: 'Egipto' }
];

// Estado
const state = {
  ws: null, localStream: null, peerConnection: null,
  myId: null, partnerId: null, partnerCountry: null,
  isInCall: false, isMuted: false, isCamOff: false, isChatOpen: false,
  selectedCountry: 'DO', selectedFlag: '\u{1F1E9}\u{1F1F4}',
  preferredCountry: 'any'
};

// DOM
const el = {};

document.addEventListener('DOMContentLoaded', () => {
  // Cachear elementos
  const ids = [
    'screen-start','screen-chat','toggle-start','preview-video','camera-placeholder',
    'static-canvas','users-count','country-flag','btn-country','country-modal',
    'close-modal','country-list','local-video','remote-video','remote-status',
    'partner-info','partner-country-label','btn-next','btn-stop','btn-toggle-mic',
    'btn-toggle-cam','btn-toggle-chat','mic-icon','cam-icon','chat-panel',
    'chat-messages','chat-input','btn-send-msg','btn-close-chat','toast'
  ];
  ids.forEach(id => { el[id.replace(/-/g, '_')] = document.getElementById(id); });

  buildCountryList();
  setupStaticNoise();
  setupEventListeners();
  animateUsersCount();
  startCameraPreview();
});

function buildCountryList() {
  const list = el.country_list;
  COUNTRIES.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'country-option';
    btn.dataset.code = c.code;
    btn.dataset.flag = c.flag;
    btn.textContent = `${c.flag} ${c.name}`;
    btn.addEventListener('click', () => {
      state.selectedCountry = c.code;
      state.selectedFlag = c.flag;
      el.country_flag.textContent = c.flag;
      el.country_modal.classList.add('hidden');
    });
    list.appendChild(btn);
  });
}

function setupStaticNoise() {
  const canvas = el.static_canvas;
  const ctx = canvas.getContext('2d');
  function resize() { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; }
  resize();
  window.addEventListener('resize', resize);

  function draw() {
    const w = canvas.width, h = canvas.height;
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255;
      d[i] = v; d[i+1] = v; d[i+2] = v; d[i+3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    requestAnimationFrame(draw);
  }
  draw();
}

function animateUsersCount() {
  const base = 380000 + Math.floor(Math.random() * 80000);
  el.users_count.textContent = base.toLocaleString('es');
  setInterval(() => {
    const cur = parseInt(el.users_count.textContent.replace(/\./g, '')) + Math.floor(Math.random() * 200) - 80;
    el.users_count.textContent = Math.max(350000, cur).toLocaleString('es');
  }, 3000);
}

async function startCameraPreview() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: CONFIG.mediaConstraints.video, audio: false });
    el.preview_video.srcObject = stream;
    el.camera_placeholder.classList.add('hidden');
    state.localStream = stream;
  } catch (e) { console.log('Camera preview no disponible:', e.message); }
}

function setupEventListeners() {
  el.toggle_start.addEventListener('change', handleToggleStart);
  el.btn_country.addEventListener('click', () => el.country_modal.classList.remove('hidden'));
  el.close_modal.addEventListener('click', () => el.country_modal.classList.add('hidden'));
  el.country_modal.addEventListener('click', (e) => { if (e.target === el.country_modal) el.country_modal.classList.add('hidden'); });
  el.btn_next.addEventListener('click', nextPartner);
  el.btn_stop.addEventListener('click', stopAndReturn);
  el.btn_toggle_mic.addEventListener('click', toggleMicrophone);
  el.btn_toggle_cam.addEventListener('click', toggleCamera);
  el.btn_toggle_chat.addEventListener('click', toggleChat);
  el.btn_close_chat.addEventListener('click', toggleChat);
  el.btn_send_msg.addEventListener('click', sendChatMessage);
  el.chat_input.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendChatMessage(); });
}

async function handleToggleStart() {
  if (!el.toggle_start.checked) return;
  try {
    if (state.localStream) {
      if (state.localStream.getAudioTracks().length === 0) {
        const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
        audio.getAudioTracks().forEach(t => state.localStream.addTrack(t));
      }
    } else {
      state.localStream = await navigator.mediaDevices.getUserMedia(CONFIG.mediaConstraints);
    }
    el.screen_start.classList.remove('active');
    el.screen_chat.classList.add('active');
    el.local_video.srcObject = state.localStream;
    connectWebSocket();
    showToast('Conectando...', 'warning');
  } catch (err) {
    el.toggle_start.checked = false;
    showToast(err.name === 'NotAllowedError' ? 'Permite acceso a camara y micro' : 'Error: ' + err.message, 'error');
  }
}

// WebSocket
function connectWebSocket() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  state.ws = new WebSocket(`${proto}//${location.host}/ws`);
  state.ws.onopen = () => {
    sendWS({ type: 'set-country', country: state.selectedCountry });
    sendWS({ type: 'find-partner', preferredCountry: state.preferredCountry });
    showToast('Buscando a alguien...', 'success');
  };
  state.ws.onmessage = (e) => { try { handleMsg(JSON.parse(e.data)); } catch(er) {} };
  state.ws.onclose = () => { if (state.isInCall) { showToast('Conexion perdida', 'error'); resetCall(); } };
  state.ws.onerror = () => showToast('Error de conexion', 'error');
}

function sendWS(data) { if (state.ws && state.ws.readyState === WebSocket.OPEN) state.ws.send(JSON.stringify(data)); }

function handleMsg(msg) {
  switch (msg.type) {
    case 'connected': state.myId = msg.id; break;
    case 'waiting': showSearching(true); break;
    case 'partner-found': onPartnerFound(msg); break;
    case 'offer': onOffer(msg); break;
    case 'answer': onAnswer(msg); break;
    case 'ice-candidate': onIce(msg); break;
    case 'chat-message': displayMsg(msg.text, 'theirs'); break;
    case 'partner-disconnected': onPartnerLeft(); break;
  }
}

// WebRTC
async function onPartnerFound(msg) {
  state.partnerId = msg.partnerId;
  state.partnerCountry = msg.partnerCountry;
  state.isInCall = true;
  const c = COUNTRIES.find(x => x.code === msg.partnerCountry);
  const name = c ? `${c.flag} ${c.name}` : msg.partnerCountry;
  el.partner_country_label.textContent = name;
  el.partner_info.classList.remove('hidden');
  addSysMsg('Conectado con ' + name);
  showToast(name, 'success');
  if (msg.initiator) {
    await createPC();
    const offer = await state.peerConnection.createOffer();
    await state.peerConnection.setLocalDescription(offer);
    sendWS({ type: 'offer', sdp: offer.sdp });
  }
}

async function createPC() {
  if (state.peerConnection) state.peerConnection.close();
  state.peerConnection = new RTCPeerConnection({ iceServers: CONFIG.iceServers });
  if (state.localStream) state.localStream.getTracks().forEach(t => state.peerConnection.addTrack(t, state.localStream));
  state.peerConnection.onicecandidate = (e) => {
    if (e.candidate) sendWS({ type: 'ice-candidate', candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex });
  };
  state.peerConnection.ontrack = (e) => { el.remote_video.srcObject = e.streams[0]; showSearching(false); };
  state.peerConnection.onconnectionstatechange = () => {
    const s = state.peerConnection.connectionState;
    if (s === 'disconnected' || s === 'failed') onPartnerLeft();
  };
}

async function onOffer(msg) {
  await createPC();
  await state.peerConnection.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: msg.sdp }));
  const ans = await state.peerConnection.createAnswer();
  await state.peerConnection.setLocalDescription(ans);
  sendWS({ type: 'answer', sdp: ans.sdp });
}

async function onAnswer(msg) {
  if (state.peerConnection) await state.peerConnection.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: msg.sdp }));
}

async function onIce(msg) {
  if (state.peerConnection) {
    try { await state.peerConnection.addIceCandidate(new RTCIceCandidate({ candidate: msg.candidate, sdpMid: msg.sdpMid, sdpMLineIndex: msg.sdpMLineIndex })); } catch(e) {}
  }
}

// Controles
function nextPartner() {
  resetCall(); showSearching(true);
  sendWS({ type: 'next', preferredCountry: state.preferredCountry });
  addSysMsg('Buscando nueva persona...');
}

function stopAndReturn() {
  sendWS({ type: 'end-call' });
  if (state.ws) { state.ws.close(); state.ws = null; }
  if (state.peerConnection) { state.peerConnection.close(); state.peerConnection = null; }
  el.remote_video.srcObject = null;
  state.isInCall = false; state.partnerId = null;
  state.isMuted = false; state.isCamOff = false; state.isChatOpen = false;
  el.chat_messages.innerHTML = '';
  el.chat_panel.classList.add('hidden');
  el.toggle_start.checked = false;
  el.screen_chat.classList.remove('active');
  el.screen_start.classList.add('active');
  if (state.localStream) { el.preview_video.srcObject = state.localStream; el.camera_placeholder.classList.add('hidden'); }
}

function toggleMicrophone() {
  if (!state.localStream) return;
  state.isMuted = !state.isMuted;
  state.localStream.getAudioTracks().forEach(t => t.enabled = !state.isMuted);
  el.mic_icon.textContent = state.isMuted ? '\u{1F507}' : '\u{1F3A4}';
  el.btn_toggle_mic.classList.toggle('muted', state.isMuted);
}

function toggleCamera() {
  if (!state.localStream) return;
  state.isCamOff = !state.isCamOff;
  state.localStream.getVideoTracks().forEach(t => t.enabled = !state.isCamOff);
  el.cam_icon.textContent = state.isCamOff ? '\u{1F6AB}' : '\u{1F4F7}';
  el.btn_toggle_cam.classList.toggle('muted', state.isCamOff);
}

function toggleChat() {
  state.isChatOpen = !state.isChatOpen;
  el.chat_panel.classList.toggle('hidden', !state.isChatOpen);
  if (state.isChatOpen) { el.chat_input.focus(); el.chat_messages.scrollTop = el.chat_messages.scrollHeight; }
}

function sendChatMessage() {
  const t = el.chat_input.value.trim();
  if (!t || !state.isInCall) return;
  sendWS({ type: 'chat-message', text: t });
  displayMsg(t, 'mine');
  el.chat_input.value = '';
}

function displayMsg(text, type) {
  const d = document.createElement('div');
  d.className = 'chat-msg ' + type;
  d.textContent = text;
  el.chat_messages.appendChild(d);
  el.chat_messages.scrollTop = el.chat_messages.scrollHeight;
}

function addSysMsg(text) {
  const d = document.createElement('div');
  d.className = 'chat-msg system';
  d.textContent = text;
  el.chat_messages.appendChild(d);
  el.chat_messages.scrollTop = el.chat_messages.scrollHeight;
}

function showSearching(show) {
  if (show) { el.remote_status.classList.remove('hidden'); el.remote_video.srcObject = null; el.partner_info.classList.add('hidden'); }
  else { el.remote_status.classList.add('hidden'); }
}

function resetCall() {
  state.isInCall = false; state.partnerId = null;
  if (state.peerConnection) { state.peerConnection.close(); state.peerConnection = null; }
  el.remote_video.srcObject = null;
  el.partner_info.classList.add('hidden');
}

function onPartnerLeft() {
  showToast('Se desconecto', 'warning');
  addSysMsg('La otra persona se desconecto');
  resetCall(); showSearching(true);
  setTimeout(() => sendWS({ type: 'find-partner', preferredCountry: state.preferredCountry }), 1500);
}

let toastTO;
function showToast(msg, type) {
  el.toast.textContent = msg;
  el.toast.className = 'toast ' + type;
  clearTimeout(toastTO);
  toastTO = setTimeout(() => el.toast.classList.add('hidden'), 3000);
}
