const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusEl = document.getElementById('status');
const serverInput = document.getElementById('serverUrl');
const codeInput = document.getElementById('classCode');
const langSelect = document.getElementById('lang');

let recognition = null;
let classroom = null;

function setStatus(msg) {
  statusEl.textContent = msg;
}

startBtn.addEventListener('click', async () => {
  const serverUrl = serverInput.value.trim().replace(/\/$/, '');
  const code = codeInput.value.trim().toUpperCase();
  if (!code) {
    setStatus('Please enter a classroom code.');
    return;
  }

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    setStatus('Web Speech API is unavailable in this popup. Use the VOXORA Teacher Dashboard directly.');
    return;
  }

  try {
    setStatus('Connecting to classroom...');
    const res = await fetch(`${serverUrl}/api/classrooms/code/${code}`);
    if (!res.ok) throw new Error('Invalid classroom code');
    classroom = await res.json();

    recognition = new SpeechRec();
    recognition.lang = langSelect.value;
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setStatus(`Live: ${classroom.title} (${classroom.code})`);
      startBtn.disabled = true;
      stopBtn.disabled = false;
    };

    recognition.onresult = async (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const text = event.results[i][0].transcript.trim();
          if (text) {
            await fetch(`${serverUrl}/api/transcripts`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                classroomId: classroom.id,
                text,
                confidence: event.results[i][0].confidence,
                subject: classroom.subject,
              }),
            });
            setStatus(`Sent: "${text.slice(0, 40)}..."`);
          }
        }
      }
    };

    recognition.onerror = (e) => {
      setStatus(`Mic/Speech error: ${e.error}`);
    };

    recognition.start();
  } catch (err) {
    setStatus(`Error: ${err.message}`);
  }
});

stopBtn.addEventListener('click', () => {
  if (recognition) {
    recognition.stop();
    recognition = null;
  }
  startBtn.disabled = false;
  stopBtn.disabled = true;
  setStatus('Stopped.');
});
