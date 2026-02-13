(function () {
    'use strict';

    // ==================== Constants ====================
    const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    const START_HOUR = 7;
    const END_HOUR = 22;
    const HOUR_HEIGHT = 60;
    const STORAGE_EVENTS_KEY = 'weekly_schedule_events';
    const STORAGE_ROLES_KEY = 'weekly_schedule_roles';

    // ==================== State ====================
    let events = loadFromStorage(STORAGE_EVENTS_KEY, getSampleEvents());
    let roles = loadFromStorage(STORAGE_ROLES_KEY, getSampleRoles());
    let dragState = null;

    // ==================== Storage ====================
    function loadFromStorage(key, fallback) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;
        } catch {
            return fallback;
        }
    }

    function saveEvents() {
        localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(events));
    }

    function saveRoles() {
        localStorage.setItem(STORAGE_ROLES_KEY, JSON.stringify(roles));
    }

    // ==================== Sample Data ====================
    function getSampleEvents() {
        return [
            { id: '1', name: 'ישיבת צוות', day: 0, start: '09:00', end: '10:30', color: '#4a90d9' },
            { id: '2', name: 'הדרכה', day: 1, start: '11:00', end: '12:30', color: '#27ae60' },
            { id: '3', name: 'סקירת פרויקט', day: 2, start: '14:00', end: '15:00', color: '#e67e22' },
            { id: '4', name: 'פגישת לקוח', day: 3, start: '10:00', end: '11:00', color: '#8e44ad' },
            { id: '5', name: 'סיעור מוחות', day: 4, start: '08:00', end: '09:30', color: '#e74c3c' },
            { id: '6', name: 'תכנון שבועי', day: 0, start: '13:00', end: '14:00', color: '#16a085' },
        ];
    }

    function getSampleRoles() {
        return [
            { id: '1', name: 'דוד כהן', title: 'מנכ"ל', phone: '050-1234567', email: 'david@example.com', importance: 10 },
            { id: '2', name: 'שרה לוי', title: 'סמנכ"ל תפעול', phone: '050-2345678', email: 'sarah@example.com', importance: 9 },
            { id: '3', name: 'יוסי אברהם', title: 'מנהל פיתוח', phone: '050-3456789', email: 'yossi@example.com', importance: 8 },
            { id: '4', name: 'רחל מזרחי', title: 'מנהלת שיווק', phone: '050-4567890', email: 'rachel@example.com', importance: 7 },
            { id: '5', name: 'אבי גולן', title: 'מנהל כספים', phone: '050-5678901', email: 'avi@example.com', importance: 8 },
            { id: '6', name: 'מיכל דביר', title: 'ראש צוות QA', phone: '050-6789012', email: 'michal@example.com', importance: 6 },
            { id: '7', name: 'עמית שלום', title: 'מפתח בכיר', phone: '050-7890123', email: 'amit@example.com', importance: 5 },
            { id: '8', name: 'נועה ברק', title: 'מעצבת UX', phone: '050-8901234', email: 'noa@example.com', importance: 5 },
            { id: '9', name: 'תומר רוזן', title: 'DevOps', phone: '050-9012345', email: 'tomer@example.com', importance: 6 },
            { id: '10', name: 'הדס פרץ', title: 'מנהלת HR', phone: '050-0123456', email: 'hadas@example.com', importance: 4 },
        ];
    }

    // ==================== Utility ====================
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    function timeToMinutes(time) {
        const [h, m] = time.split(':').map(Number);
        return h * 60 + m;
    }

    function timeToPosition(time) {
        const minutes = timeToMinutes(time);
        const startMinutes = START_HOUR * 60;
        return ((minutes - startMinutes) / 60) * HOUR_HEIGHT;
    }

    function positionToTime(y) {
        const totalMinutes = START_HOUR * 60 + (y / HOUR_HEIGHT) * 60;
        const rounded = Math.round(totalMinutes / 15) * 15;
        const h = Math.floor(rounded / 60);
        const m = rounded % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    function getImportanceColor(level) {
        const colors = {
            1: '#95a5a6', 2: '#7f8c8d', 3: '#27ae60', 4: '#2ecc71',
            5: '#f39c12', 6: '#e67e22', 7: '#e74c3c', 8: '#c0392b',
            9: '#8e44ad', 10: '#6c3483'
        };
        return colors[level] || '#95a5a6';
    }

    // ==================== Schedule Rendering ====================
    function buildScheduleGrid() {
        const container = document.querySelector('.schedule-container');
        const timeCol = container.querySelector('.time-column');

        // Time labels
        for (let h = START_HOUR; h < END_HOUR; h++) {
            const label = document.createElement('div');
            label.className = 'time-slot-label';
            label.textContent = `${String(h).padStart(2, '0')}:00`;
            timeCol.appendChild(label);
        }

        // Day columns
        DAYS.forEach(function (dayName, dayIndex) {
            const col = document.createElement('div');
            col.className = 'day-column';
            col.dataset.day = dayIndex;

            const header = document.createElement('div');
            header.className = 'day-header';
            header.textContent = dayName;
            col.appendChild(header);

            // Hour slots (background grid)
            for (let h = START_HOUR; h < END_HOUR; h++) {
                const slot = document.createElement('div');
                slot.className = 'hour-slot';
                slot.dataset.hour = h;
                col.appendChild(slot);
            }

            // Events overlay area
            const eventsArea = document.createElement('div');
            eventsArea.className = 'day-events-area';
            eventsArea.dataset.day = dayIndex;
            col.appendChild(eventsArea);

            container.appendChild(col);
        });
    }

    function renderEvents() {
        document.querySelectorAll('.day-events-area').forEach(function (area) {
            area.innerHTML = '';
        });

        events.forEach(function (evt) {
            const area = document.querySelector(`.day-events-area[data-day="${evt.day}"]`);
            if (!area) return;

            const top = timeToPosition(evt.start);
            const bottom = timeToPosition(evt.end);
            const height = bottom - top;

            const block = document.createElement('div');
            block.className = 'event-block';
            block.dataset.eventId = evt.id;
            block.style.top = top + 'px';
            block.style.height = Math.max(height, 20) + 'px';
            block.style.backgroundColor = evt.color;
            block.draggable = true;

            block.innerHTML =
                '<div class="event-title">' + escapeHtml(evt.name) + '</div>' +
                '<div class="event-time">' + evt.start + ' - ' + evt.end + '</div>';

            // Click to edit
            block.addEventListener('click', function (e) {
                if (!dragState || !dragState.moved) {
                    openEventModal(evt);
                }
            });

            // Drag start
            block.addEventListener('dragstart', function (e) {
                dragState = {
                    eventId: evt.id,
                    startY: e.clientY,
                    origTop: top,
                    origDay: evt.day,
                    moved: false
                };
                block.classList.add('dragging');
                e.dataTransfer.setData('text/plain', evt.id);
                e.dataTransfer.effectAllowed = 'move';

                // Make drag image semi-transparent
                requestAnimationFrame(function () {
                    block.style.opacity = '0.5';
                });
            });

            block.addEventListener('dragend', function () {
                block.classList.remove('dragging');
                block.style.opacity = '';
                document.querySelectorAll('.drop-indicator').forEach(function (el) { el.remove(); });
                dragState = null;
            });

            area.appendChild(block);
        });
    }

    function escapeHtml(str) {
        var div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    // ==================== Drag & Drop ====================
    function setupDragDrop() {
        document.querySelectorAll('.day-events-area').forEach(function (area) {
            area.addEventListener('dragover', function (e) {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';

                if (dragState) {
                    dragState.moved = true;
                }

                // Show drop indicator
                var rect = area.getBoundingClientRect();
                var y = e.clientY - rect.top;
                var snappedY = Math.round(y / (HOUR_HEIGHT / 4)) * (HOUR_HEIGHT / 4);

                area.querySelectorAll('.drop-indicator').forEach(function (el) { el.remove(); });
                var indicator = document.createElement('div');
                indicator.className = 'drop-indicator';
                indicator.style.top = snappedY + 'px';
                area.appendChild(indicator);
            });

            area.addEventListener('dragleave', function () {
                area.querySelectorAll('.drop-indicator').forEach(function (el) { el.remove(); });
            });

            area.addEventListener('drop', function (e) {
                e.preventDefault();
                area.querySelectorAll('.drop-indicator').forEach(function (el) { el.remove(); });

                var eventId = e.dataTransfer.getData('text/plain');
                var evt = events.find(function (ev) { return ev.id === eventId; });
                if (!evt) return;

                var newDay = parseInt(area.dataset.day);
                var rect = area.getBoundingClientRect();
                var y = e.clientY - rect.top;
                var snappedY = Math.round(y / (HOUR_HEIGHT / 4)) * (HOUR_HEIGHT / 4);

                // Calculate duration to preserve it
                var duration = timeToMinutes(evt.end) - timeToMinutes(evt.start);
                var newStartTime = positionToTime(snappedY);
                var newStartMinutes = timeToMinutes(newStartTime);
                var newEndMinutes = newStartMinutes + duration;

                // Clamp to schedule bounds
                var maxMinutes = END_HOUR * 60;
                if (newEndMinutes > maxMinutes) {
                    newEndMinutes = maxMinutes;
                    newStartMinutes = newEndMinutes - duration;
                }
                if (newStartMinutes < START_HOUR * 60) {
                    newStartMinutes = START_HOUR * 60;
                    newEndMinutes = newStartMinutes + duration;
                }

                var newStart = `${String(Math.floor(newStartMinutes / 60)).padStart(2, '0')}:${String(newStartMinutes % 60).padStart(2, '0')}`;
                var newEnd = `${String(Math.floor(newEndMinutes / 60)).padStart(2, '0')}:${String(newEndMinutes % 60).padStart(2, '0')}`;

                evt.day = newDay;
                evt.start = newStart;
                evt.end = newEnd;

                saveEvents();
                renderEvents();
                setupDragDrop();
            });
        });
    }

    // ==================== Event Modal ====================
    function openEventModal(evt) {
        var modal = document.getElementById('event-modal');
        var form = document.getElementById('event-form');
        var title = document.getElementById('event-modal-title');
        var deleteBtn = document.getElementById('delete-event-btn');

        form.reset();

        if (evt) {
            title.textContent = 'ערוך אירוע';
            document.getElementById('event-id').value = evt.id;
            document.getElementById('event-name').value = evt.name;
            document.getElementById('event-day').value = evt.day;
            document.getElementById('event-start').value = evt.start;
            document.getElementById('event-end').value = evt.end;
            document.getElementById('event-color').value = evt.color;
            deleteBtn.style.display = 'block';
        } else {
            title.textContent = 'הוסף אירוע';
            document.getElementById('event-id').value = '';
            deleteBtn.style.display = 'none';
        }

        modal.classList.add('active');
    }

    function closeEventModal() {
        document.getElementById('event-modal').classList.remove('active');
    }

    // ==================== Role Modal ====================
    function openRoleModal(role) {
        var modal = document.getElementById('role-modal');
        var form = document.getElementById('role-form');
        var title = document.getElementById('role-modal-title');
        var deleteBtn = document.getElementById('delete-role-btn');
        var rangeInput = document.getElementById('role-importance');
        var valueDisplay = document.getElementById('importance-value');

        form.reset();

        if (role) {
            title.textContent = 'ערוך בעל תפקיד';
            document.getElementById('role-id').value = role.id;
            document.getElementById('role-name').value = role.name;
            document.getElementById('role-title').value = role.title;
            document.getElementById('role-phone').value = role.phone || '';
            document.getElementById('role-email').value = role.email || '';
            rangeInput.value = role.importance;
            valueDisplay.textContent = role.importance;
            valueDisplay.className = 'importance-badge importance-' + role.importance;
            deleteBtn.style.display = 'block';
        } else {
            title.textContent = 'הוסף בעל תפקיד';
            document.getElementById('role-id').value = '';
            rangeInput.value = 5;
            valueDisplay.textContent = '5';
            valueDisplay.className = 'importance-badge importance-5';
            deleteBtn.style.display = 'none';
        }

        modal.classList.add('active');
    }

    function closeRoleModal() {
        document.getElementById('role-modal').classList.remove('active');
    }

    // ==================== Roles Rendering ====================
    function renderRoles() {
        var searchTerm = document.getElementById('search-input').value.trim().toLowerCase();
        var importanceFilter = document.getElementById('importance-filter').value;
        var sortOrder = document.getElementById('sort-order').value;
        var list = document.getElementById('roles-list');

        var filtered = roles.filter(function (r) {
            var matchesSearch = !searchTerm ||
                r.name.toLowerCase().includes(searchTerm) ||
                r.title.toLowerCase().includes(searchTerm) ||
                (r.phone && r.phone.includes(searchTerm)) ||
                (r.email && r.email.toLowerCase().includes(searchTerm));

            var matchesImportance = importanceFilter === 'all' || r.importance === parseInt(importanceFilter);

            return matchesSearch && matchesImportance;
        });

        // Sort
        filtered.sort(function (a, b) {
            if (sortOrder === 'desc') return b.importance - a.importance;
            if (sortOrder === 'asc') return a.importance - b.importance;
            return a.name.localeCompare(b.name, 'he');
        });

        if (filtered.length === 0) {
            list.innerHTML = '<div class="no-results">לא נמצאו תוצאות</div>';
            return;
        }

        list.innerHTML = filtered.map(function (role) {
            return '<div class="role-card importance-border-' + role.importance + '" data-role-id="' + role.id + '">' +
                '<div class="role-header">' +
                    '<div>' +
                        '<div class="role-name">' + escapeHtml(role.name) + '</div>' +
                        '<div class="role-position">' + escapeHtml(role.title) + '</div>' +
                    '</div>' +
                    '<span class="importance-badge importance-' + role.importance + '">' + role.importance + '</span>' +
                '</div>' +
                '<div class="role-contact">' +
                    (role.phone ? '<div>&#128222; ' + escapeHtml(role.phone) + '</div>' : '') +
                    (role.email ? '<div>&#9993; ' + escapeHtml(role.email) + '</div>' : '') +
                '</div>' +
            '</div>';
        }).join('');

        // Click to edit
        list.querySelectorAll('.role-card').forEach(function (card) {
            card.addEventListener('click', function () {
                var role = roles.find(function (r) { return r.id === card.dataset.roleId; });
                if (role) openRoleModal(role);
            });
        });
    }

    // ==================== Event Handlers ====================
    function init() {
        buildScheduleGrid();
        renderEvents();
        setupDragDrop();
        renderRoles();

        // Navigation
        document.querySelectorAll('.nav-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('active'); });
                document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
                btn.classList.add('active');
                document.getElementById(btn.dataset.section + '-section').classList.add('active');
            });
        });

        // Add Event button
        document.getElementById('add-event-btn').addEventListener('click', function () {
            openEventModal(null);
        });

        // Event form submit
        document.getElementById('event-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var id = document.getElementById('event-id').value;
            var eventData = {
                id: id || generateId(),
                name: document.getElementById('event-name').value,
                day: parseInt(document.getElementById('event-day').value),
                start: document.getElementById('event-start').value,
                end: document.getElementById('event-end').value,
                color: document.getElementById('event-color').value
            };

            if (timeToMinutes(eventData.end) <= timeToMinutes(eventData.start)) {
                alert('שעת הסיום חייבת להיות אחרי שעת ההתחלה');
                return;
            }

            if (id) {
                var idx = events.findIndex(function (ev) { return ev.id === id; });
                if (idx !== -1) events[idx] = eventData;
            } else {
                events.push(eventData);
            }

            saveEvents();
            renderEvents();
            setupDragDrop();
            closeEventModal();
        });

        // Delete event
        document.getElementById('delete-event-btn').addEventListener('click', function () {
            var id = document.getElementById('event-id').value;
            if (id && confirm('למחוק את האירוע?')) {
                events = events.filter(function (ev) { return ev.id !== id; });
                saveEvents();
                renderEvents();
                setupDragDrop();
                closeEventModal();
            }
        });

        // Add Role button
        document.getElementById('add-role-btn').addEventListener('click', function () {
            openRoleModal(null);
        });

        // Role form submit
        document.getElementById('role-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var id = document.getElementById('role-id').value;
            var roleData = {
                id: id || generateId(),
                name: document.getElementById('role-name').value,
                title: document.getElementById('role-title').value,
                phone: document.getElementById('role-phone').value,
                email: document.getElementById('role-email').value,
                importance: parseInt(document.getElementById('role-importance').value)
            };

            if (id) {
                var idx = roles.findIndex(function (r) { return r.id === id; });
                if (idx !== -1) roles[idx] = roleData;
            } else {
                roles.push(roleData);
            }

            saveRoles();
            renderRoles();
            closeRoleModal();
        });

        // Delete role
        document.getElementById('delete-role-btn').addEventListener('click', function () {
            var id = document.getElementById('role-id').value;
            if (id && confirm('למחוק את בעל התפקיד?')) {
                roles = roles.filter(function (r) { return r.id !== id; });
                saveRoles();
                renderRoles();
                closeRoleModal();
            }
        });

        // Importance slider live update
        document.getElementById('role-importance').addEventListener('input', function () {
            var val = this.value;
            var badge = document.getElementById('importance-value');
            badge.textContent = val;
            badge.className = 'importance-badge importance-' + val;
        });

        // Search and filter
        document.getElementById('search-input').addEventListener('input', renderRoles);
        document.getElementById('importance-filter').addEventListener('change', renderRoles);
        document.getElementById('sort-order').addEventListener('change', renderRoles);

        // Close modals
        document.querySelectorAll('.close-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                closeEventModal();
                closeRoleModal();
            });
        });

        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(function (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal) {
                    closeEventModal();
                    closeRoleModal();
                }
            });
        });

        // Escape key to close modals
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                closeEventModal();
                closeRoleModal();
            }
        });
    }

    // Start the app
    document.addEventListener('DOMContentLoaded', init);
})();
