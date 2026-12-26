// Game "Đập chuột màu" (chơi vui, không lưu điểm lên server).
export function mountMole(app, { colors, say, onHome }) {
    const names = Object.keys(colors);
    const mix = a => [...a].sort(() => Math.random() - .5);
    let target, score = 0, combo = 0, time = 0, clock, waveTimer;

    app.innerHTML = `<section class="cw-panel mole-game">
        <h2>Whack-a-Mole</h2>
        <div class="mole-bar"><span>⏱ <b data-time>45</b></span><span>⭐ <b data-score>0</b></span></div>
        <h1 data-ask>Ready?</h1>
        <div class="mole-grid">${'<button type="button" class="mole-hole"><span class="mole"><i></i>• •<br>ᴥ</span></button>'.repeat(6)}</div>
        <p role="status" data-msg>Nghe tên màu, đập chuột đội mũ màu đó!</p>
        <button type="button" class="cw-primary" data-start>▶ Play</button>
        <button type="button" data-listen>🔊 Listen</button>
        <button type="button" data-back>Back</button>
    </section>`;

    const $ = key => app.querySelector(`[data-${key}]`);
    const holes = [...app.querySelectorAll('.mole-hole')];

    function newTarget() {
        let next;
        do next = names[Math.floor(Math.random() * names.length)]; while (next === target);
        target = next;
        $('ask').textContent = `It's ${target}!`;
        say(`It's ${target}.`);
    }

    function hideAll() {
        clearTimeout(waveTimer);
        holes.forEach(h => { h.classList.remove('up'); h.dataset.c = ''; });
    }

    function wave() {
        hideAll();
        waveTimer = setTimeout(() => {
            const shown = mix([target, ...mix(names.filter(n => n !== target)).slice(0, 2)]);
            mix(holes).slice(0, 3).forEach((h, i) => {
                h.dataset.c = shown[i];
                h.style.setProperty('--c', colors[shown[i]]);
                h.setAttribute('aria-label', `${shown[i]} mole`);
                h.classList.add('up');
            });
            waveTimer = setTimeout(wave, 2800);
        }, 250);
    }

    function hit(hole) {
        const color = hole.dataset.c;
        if (!color || time <= 0) return;
        hole.dataset.c = '';
        if (color !== target) {
            combo = 0;
            $('msg').textContent = `It's ${color}. Try again!`;
            say(`Try again! It's ${target}.`);
            return;
        }
        combo++;
        score += combo >= 3 ? 2 : 1;
        $('score').textContent = score;
        $('msg').textContent = combo >= 3 ? `🔥 ${combo} in a row!` : '💥 Great job!';
        newTarget();
        wave();
    }

    function stop() {
        clearInterval(clock);
        hideAll();
        time = 0;
    }

    holes.forEach(h => { h.onclick = () => hit(h); });
    $('listen').onclick = () => { if (time > 0) say(`It's ${target}.`); };
    $('back').onclick = () => { stop(); onHome(); };
    $('start').onclick = () => {
        stop();
        score = combo = 0;
        time = 45;
        $('score').textContent = 0;
        $('time').textContent = time;
        $('start').hidden = true;
        $('msg').textContent = 'Go!';
        newTarget();
        wave();
        clock = setInterval(() => {
            $('time').textContent = --time;
            if (time > 0) return;
            stop();
            $('ask').textContent = score >= 20 ? '🏆 Color Hero!' : score >= 10 ? '🥇 Super!' : '🌱 Good try!';
            $('msg').textContent = `Con được ${score} sao!`;
            $('start').textContent = '🔁 Play again';
            $('start').hidden = false;
            say('Great job!');
        }, 1000);
    };

    return stop;
}
