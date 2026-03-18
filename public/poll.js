// REGRA: usar textContent, NUNCA innerHTML para dados da API
const pollId = window.location.pathname.split('/').pop();

function hasVoted() {
  return document.cookie.split(';').some(c => c.trim().startsWith('voted_' + pollId + '='));
}

async function loadPoll() {
  const res = await fetch('/api/polls/' + pollId);
  if (res.status === 404) {
    document.getElementById('error-msg').textContent = 'Enquete não encontrada.';
    document.getElementById('error-section').hidden = false;
    document.getElementById('vote-section').hidden = true;
    return;
  }
  const poll = await res.json();
  document.getElementById('poll-title').textContent = poll.title;

  const list = document.getElementById('options-list');
  list.innerHTML = ''; // limpar antes de popular
  poll.options.forEach(opt => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'option';
    radio.value = opt.id;
    const span = document.createElement('span');
    span.textContent = opt.label; // textContent, não innerHTML
    label.appendChild(radio);
    label.appendChild(span);
    list.appendChild(label);
  });
}

async function showResults() {
  const res = await fetch('/api/polls/' + pollId + '/results');
  const data = await res.json();

  document.getElementById('vote-section').hidden = true;
  document.getElementById('results-section').hidden = false;
  document.getElementById('results-title').textContent = data.title;

  const ctx = document.getElementById('results-chart').getContext('2d');
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.options.map(o => o.label),
      datasets: [{
        label: 'Votos',
        data: data.options.map(o => o.votes),
        backgroundColor: '#2563eb'
      }]
    },
    options: { responsive: true, plugins: { legend: { display: false } } }
  });
}

async function vote() {
  const selected = document.querySelector('input[name="option"]:checked');
  if (!selected) return;

  const res = await fetch('/api/polls/' + pollId + '/vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ optionId: Number(selected.value) })
  });

  if (res.status === 200 || res.status === 409) {
    await showResults();
  } else {
    const data = await res.json();
    document.getElementById('error-msg').textContent = data.error || 'Erro ao votar';
    document.getElementById('error-section').hidden = false;
  }
}

async function init() {
  if (hasVoted()) {
    await showResults();
  } else {
    await loadPoll();
  }
}

document.getElementById('vote-btn').addEventListener('click', vote);
document.addEventListener('DOMContentLoaded', init);
