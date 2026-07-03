// 전역 변수
let currentScreen = 'main';
let participantData = {};
let experimentType = '';
let experimentSettings = {};
let trialData = [];
let currentTrial = 0;
let stimulusStartTime = 0;
let chartInstance = null;
let allResultsChartInstance = null;

// 스트룹 과제 데이터
const stroopWords = ['빨강', '초록', '파랑', '노랑', '보라', '민트'];
const stroopColors = {
  '빨강': 'red',
  '초록': 'green',
  '파랑': 'blue',
  '노랑': 'yellow',
  '보라': 'purple',
  '민트': 'mint'
};

const stroopColorHex = {
  'red': '#FF0000',
  'green': '#00AA00',
  'blue': '#0066FF',
  'yellow': '#FFD700',
  'purple': '#9370DB',
  'mint': '#00CED1'
};

// 화면 전환 함수
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  document.getElementById(screenId).classList.add('active');
  currentScreen = screenId;
}

// 참가자 정보 입력 시작
function startParticipantInfo() {
  showScreen('participantScreen');
}

// 참가자 정보 확인 후 실험 선택 화면
function selectExperiment() {
  const form = document.getElementById('participantForm');
  if (!form.checkValidity()) {
    alert('모든 필드를 입력해주세요.');
    return;
  }

  participantData = {
    participant_id: document.getElementById('participant_id').value,
    age: parseInt(document.getElementById('age').value),
    gender: document.getElementById('gender').value
  };

  showScreen('experimentSelectScreen');
}

// 스트룹 과제 선택
function selectStroop() {
  experimentType = 'Stroop';
  showScreen('settingsScreen');
}

// 클릭 반응 테스트 선택
function selectClickReaction() {
  experimentType = 'Click Reaction';
  showScreen('settingsScreen');
}

// 실험 설정 완료 후 시작
function startExperiment() {
  const form = document.getElementById('settingsForm');
  if (!form.checkValidity()) {
    alert('모든 필드를 입력해주세요.');
    return;
  }

  experimentSettings = {
    difficulty: document.getElementById('difficulty').value,
    reward: document.getElementById('reward').value === 'true',
    trialCount: parseInt(document.getElementById('trialCount').value)
  };

  trialData = [];
  currentTrial = 0;

  if (experimentType === 'Stroop') {
    showScreen('stroopScreen');
    displayNextStroopStimulus();
  } else if (experimentType === 'Click Reaction') {
    showScreen('clickReactionScreen');
    scheduleNextClickReaction();
  }
}

// ===== 스트룹 과제 로직 =====
function displayNextStroopStimulus() {
  if (currentTrial >= experimentSettings.trialCount) {
    showResults();
    return;
  }

  currentTrial++;
  const progress = (currentTrial / experimentSettings.trialCount) * 100;
  document.getElementById('progressFill').style.width = progress + '%';
  document.getElementById('trialProgress').textContent = `시도 ${currentTrial}/${experimentSettings.trialCount}`;

  // 무작위로 단어와 색상 선택
  const randomWord = stroopWords[Math.floor(Math.random() * stroopWords.length)];
  const randomColor = stroopColors[stroopWords[Math.floor(Math.random() * stroopWords.length)]];
  const correctColor = stroopColors[randomWord];

  // 단어 표시
  const stroopWordElement = document.getElementById('stroopWord');
  stroopWordElement.textContent = randomWord;
  stroopWordElement.style.color = stroopColorHex[randomColor];

  // 자극 시작 시간 기록
  stimulusStartTime = performance.now();

  // 반응 대기 (10초 제한)
  const responseTimeout = setTimeout(() => {
    if (currentTrial <= experimentSettings.trialCount) {
      recordStroopTrial(randomWord, randomColor, correctColor, null, true);
    }
  }, 10000);

  // 색상 버튼에 클릭 이벤트 임시 저장
  window.currentCorrectColor = correctColor;
  window.currentRandomColor = randomColor;
  window.currentWord = randomWord;
  window.responseTimeout = responseTimeout;
}

function stroopAnswer(selectedColor) {
  clearTimeout(window.responseTimeout);

  const reactionTime = performance.now() - stimulusStartTime;
  const correctColor = window.currentCorrectColor;
  const isCorrect = selectedColor === correctColor;

  recordStroopTrial(
    window.currentWord,
    window.currentRandomColor,
    correctColor,
    selectedColor,
    false,
    reactionTime
  );

  displayNextStroopStimulus();
}

