// Hotel booking rules and WhatsApp message. No page code, so Node can test it.
// Every Date here holds Penang wall-clock time in its UTC fields.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.HotelBooking = api;
})(typeof self === 'undefined' ? this : self, function () {
    const HOUR = 60 * 60 * 1000;
    const DAY = 24 * HOUR;
    const OPEN = 8;
    const CLOSE = 19;
    const SUNDAY = 0;
    const DAYS_AHEAD = 14;
    const WHATSAPP_NUMBER = '60164759137';

    const SPEEDS = {
        express: { label: 'Express', hours: 4, fold: 'RM15/kg', iron: 'from RM10/item' },
        same: { label: 'Same day', cutoff: 12, backBy: 20, fold: 'RM10/kg', iron: 'from RM8/item' },
        next: { label: 'Next day', hours: 24, fold: 'RM7.50/kg', iron: 'from RM6/item' },
        two: { label: '2 days', hours: 48, fold: 'RM5/kg', iron: 'from RM4/item' }
    };
    const SERVICES = { fold: 'Wash & Fold', iron: 'Wash & Ironing' };
    const AREAS = {
        north: { label: 'Batu Ferringhi to Gurney', fee: 'RM5' },
        georgetown: { label: 'Georgetown', fee: 'RM10' }
    };
    const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const penangNow = epochMs => new Date(epochMs + 8 * HOUR);

    function pickupHours(day, now) {
        const hours = [];
        for (let h = OPEN; h <= CLOSE; h++) {
            if (day.getTime() + h * HOUR > now.getTime()) hours.push(h);
        }
        return hours;
    }

    function pickupDays(now) {
        const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        const days = [];
        for (let i = 0; i < DAYS_AHEAD; i++) {
            const day = new Date(today + i * DAY);
            if (day.getUTCDay() !== SUNDAY && pickupHours(day, now).length) days.push(day);
        }
        return days;
    }

    // Latest pickup hour, or null if any pickup time works.
    function cutoffHour(speedId) {
        const { cutoff, hours } = SPEEDS[speedId];
        if (cutoff) return cutoff;
        return hours < 24 ? CLOSE - hours : null;
    }

    function isAvailable(speedId, hour) {
        const cutoff = cutoffHour(speedId);
        return cutoff === null || hour <= cutoff;
    }

    const priceText = (speedId, service) => SPEEDS[speedId][service];
    const formatDay = d => `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    const formatHour = h => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;

    function timeText(speedId) {
        const { cutoff, backBy, hours } = SPEEDS[speedId];
        return backBy ? `In by ${formatHour(cutoff)}, back by ${formatHour(backBy)}` : `${hours} hours`;
    }

    function returnText(pickup, speedId) {
        const { backBy, hours } = SPEEDS[speedId];
        const due = new Date(pickup.getTime() + (backBy ? backBy - pickup.getUTCHours() : hours) * HOUR);
        if (due.getUTCDay() === SUNDAY) {
            const monday = new Date(due.getTime() + DAY);
            return `We don't deliver on Sundays, so this comes back on ${formatDay(monday)}.`;
        }
        return `Back at your hotel before ${formatHour(due.getUTCHours())}, ${formatDay(due)}.`;
    }

    const makeRef = (random = Math.random) => `H-${1000 + Math.floor(random() * 9000)}`;

    function buildMessage(b) {
        const area = AREAS[b.area];
        const lines = [
            `Hi! I'd like a laundry pick up. (Ref ${b.ref})`,
            `Name: ${b.name}`,
            `Hotel: ${b.hotel}`,
            `Room Number: ${b.room}`,
            `Service: ${SERVICES[b.service]}, ${SPEEDS[b.speed].label.toLowerCase()} (${priceText(b.speed, b.service)})`
        ];
        if (b.service === 'iron' && b.hangers) lines.push('Hangers: Yes please (RM1 each)');
        lines.push(`Pickup: ${formatDay(b.pickup)}, ${formatHour(b.pickup.getUTCHours())}`);
        lines.push(`Delivery: ${area.fee} each way (${area.label})`);
        lines.push(`Payment: ${b.payment}`);
        if (b.notes) lines.push(`Notes: ${b.notes}`);
        lines.push('', 'Note to guest:');
        lines.push('- When you drop off your bag, take a photo of it and send it here.');
        if (b.payment === 'Cash') {
            lines.push('- Paying cash: put the money in a shorts or trouser pocket, take a photo of it and send it here. Your change comes back in the same pocket.');
        }
        return lines.join('\n');
    }

    const whatsappUrl = message => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    return {
        SPEEDS, penangNow, pickupDays, pickupHours, cutoffHour, isAvailable, priceText,
        timeText, returnText, formatDay, formatHour, makeRef, buildMessage, whatsappUrl
    };
});
