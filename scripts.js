const botonHablar = document.getElementById('botonHablar');
const chatLog = document.getElementById('chatLog');
const estadoReconocimiento = document.getElementById('estadoReconocimiento');

const BACKEND_URL = 'http://127.0.0.1:5000/api/spidey';

const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
const reconocimiento = SpeechRecognitionAPI ? new SpeechRecognitionAPI() : null;

let escuchando = false;
let mensajePendiente = '';

if (reconocimiento) {
  reconocimiento.lang = 'es-ES';
  reconocimiento.interimResults = false;
  reconocimiento.continuous = false;
  reconocimiento.maxAlternatives = 1;

  reconocimiento.onstart = () => {
    escuchando = true;
    estadoReconocimiento.textContent = 'Escuchando...';
    botonHablar.disabled = true;
  };

  reconocimiento.onresult = async (event) => {
    mensajePendiente = event.results[0][0].transcript.trim();
    if (!mensajePendiente) return;

    agregarMensaje('Niño', mensajePendiente, 'message-user');
    estadoReconocimiento.textContent = 'Pensando como Spidey...';
  };

  reconocimiento.onerror = (event) => {
    estadoReconocimiento.textContent = `Error: ${event.error}`;
    botonHablar.disabled = false;
    escuchando = false;
  };

  reconocimiento.onend = () => {
    escuchando = false;
    botonHablar.disabled = false;
    estadoReconocimiento.textContent = 'Listo para escuchar';

    if (!mensajePendiente) return;

    procesarRespuesta(mensajePendiente);
    mensajePendiente = '';
  };
} else {
  estadoReconocimiento.textContent = 'Tu navegador no soporta SpeechRecognition';
  botonHablar.disabled = true;
}

botonHablar.addEventListener('click', () => {
  if (!reconocimiento) return;

  if (escuchando) {
    reconocimiento.stop();
    return;
  }

  reconocimiento.start();
});

function agregarMensaje(autor, texto, clase) {
  const mensaje = document.createElement('article');
  mensaje.className = `message ${clase}`;

  const etiqueta = document.createElement('span');
  etiqueta.className = 'message-label';
  etiqueta.textContent = autor;

  const contenido = document.createElement('p');
  contenido.textContent = texto;

  mensaje.append(etiqueta, contenido);
  chatLog.appendChild(mensaje);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function hablarConSpidey(texto) {
  if (!('speechSynthesis' in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(texto);
  utterance.lang = 'es-ES';
  utterance.rate = 1.05;
  utterance.pitch = 1.25;
  utterance.volume = 1;

  const voces = window.speechSynthesis.getVoices();
  const vozEspañol = voces.find((voz) => /es/i.test(voz.lang) || /spanish/i.test(voz.name));
  if (vozEspañol) {
    utterance.voice = vozEspañol;
  }

  window.speechSynthesis.speak(utterance);
}

async function procesarRespuesta(mensajeDelNiño) {
  const respuestaDelCerebro = await consultarCerebro(mensajeDelNiño);
  
  if (respuestaDelCerebro) {
    agregarMensaje('Spidey', respuestaDelCerebro, 'message-spidey');
    hablarConSpidey(respuestaDelCerebro);
    return;
  }
  agregarMensaje('Spidey', 'No puedo conectar con Gemini ahora. Revisa la cuota o la API key.', 'message-spidey');
}

async function consultarCerebro(mensajeDelNiño) {
  try {
    const respuesta = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mensaje: mensajeDelNiño,
      }),
    });

    if (!respuesta.ok) {
      throw new Error(`Error de API: ${respuesta.status}`);
    }

    const datos = await respuesta.json();
    const texto = datos?.respuesta?.trim();

    return texto || null;
  } catch (error) {
    console.error('No se pudo consultar la IA:', error);
    return null;
  }
}