function recordStroopTrial(word, displayColor, correctColor, selectedColor, omitted, reactionTime = null) {
  const trial = {
    participant_id: participantData.participant_id,
    age: participantData.age,
    gender: participantData.gender,
    experiment_type: experimentType,
    trial_number: currentTrial,
    stimulus_word: word,
    stimulus_color: displayColor,
    correct_color: correctColor,
    response_color: selectedColor || 'no_response',
    reaction_time_ms: reactionTime ? Math.round(reactionTime) : null,
    accuracy: selectedColor === correctColor ? 1 : 0,
    error_rate: selectedColor !== correctColor && !omitted ? 1 : 0,
    omission_rate: omitted ? 1 : 0,
    difficulty: experimentSettings.difficulty,
    reward: experimentSettings.reward
  };

  trialData.push(trial);
}

// ===== 클릭 반응 테스트 로직 =====
function scheduleNextClickReaction() {
  if (currentTrial >= experimentSettings.trialCount) {
    showResults();
    return;
  }

  currentTrial++;
  const progress = (currentTrial / experimentSettings.trialCount) * 100;
  document.getElementById('clickProgressFill').style.width = progress + '%';
  document.getElementById('clickTrialProgress').textContent = `시도 ${currentTrial}/${experimentSettings.trialCount}`;

  const clickArea = document.getElementById('clickArea');
  clickArea.classList.remove('ready', 'error');
  clickArea.style.backgroundColor = '#e0e0e0';

  const instruction = document.getElementById('clickInstruction');
  instruction.textContent = '준비하세요...';

  // 무작위 지연 (1000-3000ms)
  const delay = 1000 + Math.random() * 2000;

  setTimeout(() => {
    clickArea.classList.add('ready');
    clickArea.style.backgroundColor = '#90EE90';
    instruction.textContent = '클릭하세요!';
    stimulusStartTime = performance.now();

    // 반응 제한 시간 (5초)
    window.clickResponseTimeout = setTimeout(() => {
      if (currentTrial <= experimentSettings.trialCount) {
        recordClickReactionTrial(null, true);
        scheduleNextClickReaction();
      }
    }, 5000);
  }, delay);
}

function clickReactionClick() {
  if (!document.getElementById('clickArea').classList.contains('ready')) {
    return;
  }

  clearTimeout(window.clickResponseTimeout);

  const reactionTime = performance.now() - stimulusStartTime;
  recordClickReactionTrial(reactionTime, false);

  // 피드백
  const clickArea = document.getElementById('clickArea');
  clickArea.style.backgroundColor = '#FFE5E5';

  setTimeout(() => {
    scheduleNextClickReaction();
  }, 500);
}

function recordClickReactionTrial(reactionTime, omitted) {
  const trial = {
    participant_id: participantData.participant_id,
    age: participantData.age,
    gender: participantData.gender,
    experiment_type: experimentType,
    trial_number: currentTrial,
    stimulus_word: 'N/A',
    stimulus_color: 'green',
    correct_color: 'N/A',
    response_color: 'N/A',
    reaction_time_ms: reactionTime ? Math.round(reactionTime) : null,
    accuracy: !omitted ? 1 : 0,
    error_rate: 0,
    omission_rate: omitted ? 1 : 0,
    difficulty: experimentSettings.difficulty,
    reward: experimentSettings.reward
  };

  trialData.push(trial);
}

// ===== 결과 분석 및 표시 =====
function showResults() {
  // 통계 계산
  const validTrials = trialData.filter(t => t.reaction_time_ms !== null);
  const avgReactionTime = validTrials.length > 0
    ? (validTrials.reduce((sum, t) => sum + t.reaction_time_ms, 0) / validTrials.length).toFixed(2)
    : 0;

  const accuracy = (trialData.reduce((sum, t) => sum + t.accuracy, 0) / trialData.length * 100).toFixed(2);
  const errorRate = (trialData.reduce((sum, t) => sum + t.error_rate, 0) / trialData.length * 100).toFixed(2);
  const omissionRate = (trialData.reduce((sum, t) => sum + t.omission_rate, 0) / trialData.length * 100).toFixed(2);

  document.getElementById('avgReactionTime').textContent = avgReactionTime + 'ms';
  document.getElementById('accuracyResult').textContent = accuracy + '%';
  document.getElementById('errorRateResult').textContent = errorRate + '%';
  document.getElementById('omissionRateResult').textContent = omissionRate + '%';

  // 반응시간 차트 그리기
  drawResultsChart(validTrials);

  // 로컬 스토리지에 데이터 저장
  saveToLocalStorage();

  showScreen('resultsScreen');
}

