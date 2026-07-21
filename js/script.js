// ==========================================
// 1. ESTADO E REFERÊNCIAS DO SISTEMA
// ==========================================
let consultas = JSON.parse(localStorage.getItem('vitacare_consultas')) || [];

const form = document.getElementById('form-consulta');
const inputIndex = document.getElementById('consulta-index');
const inputCodigo = document.getElementById('codigo');
const inputPaciente = document.getElementById('paciente');
const inputMedico = document.getElementById('medico');
const inputEspecialidade = document.getElementById('especialidade');
const inputDataHora = document.getElementById('data-hora');
const inputValor = document.getElementById('valor');
const inputStatus = document.getElementById('status');
const inputBusca = document.getElementById('input-busca');
const btnLimparBusca = document.getElementById('btn-limpar-busca');

const btnSalvar = document.getElementById('btn-salvar');
const btnCancelar = document.getElementById('btn-cancelar');
const btnGerarCodigo = document.getElementById('btn-gerar-codigo');
const btnImprimir = document.getElementById('btn-imprimir');
const btnExportarCSV = document.getElementById('btn-exportar-csv');
const tabelaCorpo = document.getElementById('tabela-corpo');

const modalOverlay = document.getElementById('modal-detalhes');
const modalCorpo = document.getElementById('modal-corpo');
const btnFecharModal = document.getElementById('btn-fechar-modal');

// ==========================================
// 2. LÓGICA DO NARRADOR DE VOZ (HOVER TTS)
// ==========================================
const ttsPlayBtn = document.getElementById('tts-play-btn');
const ttsStopBtn = document.getElementById('tts-stop-btn');
const voiceGenderSelect = document.getElementById('voice-gender');
const audioWave = document.getElementById('audio-wave');

let synth = window.speechSynthesis;
let voices = [];
let isReadingModeActive = false;
let lastSpokenText = "";

function loadVoices() {
  voices = synth.getVoices();
}
loadVoices();
if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = loadVoices;
}

function getVoiceByGender(gender) {
  const ptVoices = voices.filter(v => v.lang.startsWith('pt'));
  if (ptVoices.length === 0) return null;

  if (gender === 'male') {
    const maleVoice = ptVoices.find(v => 
      v.name.toLowerCase().includes('daniel') || 
      v.name.toLowerCase().includes('masculino') || 
      v.name.toLowerCase().includes('male')
    );
    return maleVoice || ptVoices[0];
  } else {
    const femaleVoice = ptVoices.find(v => 
      v.name.toLowerCase().includes('maria') || 
      v.name.toLowerCase().includes('luciana') || 
      v.name.toLowerCase().includes('francisca') || 
      v.name.toLowerCase().includes('female')
    );
    return femaleVoice || ptVoices[0];
  }
}

function speakText(text) {
  if (!text || text.trim() === "" || text === lastSpokenText) return;
  
  synth.cancel();
  lastSpokenText = text;

  const utterance = new SpeechSynthesisUtterance(text);
  const selectedGender = voiceGenderSelect.value;
  const selectedVoice = getVoiceByGender(selectedGender);

  if (selectedVoice) {
    utterance.voice = selectedVoice;
  }
  
  utterance.rate = 1.0; 
  utterance.pitch = 1.0;

  utterance.onstart = () => audioWave.classList.add('playing');
  utterance.onend = () => {
    audioWave.classList.remove('playing');
    lastSpokenText = ""; 
  };
  utterance.onerror = () => audioWave.classList.remove('playing');

  synth.speak(utterance);
}

function activateReadingMode() {
  isReadingModeActive = true;
  ttsPlayBtn.disabled = true;
  ttsStopBtn.disabled = false;
  ttsPlayBtn.querySelector('.btn-text').innerText = "Modo Ativo";
}

