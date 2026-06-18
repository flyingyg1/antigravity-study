// State Management
let subjects = JSON.parse(localStorage.getItem('subjects')) || [];
let studySettings = JSON.parse(localStorage.getItem('studySettings')) || { startDate: '', dailyHours: '' };
let studyPlans = JSON.parse(localStorage.getItem('studyPlans')) || [];
let completedPlans = JSON.parse(localStorage.getItem('completedPlans')) || [];

// DOM Elements
const themeToggleBtn = document.getElementById('theme-toggle');
const toastContainer = document.getElementById('toast-container');

// Forms & Inputs
const subjectForm = document.getElementById('subject-form');
const subjectNameInput = document.getElementById('subject-name');
const examDateInput = document.getElementById('exam-date');
const subjectImportanceInput = document.getElementById('subject-importance');
const subjectListContainer = document.getElementById('subject-list');
const subjectEmptyState = document.getElementById('subject-empty-state');

const settingsForm = document.getElementById('settings-form');
const startDateInput = document.getElementById('start-date');
const dailyHoursInput = document.getElementById('daily-hours');
const generatePlanBtn = document.getElementById('generate-plan-btn');

// Plan Displays
const todayDateBadge = document.getElementById('today-date-badge');
const todayPlanEmpty = document.getElementById('today-plan-empty');
const todayPlanList = document.getElementById('today-plan-list');

const planEmptyState = document.getElementById('plan-empty-state');
const overallPlanList = document.getElementById('overall-plan-list');

// Progress Bar
const progressBar = document.getElementById('progress-bar');
const progressPercent = document.getElementById('progress-percent');
const progressCounts = document.getElementById('progress-counts');

// Helper Functions
const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateOnly = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const getDayDifference = (date1, date2) => {
  const d1 = parseDateOnly(date1);
  const d2 = parseDateOnly(date2);
  const diffTime = d1 - d2;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Toast Notification
const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerText = message;
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('fade-out');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 3000);
};

// Theme Toggle Initialize
const initTheme = () => {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
  } else if (savedTheme === 'light') {
    document.body.classList.remove('dark-mode');
  } else {
    // Detect system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.body.classList.add('dark-mode');
    }
  }
};

themeToggleBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// Render Subject List
const renderSubjects = () => {
  subjectListContainer.innerHTML = '';
  const todayStr = getLocalDateString();

  if (subjects.length === 0) {
    subjectEmptyState.style.display = 'flex';
    return;
  }
  
  subjectEmptyState.style.display = 'none';

  // Sort subjects by exam date ascending
  const sortedSubjects = [...subjects].sort((a, b) => a.examDate.localeCompare(b.examDate));

  sortedSubjects.forEach((sub) => {
    const dDay = getDayDifference(sub.examDate, todayStr);
    let dDayText = '';
    let dDayClass = 'dday-badge';

    if (dDay > 0) {
      dDayText = `D-${dDay}`;
    } else if (dDay === 0) {
      dDayText = 'D-Day';
    } else {
      dDayText = `D+${Math.abs(dDay)}`;
      dDayClass += ' dday-over';
    }

    let importanceText = '낮음';
    let importanceClass = 'importance-low';
    if (sub.importance === '5') {
      importanceText = '높음';
      importanceClass = 'importance-high';
    } else if (sub.importance === '3') {
      importanceText = '보통';
      importanceClass = 'importance-medium';
    }

    const card = document.createElement('div');
    card.className = 'subject-item-card';
    card.innerHTML = `
      <div class="subject-item-info">
        <span class="subject-item-name">${escapeHtml(sub.name)}</span>
        <div class="subject-item-meta">
          <span class="importance-badge ${importanceClass}">${importanceText}</span>
          <span class="dday-badge ${dDayClass}">${dDayText}</span>
          <span style="font-size:0.75rem; color:var(--text-secondary);">${sub.examDate}</span>
        </div>
      </div>
      <button class="btn-delete" data-id="${sub.id}" aria-label="과목 삭제">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
      </button>
    `;
    
    // Delete event listener
    card.querySelector('.btn-delete').addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      deleteSubject(id);
    });

    subjectListContainer.appendChild(card);
  });
};

// Add Subject
subjectForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  const name = subjectNameInput.value.trim();
  const examDate = examDateInput.value;
  const importance = subjectImportanceInput.value;
  const todayStr = getLocalDateString();

  if (!name) {
    showToast('과목명을 입력해 주세요.', 'danger');
    return;
  }
  if (!examDate) {
    showToast('시험일을 선택해 주세요.', 'danger');
    return;
  }
  if (!importance) {
    showToast('중요도를 선택해 주세요.', 'danger');
    return;
  }

  // Duplicate name check
  if (subjects.some(sub => sub.name.toLowerCase() === name.toLowerCase())) {
    showToast('이미 등록된 과목명입니다.', 'danger');
    return;
  }

  const newSubject = {
    id: 'sub-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
    name,
    examDate,
    importance
  };

  subjects.push(newSubject);
  localStorage.setItem('subjects', JSON.stringify(subjects));
  
  showToast(`"${name}" 과목이 등록되었습니다.`);
  
  // Reset form
  subjectNameInput.value = '';
  examDateInput.value = '';
  subjectImportanceInput.value = '';
  
  renderSubjects();
});