function drawResultsChart(validTrials) {
  const ctx = document.getElementById('resultsChart').getContext('2d');

  if (chartInstance) {
    chartInstance.destroy();
  }

  const reactionTimes = validTrials.map(t => t.reaction_time_ms);

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: validTrials.map((_, i) => `시도 ${i + 1}`),
      datasets: [
        {
          label: '반응시간 (ms)',
          data: reactionTimes,
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#667eea',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          fill: true,
          tension: 0.4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            font: { size: 12, weight: 'bold' },
            color: '#333'
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: '반응시간 (ms)' }
        }
      }
    }
  });
}

// ===== 데이터 저장 및 다운로드 =====
function saveToLocalStorage() {
  let allData = JSON.parse(localStorage.getItem('experimentData')) || [];
  allData.push(...trialData);
  localStorage.setItem('experimentData', JSON.stringify(allData));
}

function downloadCSV() {
  const csv = convertToCSV(trialData);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  link.setAttribute('href', url);
  link.setAttribute('download', `experiment_${participantData.participant_id}_${timestamp}.csv`);
  link.click();

  URL.revokeObjectURL(url);
}

function downloadAllCSV() {
  const allData = JSON.parse(localStorage.getItem('experimentData')) || [];
  const csv = convertToCSV(allData);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  link.setAttribute('href', url);
  link.setAttribute('download', `all_experiments_${timestamp}.csv`);
  link.click();

  URL.revokeObjectURL(url);
}

function convertToCSV(data) {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const csv = [headers.join(',')];

  data.forEach(row => {
    const values = headers.map(header => {
      const value = row[header];
      return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
    });
    csv.push(values.join(','));
  });

  return csv.join('\n');
}

// ===== 전체 결과 보기 =====
function viewAllResults() {
  const allData = JSON.parse(localStorage.getItem('experimentData')) || [];
  
  // 테이블 업데이트
  updateResultsTable(allData);
  
  // 차트 그리기
  drawAllResultsChart(allData);
  
  showScreen('allResultsScreen');
}

function updateResultsTable(data) {
  const tbody = document.getElementById('resultsTableBody');
  tbody.innerHTML = '';

  data.slice().reverse().slice(0, 50).forEach(row => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.participant_id}</td>
      <td>${row.experiment_type}</td>
      <td>${row.trial_number}</td>
      <td>${row.reaction_time_ms !== null ? row.reaction_time_ms : 'N/A'}</td>
      <td>${row.accuracy === 1 ? 'O' : 'X'}</td>
      <td>${row.difficulty}</td>
      <td>${row.reward ? 'O' : 'X'}</td>
    `;
    tbody.appendChild(tr);
  });
}

function updateAllResultsChart() {
  const allData = JSON.parse(localStorage.getItem('experimentData')) || [];
  const filterValue = document.getElementById('filterExperiment').value;
  
  const filteredData = filterValue
    ? allData.filter(d => d.experiment_type === filterValue)
    : allData;
  
  drawAllResultsChart(filteredData);
}

function drawAllResultsChart(data) {
  const ctx = document.getElementById('allResultsChart').getContext('2d');

  if (allResultsChartInstance) {
    allResultsChartInstance.destroy();
  }

  // 참가자별 평균 반응시간 계산
  const participantStats = {};
  data.forEach(trial => {
    if (trial.reaction_time_ms !== null) {
      if (!participantStats[trial.participant_id]) {
        participantStats[trial.participant_id] = { total: 0, count: 0 };
      }
      participantStats[trial.participant_id].total += trial.reaction_time_ms;
      participantStats[trial.participant_id].count += 1;
    }
  });

  const labels = Object.keys(participantStats);
  const avgReactionTimes = labels.map(id => 
    (participantStats[id].total / participantStats[id].count).toFixed(2)
  );

  allResultsChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: '평균 반응시간 (ms)',
          data: avgReactionTimes,
          backgroundColor: [
            '#667eea',
            '#764ba2',
            '#f093fb',
            '#4facfe',
            '#43e97b'
          ],
          borderRadius: 8,
          borderWidth: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            font: { size: 12, weight: 'bold' },
            color: '#333'
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: '평균 반응시간 (ms)' }
        }
      }
    }
  });
}

// ===== 화면 전환 함수 =====
function goBack() {
  showScreen('experimentSelectScreen');
}

function goToResults() {
  showScreen('resultsScreen');
}

function goToMain() {
  showScreen('mainScreen');
  trialData = [];
  currentTrial = 0;
  participantData = {};
  experimentType = '';
}

function restartExperiment() {
  showScreen('settingsScreen');
}

// ===== 초기화 =====
window.addEventListener('DOMContentLoaded', () => {
  showScreen('mainScreen');
});
