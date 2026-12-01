// --- КОНФИГУРАЦИЯ ---
const API_URL = 'http://127.0.0.1:8000/api';
let currentUserId = localStorage.getItem('taskflow_user_id') || null;

// --- ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ---
const navButtons = document.querySelectorAll('.nav-btn');
const tabSections = document.querySelectorAll('.tab-section');

navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        navButtons.forEach(b => b.classList.remove('active'));
        tabSections.forEach(sec => sec.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${targetTab}`).classList.add('active');
        
        if (targetTab === 'progress') {
            updateProgress();
        }
    });
});

// --- ДАННЫЕ (ЗАГРУЗКА С СЕРВЕРА) ---
let tasks = [];
let habits = [];

async function loadData() {
    if (!currentUserId) return; 
    
    try {
        const tasksRes = await fetch(`${API_URL}/tasks/${currentUserId}`);
        const habitsRes = await fetch(`${API_URL}/habits/${currentUserId}`);
        
        if (tasksRes.ok) tasks = await tasksRes.json();
        if (habitsRes.ok) habits = await habitsRes.json();
        
        renderTasks();
        renderHabits();
        updateProgress();
    } catch (error) {
        console.error("Ошибка загрузки данных с сервера:", error);
    }
}

// --- ФИЛЬТР ДАТЫ И ЗАДАЧИ ---
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskDateInput = document.getElementById('task-date');
const taskList = document.getElementById('task-list');
const filterDateInput = document.getElementById('filter-date');
const clearFilterBtn = document.getElementById('clear-filter');

taskDateInput.valueAsDate = new Date();

function renderTasks() {
    taskList.innerHTML = '';
    
    // Если пользователь не вошел, показываем заглушку
    if (!currentUserId) {
        taskList.innerHTML = '<li style="color: var(--text-muted); justify-content: center;">Войдите, чтобы увидеть свои задачи</li>';
        return;
    }

    const selectedFilterDate = filterDateInput.value;
    const filteredTasks = selectedFilterDate
        ? tasks.filter(t => t.date === selectedFilterDate)
        : tasks;

    if (filteredTasks.length === 0) {
        taskList.innerHTML = '<li style="color: var(--text-muted); justify-content: center;">Задач пока нет</li>';
        return;
    }

    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.innerHTML = `
            <label class="item-left">
                <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${task.id})">
                <span class="${task.done ? 'item-done' : ''}">${task.text}</span>
            </label>
            <div style="display: flex; align-items: center; gap: 8px;">
                <span class="task-date-tag">📅 ${task.date}</span>
                <button class="delete-btn" onclick="deleteTask(${task.id})">✕</button>
            </div>
        `;
        taskList.appendChild(li);
    });
}

taskForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (!currentUserId) return alert("Сначала войдите в систему!");
    
    const text = taskInput.value.trim();
    const date = taskDateInput.value;
    if (!text || !date) return;

    try {
        const res = await fetch(`${API_URL}/tasks/${currentUserId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, date, done: false })
        });
        if (res.ok) {
            const newTask = await res.json();
            tasks.push(newTask);
            taskInput.value = '';
            renderTasks();
            updateProgress();
        }
    } catch (e) { console.error(e); }
});

window.toggleTask = async function(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    try {
        await fetch(`${API_URL}/tasks/${currentUserId}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...task, done: !task.done })
        });
        task.done = !task.done;
        renderTasks();
        updateProgress();
    } catch (e) { console.error(e); }
};

window.deleteTask = async function(id) {
    if (!confirm("Удалить задачу?")) return;
    try {
        await fetch(`${API_URL}/tasks/${currentUserId}/${id}`, { method: 'DELETE' });
        tasks = tasks.filter(t => t.id !== id);
        renderTasks();
        updateProgress();
    } catch (e) { console.error(e); }
};

filterDateInput.addEventListener('change', renderTasks);
clearFilterBtn.addEventListener('click', () => {
    filterDateInput.value = '';
    renderTasks();
});

// --- ПРИВЫЧКИ ---
const habitForm = document.getElementById('habit-form');
const habitInput = document.getElementById('habit-input');
const habitList = document.getElementById('habit-list');

function renderHabits() {
    habitList.innerHTML = '';

    // Если пользователь не вошел, показываем заглушку
    if (!currentUserId) {
        habitList.innerHTML = '<li style="color: var(--text-muted); justify-content: center;">Войдите, чтобы увидеть свои привычки</li>';
        return;
    }

    if (habits.length === 0) {
        habitList.innerHTML = '<li style="color: var(--text-muted); justify-content: center;">Привычек пока нет</li>';
        return;
    }

    habits.forEach(habit => {
        const li = document.createElement('li');
        li.innerHTML = `
            <label class="item-left">
                <input type="checkbox" ${habit.done ? 'checked' : ''} onchange="toggleHabit(${habit.id})">
                <span class="${habit.done ? 'item-done' : ''}">${habit.text}</span>
            </label>
            <button class="delete-btn" onclick="deleteHabit(${habit.id})">✕</button>
        `;
        habitList.appendChild(li);
    });
}

habitForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (!currentUserId) return alert("Сначала войдите в систему!");
    
    const text = habitInput.value.trim();
    if (!text) return;

    try {
        const res = await fetch(`${API_URL}/habits/${currentUserId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, done: false })
        });
        if (res.ok) {
            const newHabit = await res.json();
            habits.push(newHabit);
            habitInput.value = '';
            renderHabits();
            updateProgress();
        }
    } catch (e) { console.error(e); }
});