// Delete Subject
const deleteSubject = (id) => {
  const index = subjects.findIndex(sub => sub.id === id);
  if (index !== -1) {
    const name = subjects[index].name;
    subjects.splice(index, 1);
    localStorage.setItem('subjects', JSON.stringify(subjects));
    showToast(`"${name}" 과목이 삭제되었습니다.`);
    renderSubjects();
  }
};

// Escape HTML to prevent XSS
const escapeHtml = (text) => {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, function(m) { return map[m]; });
};

// Generate Study Plan Algorithm
generatePlanBtn.addEventListener('click', () => {
  const startDateStr = startDateInput.value;
  const dailyHours = parseFloat(dailyHoursInput.value);

  if (subjects.length === 0) {
    showToast('계획을 생성할 과목이 없습니다. 먼저 과목을 추가해 주세요.', 'danger');
    return;
  }
  if (!startDateStr) {
    showToast('공부 시작일을 입력해 주세요.', 'danger');
    return;
  }
  if (isNaN(dailyHours) || dailyHours <= 0 || dailyHours > 24) {
    showToast('하루 가능 시간은 0.1시간에서 24시간 사이여야 합니다.', 'danger');
    return;
  }

  // Find latest exam date
  const latestExamDate = subjects.reduce((max, s) => s.examDate > max ? s.examDate : max, '');
  
  if (startDateStr >= latestExamDate) {
    showToast('공부 시작일은 가장 늦은 시험일 이전이어야 합니다.', 'danger');
    return;
  }

  // Save Settings
  studySettings = { startDate: startDateStr, dailyHours };
  localStorage.setItem('studySettings', JSON.stringify(studySettings));

  // Generate Plans
  const generatedPlans = [];
  let current = parseDateOnly(startDateStr);
  const endLimit = parseDateOnly(latestExamDate);

  // Loop through days from startDate up to the day before the latest exam
  while (current < endLimit) {
    const currentStr = getLocalDateString(current);
    
    // Find active subjects for current study date
    // Active subjects are those whose exam date is strictly in the future relative to the study date.
    const activeSubjects = subjects.filter(sub => sub.examDate > currentStr);

    if (activeSubjects.length > 0) {
      // Calculate weight for each subject
      // Weight = ImportanceWeight / DaysUntilExam
      const subjectsWithWeights = activeSubjects.map(sub => {
        const daysRemaining = getDayDifference(sub.examDate, currentStr);
        const importanceWeight = parseFloat(sub.importance);
        const weight = importanceWeight / Math.max(1, daysRemaining);
        return { sub, weight };
      });

      const totalWeight = subjectsWithWeights.reduce((sum, item) => sum + item.weight, 0);

      const tasks = [];
      subjectsWithWeights.forEach(item => {
        const share = item.weight / totalWeight;
        const allocated = dailyHours * share;
        const roundedHours = parseFloat(allocated.toFixed(1));

        if (roundedHours > 0) {
          tasks.push({
            id: `task-${currentStr}-${item.sub.id}`,
            subjectId: item.sub.id,
            name: item.sub.name,
            hours: roundedHours
          });
        }
      });

      if (tasks.length > 0) {
        generatedPlans.push({
          date: currentStr,
          tasks
        });
      }
    }

    // Move to next day
    current.setDate(current.getDate() + 1);
  }

  studyPlans = generatedPlans;
  localStorage.setItem('studyPlans', JSON.stringify(studyPlans));
  
  // Reset completed plans since new plan is created
  completedPlans = [];
  localStorage.setItem('completedPlans', JSON.stringify(completedPlans));

  showToast('공부 계획이 성공적으로 생성되었습니다!');
  renderPlans();
});

// Toggle Task Complete Status
const toggleTask = (taskId) => {
  const index = completedPlans.indexOf(taskId);
  if (index === -1) {
    completedPlans.push(taskId);
  } else {
    completedPlans.splice(index, 1);
  }
  localStorage.setItem('completedPlans', JSON.stringify(completedPlans));
  
  // Re-render and recalculate progress
  renderPlansOnly();
  updateProgress();
};

