(function(){
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- mobile nav ---------- */
  var navToggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');
  navToggle.addEventListener('click', function(){
    var open = nav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click', function(){ nav.classList.remove('open'); });
  });

  /* ---------- hero boot sequence ---------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var line1 = document.getElementById('bootLine1');
  var line2 = document.getElementById('bootLine2');
  var name = document.getElementById('heroName');
  var role = document.getElementById('heroRole');
  var sub = document.getElementById('heroSub');
  var cue = document.getElementById('scrollCue');
  [name, role, sub, cue].forEach(function(el){ el.style.opacity = 0; });

  function typeLine(el, text, speed, cb){
    if(reduceMotion){ el.textContent = text; if(cb) cb(); return; }
    var i = 0;
    var cursor = document.createElement('span');
    cursor.className = 'typed-cursor';
    function step(){
      el.textContent = text.slice(0, i);
      if(i < text.length){
        i++;
        setTimeout(step, speed);
      } else {
        el.appendChild(cursor);
        setTimeout(function(){ cursor.remove(); if(cb) cb(); }, 350);
      }
    }
    step();
  }

  function fadeIn(el){ el.style.transition = 'opacity 0.6s ease'; el.style.opacity = 1; }

  typeLine(line1, 'guest@talha-kaif:~$ whoami', 28, function(){
    typeLine(line2, '> Talha Kaif — loading profile...', 22, function(){
      fadeIn(name);
      setTimeout(function(){ fadeIn(role); }, 150);
      setTimeout(function(){ fadeIn(sub); }, 320);
      setTimeout(function(){ fadeIn(cue); }, 500);
    });
  });

  /* ---------- scrollspy ---------- */
  var sections = document.querySelectorAll('.content-section');
  var navLinks = document.querySelectorAll('.nav a');
  var revealObserver = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
      }
    });
  }, { threshold: 0.15 });
  sections.forEach(function(s){ revealObserver.observe(s); });

  var spyObserver = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        navLinks.forEach(function(a){
          a.classList.toggle('active', a.dataset.target === entry.target.id);
        });
      }
    });
  }, { threshold: 0.5, rootMargin: '-40% 0px -40% 0px' });
  sections.forEach(function(s){ spyObserver.observe(s); });

  /* ---------- interactive terminal ---------- */
  var termBody = document.getElementById('termBody');
  var termForm = document.getElementById('termForm');
  var termInput = document.getElementById('termInput');

  var sectionIds = ['about','skills','experience','projects','contact'];
  var aliases = { work:'projects', exp:'experience' };

  function printLine(text, cls){
    var p = document.createElement('p');
    if(cls) p.className = cls;
    p.textContent = text;
    termBody.appendChild(p);
    termBody.scrollTop = termBody.scrollHeight;
  }

  function goTo(id){
    var el = document.getElementById(id);
    if(el){ el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
  }

  function runCommand(raw){
    var cmd = raw.trim().toLowerCase();
    printLine(raw, 'echo');
    if(cmd === ''){ return; }

    if(cmd === 'help'){
      printLine('available: help, ls, about, skills, experience, projects, contact, whoami, date, clear, sudo hire-me');
      return;
    }
    if(cmd === 'ls'){
      printLine('about/  skills/  experience/  projects/  contact/');
      return;
    }
    if(cmd === 'clear'){
      termBody.innerHTML = '';
      return;
    }
    if(cmd === 'whoami'){
      printLine('you — currently reviewing this portfolio. good instinct.');
      return;
    }
    if(cmd === 'date'){
      printLine(new Date().toString());
      return;
    }
    if(cmd === 'sudo hire-me'){
      printLine('[sudo] password for guest: ********');
      setTimeout(function(){
        printLine('permission granted. opening mail client...');
        window.location.href = 'mailto:kaif1975nawab@gmail.com?subject=Let%27s%20talk';
      }, 500);
      return;
    }

    var target = aliases[cmd] || cmd;
    if(sectionIds.indexOf(target) !== -1){
      printLine('opening ' + target + '/ ...');
      goTo(target);
      return;
    }

    printLine('command not found: ' + raw + ' — try "help"', 'err');
  }

  termForm.addEventListener('submit', function(e){
    e.preventDefault();
    var val = termInput.value;
    if(val.trim() === '') return;
    runCommand(val);
    termInput.value = '';
  });

  document.querySelectorAll('.nav a').forEach(function(a){
    a.addEventListener('click', function(e){
      e.preventDefault();
      goTo(a.dataset.target);
    });
  });
})();