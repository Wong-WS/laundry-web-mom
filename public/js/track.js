// Sends each event to Umami once per page visit. Only event names and the random
// booking ref are sent, never form answers. Events wait here if Umami hasn't loaded yet.
(function (root) {
    function createTracker(target) {
        const seen = new Set();
        const waiting = [];

        return function track(name, data) {
            if (!seen.has(name)) {
                seen.add(name);
                waiting.push(data ? [name, data] : [name]);
            }
            if (!target.umami) return;
            while (waiting.length) {
                const next = waiting.shift();
                try {
                    target.umami.track(...next);
                } catch (error) {
                    // Analytics must never stop a booking.
                }
            }
        };
    }

    if (typeof module === 'object' && module.exports) module.exports = { createTracker };
    else root.createTracker = createTracker;
})(typeof self === 'undefined' ? this : self);