// Update Progress Bar
const updateProgress = () => {
  let totalTasks = 0;
  let completedCount = 0;

  studyPlans.forEach(day => {
    day.tasks.forEach(task => {
      totalTasks++;
      if (completedPlans.includes(task.id)) {
        completedCount++;
      }
    });
  });

  const percent = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  progressBar.style.width = `${percent}%`;
  progressPercent.innerText = `${percent}%`;
  progressCounts.innerText = `완료 ${completedCount}개 / 전체 ${totalTasks}개`;
};

// Render Plans (both Today's & Overall)
const renderPlans = () => {
  renderPlansOnly();
  updateProgress();
};

// Render Plans Logic
const renderPlansOnly = () => {
  const todayStr = getLocalDateString();
  
  // Set today date badge text
  todayDateBadge.innerText = todayStr;

  // Render Today's Plan
  const todayPlan = studyPlans.find(plan => plan.date === todayStr);
  todayPlanList.innerHTML = '';
  
  if (!todayPlan || todayPlan.tasks.length === 0) {
    todayPlanEmpty.style.display = 'flex';
  } else {
    todayPlanEmpty.style.display = 'none';
    todayPlan.tasks.forEach(task => {
      const isCompleted = completedPlans.includes(task.id);
      const todoDiv = document.createElement('div');
      todoDiv.className = `todo-item ${isCompleted ? 'completed' : ''}`;
      todoDiv.innerHTML = `
        <div class="todo-checkbox-wrapper">
          <input type="checkbox" class="todo-checkbox" ${isCompleted ? 'checked' : ''} aria-label="${escapeHtml(task.name)} 완료 상태 변경">
        </div>
        <div class="todo-content">
          <span class="todo-subject">${escapeHtml(task.name)}</span>
          <span class="todo-time">${task.hours} 시간</span>
        </div>
      `;
      
      // Click event for entire card or checkbox
      todoDiv.addEventListener('click', (e) => {
        // Prevent trigger double if checking checkbox specifically
        if (e.target.tagName !== 'INPUT') {
          const checkbox = todoDiv.querySelector('input');
          checkbox.checked = !checkbox.checked;
        }
        toggleTask(task.id);
      });

      todayPlanList.appendChild(todoDiv);
    });
  }

  // Render Overall Plan
  overallPlanList.innerHTML = '';
  if (studyPlans.length === 0) {
    planEmptyState.style.display = 'flex';
  } else {
    planEmptyState.style.display = 'none';
    
    studyPlans.forEach(day => {
      const dayNode = document.createElement('div');
      dayNode.className = 'timeline-day-node';
      
      // Check if all tasks in this day are done
      const allTasksDone = day.tasks.every(t => completedPlans.includes(t.id));
      if (allTasksDone) {
        dayNode.classList.add('all-done');
      }

      const dateHeader = document.createElement('div');
      dateHeader.className = 'timeline-date';
      dateHeader.innerHTML = `
        <span>${day.date}</span>
        ${allTasksDone ? '<span class="day-done-badge">완료</span>' : ''}
      `;
      dayNode.appendChild(dateHeader);

      const todosContainer = document.createElement('div');
      todosContainer.className = 'timeline-todos';

      day.tasks.forEach(task => {
        const isCompleted = completedPlans.includes(task.id);
        const todoDiv = document.createElement('div');
        todoDiv.className = `todo-item ${isCompleted ? 'completed' : ''}`;
        todoDiv.innerHTML = `
          <div class="todo-checkbox-wrapper">
            <input type="checkbox" class="todo-checkbox" ${isCompleted ? 'checked' : ''} aria-label="${escapeHtml(task.name)} 완료 상태 변경">
          </div>
          <div class="todo-content">
            <span class="todo-subject">${escapeHtml(task.name)}</span>
            <span class="todo-time">${task.hours} 시간</span>
          </div>
        `;

        todoDiv.addEventListener('click', (e) => {
          if (e.target.tagName !== 'INPUT') {
            const checkbox = todoDiv.querySelector('input');
            checkbox.checked = !checkbox.checked;
          }
          toggleTask(task.id);
        });

        todosContainer.appendChild(todoDiv);
      });

      dayNode.appendChild(todosContainer);
      overallPlanList.appendChild(dayNode);
    });
  }
};

// Initial Setup
const init = () => {
  initTheme();
  renderSubjects();
  
  // Set default values for settings inputs if they exist
  if (studySettings.startDate) {
    startDateInput.value = studySettings.startDate;
  } else {
    startDateInput.value = getLocalDateString();
  }
  
  if (studySettings.dailyHours) {
    dailyHoursInput.value = studySettings.dailyHours;
  }

  // Set min attribute for date inputs to avoid adding past exams
  const todayStr = getLocalDateString();
  examDateInput.min = todayStr;
  startDateInput.min = todayStr;

  renderPlans();
};

window.addEventListener('DOMContentLoaded', init);