function deactivateReadingMode() {
  isReadingModeActive = false;
  synth.cancel();
  audioWave.classList.remove('playing');
  lastSpokenText = "";
  ttsPlayBtn.disabled = false;
  ttsStopBtn.disabled = true;
  ttsPlayBtn.querySelector('.btn-text').innerText = "Ativar Voz";
}

document.addEventListener('mouseover', (e) => {
  if (!isReadingModeActive) return;

  const target = e.target.closest('h1, h2, h3, p, span, td, th, label, button');
  if (target) {
    if (target.closest('.reader-bar')) return;
    speakText(target.innerText);
  } else {
    synth.cancel();
    audioWave.classList.remove('playing');
    lastSpokenText = "";
  }
});

ttsPlayBtn.addEventListener('click', activateReadingMode);
ttsStopBtn.addEventListener('click', deactivateReadingMode);

// ==========================================
// 3. UTILITÁRIOS E MÉTRICAS
// ==========================================
const gerarProtocolo = () => 'VITA-' + Math.floor(100000 + Math.random() * 900000);

const salvarNoStorage = () => {
  localStorage.setItem('vitacare_consultas', JSON.stringify(consultas));
  renderizar();
};

const atualizarMetricas = () => {
  document.getElementById('metric-total').innerText = consultas.length;

  const valorTotal = consultas.reduce((acc, c) => acc + (parseFloat(c.valor) || 0), 0);
  document.getElementById('metric-valor').innerText = valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  if (consultas.length === 0) {
    document.getElementById('metric-top-especialidade').innerText = '-';
    return;
  }

  const contagem = {};
  consultas.forEach(c => contagem[c.especialidade] = (contagem[c.especialidade] || 0) + 1);
  const topEspecialidade = Object.keys(contagem).reduce((a, b) => contagem[a] > contagem[b] ? a : b);
  document.getElementById('metric-top-especialidade').innerText = topEspecialidade;
};

// ==========================================
// 4. IMPRESSÃO E EXPORTAÇÃO CSV
// ==========================================
btnImprimir.addEventListener('click', () => {
  window.print();
});

