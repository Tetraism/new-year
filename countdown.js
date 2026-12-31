(() => {
    const byId = id => document.getElementById(id);
    const units = ['days', 'hours', 'minutes', 'seconds'].map(byId);
    const fx = window.fireworks;
    const pop = byId('pop');
    const track = (name, params) => window.gtag?.('event', name, params);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const greetings = ['Happy New Year!', 'Welcome to', 'Cheers to', 'Here’s to'];
    let celebratingSince = 0;
    let mode;
    let wakeup;
    let fountainTimer;
    let reveal = [];

    let soundOn = true;
    pop.volume = 0.4;
    function playSound() {
        if (!soundOn) return;
        pop.currentTime = 0;
        pop.play().catch(() => {}); // Browser audio policies can block playback.
    }

    let awake = false;
    let screenLock;
    function keepAwake(wanted) {
        if (wanted === awake) return;
        awake = wanted;
        // Browsers can refuse the lock, for example on low battery.
        if (wanted) screenLock = navigator.wakeLock?.request('screen').catch(() => {});
        else screenLock?.then(lock => lock?.release());
    }

    // Offline snapshot of Tetraism/calendar logic.json and logic.js (v2.2.0).
    // Year 0 starts on Jan 13, 2026. Leap years follow the corresponding
    // Gregorian year, so each subsequent year also starts on Jan 13.
    const epochYear = 2026;
    const perMinute = 144;
    const perHour = 144 * perMinute;
    const perDay = 12 * perHour;
    const offset = 64886;
    const dayMs = 86400000;
    const startSeconds = Math.round(offset * 86400 / perDay);
    const buttons = byId('calendar').querySelectorAll('button');
    let calendar = new URLSearchParams(location.search).get('calendar');
    if (!calendar) {
        try { calendar = localStorage.getItem('newYearCalendar'); } catch {}
    }
    if (calendar !== 'gregorian') calendar = 'tetra';
    // Separate event names, so Analytics counts each calendar without custom dimensions.
    const trackCalendar = () => window.gtag?.('event', 'calendar_' + calendar);
    trackCalendar();

    function selectCalendar(value) {
        calendar = value;
        for (const button of buttons) {
            button.setAttribute('aria-pressed', button.value === calendar);
        }
        mode = undefined;
        update();
    }

    for (const button of buttons) {
        button.addEventListener('click', event => {
            if (event?.detail) button.blur();
            if (button.value === calendar) return;
            selectCalendar(button.value);
            trackCalendar();
            try { localStorage.setItem('newYearCalendar', calendar); } catch {}
            const url = new URL(location.href);
            url.searchParams.set('calendar', calendar);
            try { history.replaceState(null, '', url); } catch {}
        });
    }

    function targetFor(date) {
        const tetra = calendar === 'tetra';
        const day = tetra ? 13 : 1;
        const start = tetra ? startSeconds : 0;
        let year = date.getFullYear();
        // Keep the greeting for one local calendar day starting at clock zero.
        if (date >= new Date(year, 0, day + 1, 0, 0, start)) year++;
        return {
            year: tetra ? year - epochYear : year,
            instant: new Date(year, 0, day, 0, 0, start),
        };
    }

    function splitTime(seconds) {
        return [
            Math.floor(seconds / perDay),
            Math.floor(seconds / perHour) % 12,
            Math.floor(seconds / perMinute) % 144,
            seconds % perMinute,
        ].map((value, index) => String(value).padStart(index < 2 ? 2 : 3, '0'));
    }

    function showTime(seconds) {
        splitTime(seconds).forEach((text, index) => {
            const element = units[index];
            if (element.textContent !== text) element.textContent = text;
            element.classList.toggle('long', text.length > 2);
        });
    }

    function showDigit(seconds) {
        const digit = byId('digit');
        if (digit.textContent === String(seconds)) return;
        digit.textContent = seconds;
        if (!reduced.matches) {
            digit.animate([
                { transform: 'scale(.76)', opacity: .6 },
                { transform: 'scale(1.08)', offset: .5 },
                { transform: 'scale(1)', opacity: 1 },
            ], { duration: 280, easing: 'ease-out' });
            fx.burst(innerWidth * (seconds % 2 ? .78 : .22), innerHeight * .36);
        }
        playSound();
    }

    function celebrate() {
        fx.show();
        playSound();
        if (reduced.matches) return;
        for (const [key, fountain] of Object.entries(fountains)) {
            fx.fountain('midnight' + key, () => nozzle(fountain));
        }
        fountainTimer = setTimeout(() => {
            for (const key of Object.keys(fountains)) fx.stopFountain('midnight' + key);
        }, 4200);
        const year = byId('year');
        fx.writeYear(year.textContent, year);
        const fade = [{ opacity: 0 }, { opacity: 1 }];
        const timing = { duration: 650, delay: 1750, fill: 'backwards' };
        reveal = [
            year.animate(fade, timing),
            year.parentNode.animate(fade, { ...timing, pseudoElement: '::before' }),
        ];
    }

    function setStage(next, year, now, instant) {
        clearTimeout(fountainTimer);
        const final = next === 'final';
        const party = next === 'party';
        mode = next;
        document.body.dataset.stage = mode;
        if (final) track('final_countdown', { year, calendar });
        byId('welcome').hidden = final;
        byId('timer').hidden = party;
        byId('greeting').hidden = !party;
        byId('digit').hidden = !final;
        byId('digit').textContent = '';
        byId('headline').textContent = party ? greetings[0] : 'Counting down to';
        byId('year').textContent = byId('year').parentNode.dataset.year = year;
        const tetra = calendar === 'tetra';
        const label = tetra ? 'Tetraist' : 'Gregorian';
        byId('target').dateTime = instant.toISOString();
        byId('target').title = instant.toLocaleString();
        byId('date').textContent = tetra ? '1 A Manesis, ' + year : 'January 1, ' + year;
        byId('clock').textContent = splitTime(tetra ? 0 : perDay - offset).slice(1).join(':') + ' Tetraist';
        byId('scale').hidden = party;
        document.title = (party ? 'Happy ' : 'Countdown to ') + label + ' New Year ' + year;

        byId('target').hidden = final;
        reveal.forEach(animation => animation.cancel());
        if (party) {
            celebratingSince = now;
            byId('announcement').textContent = document.title;
            // Returning within a minute still plays the show. Later, only the greeting appears.
            if (now - instant < perMinute * dayMs / perDay) {
                track('midnight_tetraism', { year, calendar }); // Analytics: who was here as the year turned.
                window.celebrationStats?.();
                celebrate();
            }
        } else {
            byId('announcement').textContent = '';
            fx.clear();
        }
    }

    function update() {
        clearTimeout(wakeup);
        const date = new Date();
        const now = date.getTime();
        const { year, instant } = targetFor(date);
        const remaining = instant - now;
        // An interval has no clock offset. Round up until the target is reached.
        fx.remaining = remaining; // Unlocks more firework kinds as midnight nears.
        const seconds = Math.ceil(remaining * perDay / dayMs);
        const next = seconds <= 0 ? 'party' : seconds <= 10 ? 'final' : 'counting';
        if (next !== mode || byId('year').textContent !== String(year)) setStage(next, year, now, instant);

        keepAwake(!document.hidden && Math.abs(remaining) <= dayMs / 12);

        if (mode === 'counting') showTime(seconds);
        else if (mode === 'final') showDigit(seconds);
        else if (!reduced.matches) {
            const elapsed = Math.max(0, now - celebratingSince);
            const message = greetings[Math.floor(elapsed / 4000) % greetings.length];
            if (message !== byId('headline').textContent) {
                byId('headline').textContent = message;
                byId('headline').animate([{ opacity: 0 }, { opacity: 1 }], 500);
                const side = Math.random() < .5 ? .2 : .8;
                fx.burst(innerWidth * side, innerHeight * (.18 + Math.random() * .26));
            }
        }
        // Re-read the wall clock on every boundary, even if the tab slept.
        const boundary = instant.getTime() - Math.floor((seconds - 1) * dayMs / perDay);
        wakeup = setTimeout(update, Math.max(1, boundary - Date.now()));
    }

    const sky = byId('stars');
    for (let i = 0; i < 52; i++) {
        const star = document.createElement('i');
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 64 + '%';
        star.style.animationDelay = Math.random() * -8 + 's';
        sky.append(star);
    }

    // Glints on the edges of the golden year, shown only in the new year.
    [[7, 24], [24, 80], [33, 18], [47, 72], [57, 22], [73, 84], [80, 20], [95, 27]].forEach(([x, y], index) => {
        const glint = document.createElement('i');
        glint.className = 'glint';
        glint.style.left = x + '%';
        glint.style.top = y + '%';
        glint.style.animationDelay = 2.6 + index * 1.37 % 3.6 + 's';
        byId('year').parentNode.append(glint);
    });

    const hint = byId('hint');
    const tips = [
        hint.textContent,
        'Hold and release when the ring turns pink',
        'Press and hold a fountain by the lake',
    ];
    if (matchMedia('(pointer: fine)').matches) tips.push(
        'Hold the right mouse button to spray sparks',
        'Scroll to spin the stars',
        'Hold the left and right arrow keys to light both fountains',
        'M for sound  ·  F for fullscreen',
    );
    let tipIndex = 0;
    let nextTip;
    function rotateTip() {
        clearTimeout(nextTip);
        hint.textContent = tips[tipIndex++ % tips.length];
        if (!reduced.matches) nextTip = setTimeout(rotateTip, 6500);
    }
    function notify(text) {
        clearTimeout(nextTip);
        hint.textContent = text;
        byId('announcement').textContent = text;
        nextTip = setTimeout(rotateTip, 3500);
    }
    rotateTip();

    const stage = document.querySelector('.stage');
    const welcome = byId('welcome');
    const mountains = byId('landscape');
    const fountains = { ArrowLeft: byId('leftFountain'), ArrowRight: byId('rightFountain') };
    function nozzle(fountain) {
        const rect = fountain.getBoundingClientRect();
        return { x: rect.left + rect.width * .49, y: rect.top + rect.height * .06 };
    }
    function fountainAt(x, y) {
        return Object.values(fountains).find(fountain => {
            const { left, right, top, bottom } = fountain.getBoundingClientRect();
            return x >= left && x <= right && y >= top && y <= bottom;
        });
    }
    let lastSpark = 0;
    let tiltFrame;
    function resetTilt() {
        cancelAnimationFrame(tiltFrame);
        stage.style.removeProperty('transform');
        welcome.classList.remove('tilted');
        welcome.style.removeProperty('transform');
        sky.style.removeProperty('transform');
        mountains.style.removeProperty('transform');
    }
    function hover(event) {
        if (reduced.matches || !event.isPrimary) return;
        const x = event.clientX / innerWidth - .5;
        const y = event.clientY / innerHeight - .5;
        cancelAnimationFrame(tiltFrame);
        tiltFrame = requestAnimationFrame(() => {
            stage.style.transform = `translate(${x * 11}%, ${y * 10}%)`;
            welcome.classList.add('tilted');
            welcome.style.transform = `rotateX(${-y * 26}deg) rotateY(${x * 32}deg)`;
            mountains.style.transform = `translate(${-50 - x * 5}%, ${-y * 5}%) scale(1.055)`;
            sky.style.transform = `translate(${-x * 110}px, ${-y * 75}px)`;
        });
        if (event.timeStamp - lastSpark < 24 || press) return;
        lastSpark = event.timeStamp;
        const spark = document.createElement('i');
        spark.className = 'spark';
        spark.style.left = event.clientX + 'px';
        spark.style.top = event.clientY + 'px';
        document.body.append(spark);
        const drift = (Math.random() - .5) * 32;
        const flight = spark.animate([
            { transform: 'scale(1)', opacity: 1 },
            { transform: `translate(${drift}px, 32px) scale(.1)`, opacity: 0 },
        ], { duration: 400 + Math.random() * 320, easing: 'ease-out' });
        flight.onfinish = () => spark.remove();
    }

    const soundButton = byId('sound');
    function toggleSound() {
        soundOn = !soundOn;
        soundButton.setAttribute('aria-pressed', soundOn);
        track(soundOn ? 'sound_on' : 'sound_off');
        if (soundOn) playSound();
        else pop.pause();
        notify(soundOn ? 'Sound on' : 'Sound muted');
    }
    soundButton.addEventListener('click', event => {
        toggleSound();
        if (event.detail) soundButton.blur(); // After a tap or click, Space launches fireworks again.
    });

    // The share sheet where the browser has one, otherwise copy the link.
    const shareButton = byId('share');

    async function share() {
        const link = location.origin + location.pathname + '?calendar=' + calendar + '&ref=share';
        if (navigator.share) {
            try {
                await navigator.share({ title: document.title, text: 'Count down in Tetraist time with fireworks', url: link });
                track('share', { method: 'sheet' });
                return;
            } catch (error) {
                if (error.name === 'AbortError') return; // The visitor closed the sheet.
            }
        }
        try {
            await navigator.clipboard.writeText(link);
            notify('Link copied');
            track('share', { method: 'copy' });
        } catch {
            notify(link);
        }
    }
    shareButton.addEventListener('click', event => {
        share();
        if (event.detail) shareButton.blur();
    });

    // Capture the pointer so dragging across the digits still draws one stroke.
    let press;
    function stopPress() {
        fx.stopFountain('pointer');
        fx.release();
        press = null;
    }
    function stopGestures() {
        stopPress();
        fx.stopFountain('ArrowLeft');
        fx.stopFountain('ArrowRight');
    }

    document.addEventListener('contextmenu', event => event.preventDefault());
    document.addEventListener('pointerdown', event => {
        if (!event.isPrimary || ![0, 2].includes(event.button) || event.target.closest('button')) return;
        event.preventDefault();
        stopPress();
        const { clientX: x, clientY: y, pointerId, timeStamp, button } = event;
        press = { x, y, pointerId, timeStamp, button };
        document.body.setPointerCapture(pointerId);
        const fountain = button === 0 && fountainAt(x, y);
        if (fountain) {
            press.fountain = fountain;
            fx.fountain('pointer', () => nozzle(fountain));
            playSound();
            track('fountain', { source: 'tap' });
        } else if (button === 0) {
            fx.charge(x, y);
        } else {
            fx.fountain('pointer', () => press);
            playSound();
            track('fountain', { source: 'right_click' });
        }
    });
    document.addEventListener('pointermove', event => {
        hover(event);
        if (press?.pointerId !== event.pointerId) return;
        press.x = event.clientX;
        press.y = event.clientY;
        if (press.button === 0) {
            fx.trace(press.x, press.y);
            if (!press.drawn) track('draw');
            press.drawn = true;
        }
    });
    document.addEventListener('pointerup', event => {
        if (press?.pointerId !== event.pointerId) return;
        const { timeStamp, button, fountain } = press;
        stopPress();
        if (button !== 0 || fountain) return;
        const { clientX: x, clientY: y } = event;
        const elapsed = event.timeStamp - timeStamp;
        fx.burst(x, y, Math.min(1, elapsed / 1250));
        playSound();
        track('firework', { source: 'tap' });
    });
    document.addEventListener('pointercancel', stopPress);
    document.body.addEventListener('lostpointercapture', stopPress);
    document.documentElement.addEventListener('pointerleave', resetTilt);
    window.addEventListener('blur', () => {
        stopGestures();
        resetTilt();
    });
    document.addEventListener('wheel', event => {
        if (event.ctrlKey || !event.deltaY) return;
        fx.swirl(event.clientX, event.clientY, Math.sign(event.deltaY));
    }, { passive: true });

    document.addEventListener('keydown', async event => {
        if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
        const key = event.code;
        if (key === 'ArrowLeft' || key === 'ArrowRight') {
            event.preventDefault();
            fx.fountain(key, () => nozzle(fountains[key]));
            playSound();
            track('fountain', { source: 'key' });
        } else if (key === 'Space') {
            if (event.target.closest?.('button')) return;
            event.preventDefault();
            fx.burst(innerWidth * (.18 + Math.random() * .64), innerHeight * .3);
            playSound();
            track('firework', { source: 'key' });
        } else if (key === 'KeyM') {
            toggleSound();
        } else if (key === 'KeyF') {
            track('fullscreen_toggle');
            try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
            } catch {
                notify('Fullscreen is unavailable in this browser');
            }
        }
    });
    document.addEventListener('keyup', event => {
        fx.stopFountain(event.code);
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            clearTimeout(wakeup);
            keepAwake(false);
            stopGestures();
            pop.pause();
        } else update();
    });
    window.addEventListener('pageshow', update);
    selectCalendar(calendar);
})();
