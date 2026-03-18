// REGRA: usar textContent, NUNCA innerHTML para dados da API
function addOption() {
  const container = document.getElementById('options-container');
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Opção ' + (container.children.length + 1);
  input.className = 'option-input';
  container.appendChild(input);
}

async function submitPoll(event) {
  event.preventDefault();
  const errorMsg = document.getElementById('error-msg');
  errorMsg.hidden = true;

  const title = document.getElementById('title').value.trim();
  const optionInputs = document.querySelectorAll('#options-container input');
  const options = Array.from(optionInputs)
    .map(i => i.value.trim())
    .filter(v => v !== '');

  try {
    const res = await fetch('/api/polls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, options })
    });
    const data = await res.json();
    if (res.status === 201) {
      window.location.href = '/poll/' + data.id;
    } else {
      errorMsg.textContent = data.error || 'Erro ao criar enquete';
      errorMsg.hidden = false;
    }
  } catch (err) {
    errorMsg.textContent = 'Erro de conexão com o servidor';
    errorMsg.hidden = false;
  }
}

document.getElementById('add-option').addEventListener('click', addOption);
document.getElementById('poll-form').addEventListener('submit', submitPoll);