btnExportarCSV.addEventListener('click', () => {
  if (consultas.length === 0) {
    alert('Não há consultas registradas para exportar.');
    return;
  }

  let csvContent = '\uFEFF';
  csvContent += 'Protocolo;Paciente;Medico;Especialidade;DataHora;Valor;Status\n';

  consultas.forEach(c => {
    const dataFormatada = new Date(c.dataHora).toLocaleString('pt-BR');
    csvContent += `"${c.codigo}";"${c.paciente}";"${c.medico}";"${c.especialidade}";"${dataFormatada}";"${c.valor}";"${c.status}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `relatorio_vitacare_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// ==========================================
// 5. RENDERIZAÇÃO DA TABELA
// ==========================================
const renderizar = (termoBusca = '') => {
  tabelaCorpo.innerHTML = '';

  const consultasFiltradas = consultas.filter(item => {
    const termo = termoBusca.toLowerCase();
    return (
      item.paciente.toLowerCase().includes(termo) ||
      item.medico.toLowerCase().includes(termo) ||
      item.codigo.toLowerCase().includes(termo) ||
      item.especialidade.toLowerCase().includes(termo)
    );
  });

  if (consultasFiltradas.length === 0) {
    tabelaCorpo.innerHTML = `<tr><td colspan="8" style="text-align:center; color: var(--text-muted); padding: 2rem;">Nenhuma consulta encontrada.</td></tr>`;
    atualizarMetricas();
    return;
  }

  consultasFiltradas.forEach((item) => {
    const indexReal = consultas.indexOf(item);
    const tr = document.createElement('tr');
    const dataFormatada = new Date(item.dataHora).toLocaleString('pt-BR');
    const valorFormatado = Number(item.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    let badgeClass = 'badge-agendada';
    if (item.status === 'Concluída') badgeClass = 'badge-concluida';
    if (item.status === 'Cancelada') badgeClass = 'badge-cancelada';

    tr.innerHTML = `
      <td><strong>${item.codigo}</strong></td>
      <td>${item.paciente}</td>
      <td>${item.medico}</td>
      <td>${item.especialidade}</td>
      <td>${dataFormatada}</td>
      <td>${valorFormatado}</td>
      <td><span class="badge ${badgeClass}">${item.status}</span></td>
      <td class="actions-cell">
        <button class="btn btn-secondary btn-icon" onclick="verDetalhes(${indexReal})" title="Ver Ficha"><i class="fa-solid fa-eye"></i></button>
        <button class="btn btn-warning btn-icon" onclick="prepararEdicao(${indexReal})" title="Editar"><i class="fa-solid fa-pen"></i></button>
        <button class="btn btn-danger btn-icon" onclick="excluirConsulta(${indexReal})" title="Excluir"><i class="fa-solid fa-trash"></i></button>
      </td>
    `;
    tabelaCorpo.appendChild(tr);
  });

  atualizarMetricas();
};

// ==========================================
// 6. OPERAÇÕES CRUD E EVENTOS
// ==========================================
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const novaConsulta = {
    codigo: inputCodigo.value || gerarProtocolo(),
    paciente: inputPaciente.value,
    medico: inputMedico.value,
    especialidade: inputEspecialidade.value,
    dataHora: inputDataHora.value,
    valor: parseFloat(inputValor.value),
    status: inputStatus.value
  };

  const index = inputIndex.value;

  if (index === '') {
    consultas.push(novaConsulta);
  } else {
    consultas[index] = novaConsulta;
  }

  salvarNoStorage();
  resetarFormulario();
});

const prepararEdicao = (index) => {
  const item = consultas[index];
  inputIndex.value = index;
  inputCodigo.value = item.codigo;
  inputPaciente.value = item.paciente;
  inputMedico.value = item.medico;
  inputEspecialidade.value = item.especialidade;
  inputDataHora.value = item.dataHora;
  inputValor.value = item.valor;
  inputStatus.value = item.status;

  document.getElementById('form-title').innerText = 'Editar Consulta';
  btnSalvar.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Atualizar Agendamento';
  btnCancelar.style.display = 'inline-flex';
};

const excluirConsulta = (index) => {
  if (confirm(`Tem certeza que deseja excluir a consulta de "${consultas[index].paciente}"?`)) {
    consultas.splice(index, 1);
    salvarNoStorage();
  }
};

const verDetalhes = (index) => {
  const item = consultas[index];
  modalCorpo.innerHTML = `
    <p><strong>Protocolo:</strong> ${item.codigo}</p>
    <p><strong>Paciente:</strong> ${item.paciente}</p>
    <p><strong>Médico:</strong> ${item.medico}</p>
    <p><strong>Especialidade:</strong> ${item.especialidade}</p>
    <p><strong>Data/Hora:</strong> ${new Date(item.dataHora).toLocaleString('pt-BR')}</p>
    <p><strong>Valor:</strong> ${Number(item.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
    <p><strong>Status:</strong> ${item.status}</p>
  `;
  modalOverlay.classList.add('active');
};

const resetarFormulario = () => {
  form.reset();
  inputIndex.value = '';
  inputCodigo.value = '';
  document.getElementById('form-title').innerText = 'Agendar Nova Consulta';
  btnSalvar.innerHTML = '<i class="fa-solid fa-calendar-plus"></i> Agendar Consulta';
  btnCancelar.style.display = 'none';
};

inputBusca.addEventListener('input', (e) => {
  renderizar(e.target.value);
});

btnLimparBusca.addEventListener('click', () => {
  inputBusca.value = '';
  renderizar();
});

btnGerarCodigo.addEventListener('click', () => {
  inputCodigo.value = gerarProtocolo();
});

btnCancelar.addEventListener('click', resetarFormulario);
btnFecharModal.addEventListener('click', () => modalOverlay.classList.remove('active'));

renderizar();