window.toggleHabit = async function(id) {
    const habit = habits.find(h => h.id === id);
    if (!habit) return;
    
    try {
        await fetch(`${API_URL}/habits/${currentUserId}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...habit, done: !habit.done })
        });
        habit.done = !habit.done;
        renderHabits();
        updateProgress();
    } catch (e) { console.error(e); }
};

window.deleteHabit = async function(id) {
    if (!confirm("Удалить привычку?")) return;
    try {
        await fetch(`${API_URL}/habits/${currentUserId}/${id}`, { method: 'DELETE' });
        habits = habits.filter(h => h.id !== id);
        renderHabits();
        updateProgress();
    } catch (e) { console.error(e); }
};

// --- ПРОГРЕСС ---
function updateProgress() {
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter(t => t.done).length;
    const taskPercent = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

    document.getElementById('tasks-stat-text').textContent = `${doneTasks} из ${totalTasks} (${taskPercent}%)`;
    document.getElementById('tasks-progress-bar').style.width = `${taskPercent}%`;

    const totalHabits = habits.length;
    const doneHabits = habits.filter(h => h.done).length;
    const habitPercent = totalHabits ? Math.round((doneHabits / totalHabits) * 100) : 0;

    document.getElementById('habits-stat-text').textContent = `${doneHabits} из ${totalHabits} (${habitPercent}%)`;
    document.getElementById('habits-progress-bar').style.width = `${habitPercent}%`;
}

// --- НАСТРОЙКИ И ТЕМА ---
const themeToggleBtn = document.getElementById('theme-toggle');
const resetDataBtn = document.getElementById('reset-data');

if (localStorage.getItem('taskflow_theme') === 'dark') {
    document.body.classList.add('dark-theme');
    themeToggleBtn.textContent = 'Включить светлую тему';
}

themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('taskflow_theme', isDark ? 'dark' : 'light');
    themeToggleBtn.textContent = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';
});

resetDataBtn.addEventListener('click', async () => {
    if (!currentUserId) return;
    if (confirm('Точно удалить все задачи и привычки?')) {
        for (const t of tasks) await fetch(`${API_URL}/tasks/${currentUserId}/${t.id}`, { method: 'DELETE' });
        for (const h of habits) await fetch(`${API_URL}/habits/${currentUserId}/${h.id}`, { method: 'DELETE' });
        tasks = []; 
        habits = [];
        renderTasks(); 
        renderHabits(); 
        updateProgress();
    }
});

// --- АВТОРИЗАЦИЯ И КНОПКА ВХОДА ---
const dialog = document.getElementById('login-dialog');
const authBtn = document.getElementById('auth-btn');

function updateAuthUI() {
    if (currentUserId) {
        authBtn.textContent = 'Выйти';
        authBtn.onclick = () => {
            localStorage.removeItem('taskflow_user_id');
            location.reload();
        };
    } else {
        authBtn.textContent = 'Войти';
        authBtn.onclick = () => dialog.showModal();
    }
}

document.getElementById('close-dialog').onclick = () => dialog.close();

document.getElementById('login-form').onsubmit = async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-input').value;
    const password = document.getElementById('pass-input').value;

    try {
        let res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (!res.ok) {
            res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            if (!res.ok) throw new Error("Ошибка регистрации");
            
            res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
        }

        const data = await res.json();
        currentUserId = data.user_id;
        localStorage.setItem('taskflow_user_id', currentUserId);
        
        dialog.close();
        alert("Успешный вход!");
        updateAuthUI();
        loadData();
        
    } catch (error) {
        alert("Ошибка: " + error.message);
    }
};

// --- ПЕРВЫЙ ЗАПУСК ПРИ ЗАГРУЗКЕ СТРАНИЦЫ ---
updateAuthUI();

if (currentUserId) {
    loadData();
} else {
    renderTasks(); // Они теперь покажут "Войдите, чтобы увидеть..."
    renderHabits();
    updateProgress();
}
