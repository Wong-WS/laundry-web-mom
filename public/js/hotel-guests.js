// Hotel guest booking form. Rules and message text are in booking.js.
document.addEventListener('DOMContentLoaded', () => {
    const B = window.HotelBooking;
    const HOUR = 60 * 60 * 1000;
    const form = document.getElementById('bookForm');
    const fields = form.elements;
    const done = document.getElementById('done');
    const ref = B.makeRef();
    const track = window.createTracker(window);

    const now = () => B.penangNow(Date.now());
    const text = name => fields[name].value.trim();
    const day = () => new Date(Number(fields.day.value));
    // Same day has no time to choose: the bag must be ready by the cut-off.
    const pickupHour = () => (fields.speed.value === 'same' ? B.cutoffHour('same') : Number(fields.time.value));
    const pickup = () => new Date(day().getTime() + pickupHour() * HOUR);

    function fillSelect(select, options) {
        const previous = select.value;
        select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
        if (options.some(([value]) => String(value) === previous)) select.value = previous;
    }

    function dayLabel(day) {
        const daysAway = Math.ceil((day.getTime() - now().getTime()) / (24 * HOUR));
        const prefix = ['Today, ', 'Tomorrow, '][daysAway] || '';
        return prefix + B.formatDay(day);
    }

    function updateDays() {
        fillSelect(fields.day, B.pickupDays(now()).map(day => [day.getTime(), dayLabel(day)]));
    }

    function updateTimes() {
        const hours = B.pickupHours(day(), now(), fields.speed.value);
        fillSelect(fields.time, hours.map(hour => [hour, B.formatHour(hour)]));
    }

    function closedText(speedId) {
        return speedId === 'same'
            ? 'Too late for today: leave it before 12pm'
            : `Too late for today: needs pickup by ${B.formatHour(B.cutoffHour(speedId))}`;
    }

    // Closes speeds that are past their cut-off, then refreshes the times.
    // Runs only when the day or speed changes, or the pickup has passed.
    // Running on every change could quietly alter the guest's booking.
    function updatePickup() {
        for (const input of fields.speed) {
            input.disabled = !B.isAvailable(input.value, day(), now());
            if (input.disabled && input.checked) fields.speed.value = 'next';
        }
        updateTimes();
    }

    function updateSpeedText() {
        for (const input of fields.speed) {
            input.parentElement.querySelector('small').textContent = input.disabled
                ? closedText(input.value)
                : `${B.SPEEDS[input.value].time}, ${B.priceText(input.value, fields.service.value)}`;
        }
        document.getElementById('returnTime').textContent = B.returnText(pickup(), fields.speed.value);
    }

    function updateOptionalFields() {
        const ironing = fields.service.value === 'iron';
        document.getElementById('hangersField').hidden = !ironing;
        document.getElementById('someIroning').hidden = ironing;
        const sameDay = fields.speed.value === 'same';
        document.getElementById('timeField').hidden = sameDay;
        document.getElementById('sameDayNote').hidden = !sameDay;
        const cash = fields.payment.value === 'Cash';
        document.getElementById('cashFields').hidden = !cash;
        document.getElementById('cashStep').hidden = !cash;
    }

    function update() {
        updateSpeedText();
        updateOptionalFields();
    }

    function clearError(field) {
        document.getElementById(`${field.id}-error`)?.remove();
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
    }

    function showError(field, message) {
        clearError(field);
        const error = document.createElement('p');
        error.className = 'field-error';
        error.id = `${field.id}-error`;
        error.textContent = message;
        field.after(error);
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', error.id);
    }

    const emptyRequired = () => [...fields].filter(field => field.required && !field.value.trim());

    // The page may have been open for hours, so check the time again before sending.
    function pickupHasPassed() {
        const open = B.pickupHours(day(), now(), fields.speed.value);
        if (open.includes(pickupHour())) return false;
        const speedBefore = fields.speed.value;
        updateDays();
        updatePickup();
        update();
        let message = 'That pickup time has passed. Please choose another.';
        if (fields.speed.value !== speedBefore) {
            message += ` ${B.SPEEDS[speedBefore].label} can't be done that late, so we've selected Next day.`;
        }
        const field = fields.speed.value === 'same' ? fields.day : fields.time;
        showError(field, message);
        field.focus();
        return true;
    }

    function trackProgress() {
        track('hotel_form_start');
        if (!emptyRequired().length) track('hotel_form_complete');
    }

    form.addEventListener('input', event => {
        if (event.target.id) clearError(event.target);
        updateOptionalFields();
        trackProgress();
    });
    form.addEventListener('change', event => {
        if (event.target === fields.day || event.target.name === 'speed') {
            clearError(fields.time);
            updatePickup();
        }
        update();
        trackProgress();
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        update(); // browsers can restore answers without a change event
        const missing = emptyRequired();
        missing.forEach(field => showError(field, field.dataset.error));
        if (missing.length) {
            missing[0].focus();
            return;
        }
        if (pickupHasPassed()) return;

        const message = B.buildMessage({
            ref,
            name: text('name'),
            room: text('room'),
            hotel: text('hotel'),
            area: fields.area.value,
            service: fields.service.value,
            speed: fields.speed.value,
            hangers: fields.hangers.checked,
            pickup: pickup(),
            payment: fields.payment.value,
            notes: text('notes')
        });
        const url = B.whatsappUrl(message);
        trackProgress();
        track('hotel_form_whatsapp', { ref });
        document.getElementById('message').textContent = message;
        document.getElementById('waLink').href = url;
        window.open(url, '_blank');

        form.hidden = true;
        done.hidden = false;
        done.scrollIntoView();
        document.getElementById('doneTitle').focus({ preventScroll: true });
    });

    new IntersectionObserver((entries, observer) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        track('hotel_form_view');
        observer.disconnect();
    }).observe(form);

    updateDays();
    updatePickup();
    update();
    document.getElementById('submitBtn').disabled = false;
    document.getElementById('formFallback').hidden = true;
});
