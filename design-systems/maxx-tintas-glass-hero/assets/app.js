/* Maxx Tintas — cena 3D do hero (lata de vidro, tinta, fita e tampa)
   Script clássico: carrega o three.js por import() dinâmico, assim o
   index.html funciona aberto direto do disco e publicado no Netlify. */
(function () {
  'use strict';

  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  var cena = document.getElementById('cena');
  var canvas = document.getElementById('cena3d');
  if (!cena || !canvas) return;

  var semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- interface ---------- */
  document.documentElement.classList.add('js');
  var ZAP = '5584988028026';
  var linkZap = function (msg) { return 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(msg); };
  document.querySelectorAll('[data-zap]').forEach(function (a) { a.href = linkZap(a.getAttribute('data-zap')); });

  // revelar ao rolar
  var revelar = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !semMovimento) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    revelar.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(el); });
  } else revelar.forEach(function (el) { el.classList.add('visto'); });

  // seção Cores: o tom escolhido pinta o ambiente (e a lata 3D do topo)
  var tons = document.getElementById('tons'), ambiente = document.getElementById('ambiente');
  if (tons && ambiente) tons.addEventListener('click', function (e) {
    var b = e.target.closest('.tom'); if (!b) return;
    var cor = b.getAttribute('data-cor'), nome = b.getAttribute('data-nome');
    tons.querySelectorAll('.tom').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    ambiente.style.setProperty('--parede', cor);
    document.getElementById('ambNome').textContent = nome;
    document.getElementById('ambHex').textContent = cor.toUpperCase();
    document.getElementById('ambZap').href = linkZap('Olá! Gostei do tom "' + nome + '" (' + cor.toUpperCase() + ') que vi no site. Podem me ajudar a achar essa cor?');
    if (window.maxxTinta) window.maxxTinta(cor);
  });
  var ambZap = document.getElementById('ambZap');
  if (ambZap) ambZap.href = linkZap('Olá! Gostei do tom "Verde sálvia" (#A9BC71) que vi no site. Podem me ajudar a achar essa cor?');
  var nav = document.getElementById('topo');
  var navMenu = document.getElementById('navMenu');
  function menu(abrir) {
    nav.classList.toggle('menu-aberto', abrir);
    navMenu.setAttribute('aria-expanded', String(abrir));
    navMenu.querySelector('.sr').textContent = abrir ? 'Fechar menu' : 'Abrir menu';
  }
  if (nav && navMenu) {
    navMenu.addEventListener('click', function () { menu(!nav.classList.contains('menu-aberto')); });
    nav.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
    var aoRolar = function () { nav.classList.toggle('solido', scrollY > 20); };
    addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
  }
  var amostras = document.getElementById('amostras');
  if (amostras) amostras.addEventListener('click', function (e) {
    var b = e.target.closest('.amostra'); if (!b) return;
    amostras.querySelectorAll('.amostra').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    if (window.maxxTinta) window.maxxTinta(b.getAttribute('data-tinta'));
  });
  var falhou = function (e) { console.warn('3D indisponível; usando fundo estático.', e); cena.classList.add('sem-3d'); };

  import(THREE_URL).then(function (THREE) {
    try { iniciar(THREE); } catch (e) { falhou(e); }
  }).catch(falhou);

  function iniciar(THREE) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    var celular = innerWidth < 700;
    renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 2.2, 16);
    camera.lookAt(0, 0, 0);

    /* ---------- ambiente para reflexos (estúdio com painéis de luz) ---------- */
    scene.environment = criarAmbiente(THREE, renderer);

    var key = new THREE.DirectionalLight(0xfff6e6, 2.6); key.position.set(-6, 8, 5); scene.add(key);
    var rim = new THREE.DirectionalLight(0xd8f5b8, 1.4); rim.position.set(6, 3, -6); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xe8f6d8, 0x0c1910, 0.45));

    /* ---------- materiais ---------- */
    var corTinta = new THREE.Color('#7E9C55');
    var matTinta = new THREE.MeshPhysicalMaterial({ color: corTinta, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d9ecb0') });
    var matVidro = new THREE.MeshPhysicalMaterial({ color: 0xe6f2dc, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, envMapIntensity: 3.2, side: THREE.DoubleSide, depthWrite: false });
    var matCromo = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.18, envMapIntensity: 2.4 });
    var matFresnel = new THREE.ShaderMaterial({
      uniforms: { cor: { value: new THREE.Color('#eaf6d6') }, forca: { value: 0.7 }, pot: { value: 2.6 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 cor; uniform float forca; uniform float pot; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), pot); gl_FragColor = vec4(cor * f * forca, f * forca); }',
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });

    /* ---------- grupo raiz (posicionado conforme a tela) ---------- */
    var raiz = new THREE.Group();
    scene.add(raiz);

    /* ---------- lata de vidro ---------- */
    var lata = new THREE.Group();
    raiz.add(lata);
    var R = 1, H = 1.12; // raio e meia-altura
    var perfil = [[0.9, -H], [0.97, -H], [R, -H + 0.04], [R, H - 0.02], [R - 0.012, H], [R - 0.05, H], [R - 0.04, H - 0.04], [R - 0.04, -H + 0.08], [0.0, -H + 0.08]]
      .map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var geoParede = new THREE.LatheGeometry(perfil, 96);
    lata.add(new THREE.Mesh(geoParede, matVidro));
    lata.add(new THREE.Mesh(geoParede, matFresnel));
    // aros enrolados (dois no topo, um na base) em vidro mais denso
    var matAro = matVidro.clone(); matAro.opacity = 0.35;
    [[H - 0.01, 0.035], [H - 0.13, 0.022], [-H + 0.02, 0.04]].forEach(function (a) {
      var aro = new THREE.Mesh(new THREE.TorusGeometry(R + 0.005, a[1], 12, 96), matAro);
      aro.rotation.x = Math.PI / 2; aro.position.y = a[0]; lata.add(aro);
      var brilho = new THREE.Mesh(aro.geometry, matFresnel); brilho.rotation.x = Math.PI / 2; brilho.position.y = a[0]; lata.add(brilho);
    });

    // tinta dentro da lata
    var nivel = 0.12;
    var geoTinta = new THREE.CylinderGeometry(R - 0.05, R - 0.05, nivel + H - 0.1, 96, 1, false);
    var tinta = new THREE.Mesh(geoTinta, matTinta);
    tinta.position.y = (-H + 0.1 + nivel) / 2;
    lata.add(tinta);
    // menisco claro na borda da superfície
    var menisco = new THREE.Mesh(new THREE.TorusGeometry(R - 0.055, 0.025, 10, 96), matTinta);
    menisco.rotation.x = Math.PI / 2; menisco.position.y = nivel - 0.005; lata.add(menisco);

    // pinos laterais da alça
    var geoPino = new THREE.CylinderGeometry(0.09, 0.09, 0.12, 28);
    var geoPinoCap = new THREE.SphereGeometry(0.075, 24, 16);
    var yPino = H - 0.36;
    [-1, 1].forEach(function (s) {
      var p = new THREE.Mesh(geoPino, matCromo); p.rotation.z = Math.PI / 2; p.position.set(s * (R + 0.05), yPino, 0); lata.add(p);
      var c = new THREE.Mesh(geoPinoCap, matCromo); c.position.set(s * (R + 0.12), yPino, 0); c.scale.set(0.6, 1, 1); lata.add(c);
    });
    // alça de arame: arco que pende para a frente
    class Arco extends THREE.Curve {
      getPoint(t, alvo) {
        var a = Math.PI * t, r = R + 0.11;
        alvo = alvo || new THREE.Vector3();
        return alvo.set(Math.cos(a) * r, 0, Math.sin(a) * 1.7);
      }
    }
    var alca = new THREE.Mesh(new THREE.TubeGeometry(new Arco(), 96, 0.03, 10, false), matCromo);
    alca.position.y = yPino;
    alca.rotation.x = 0.78; // inclina o arco para baixo, na frente da lata
    lata.add(alca);

    // inclinação da lata (topo para a esquerda e para a câmera, como no mock)
    lata.rotation.set(0.32, -0.25, 0.27);

    /* ---------- tampa flutuando ---------- */
    var tampa = new THREE.Group();
    var aroTampa = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.055, 16, 96), matCromo);
    var aroTampa2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.03, 12, 96), matCromo);
    var discoTampa = new THREE.Mesh(new THREE.CircleGeometry(0.8, 64), matVidro);
    tampa.add(aroTampa, aroTampa2, discoTampa);
    tampa.rotation.set(1.3, 0.1, 0.34);
    tampa.position.set(-0.5, 1.58, -0.15);
    tampa.scale.setScalar(0.92);
    raiz.add(tampa);

    /* ---------- fita de tinta (geometria refeita a cada quadro para ondular) ---------- */
    // trajeto no espaço da própria lata (borda em y = 1.12, raio 1): sai da tinta,
    // sobe por dentro, passa POR CIMA da borda com folga e cai para fora, à esquerda
    var BASE_PTS = [
      [-0.38, -0.25, 0.3], [-0.58, 0.55, 0.3], [-0.84, 1.48, 0.32], [-1.3, 1.6, 0.4],
      [-1.75, 1.55, 0.55], [-2.07, 2.0, 0.4], [-2.43, 2.3, 0.35], [-2.83, 2.07, 0.5]
    ];
    var NS = 150, NK = 22;
    var geoFita = new THREE.BufferGeometry();
    var posFita = new Float32Array((NS + 1) * (NK + 1) * 3);
    geoFita.setAttribute('position', new THREE.BufferAttribute(posFita, 3));
    var idx = [];
    for (var i = 0; i < NS; i++) for (var k = 0; k < NK; k++) {
      var a0 = i * (NK + 1) + k, b0 = a0 + NK + 1;
      idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
    }
    geoFita.setIndex(idx);
    var fita = new THREE.Mesh(geoFita, matTinta);
    fita.frustumCulled = false;
    lata.add(fita); // acompanha a inclinação e o balanço da lata
    var pts = BASE_PTS.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    var NSUAVE = 48, suave = [], tmp = [];
    for (var q1 = 0; q1 < NSUAVE; q1++) { suave.push(new THREE.Vector3()); tmp.push(new THREE.Vector3()); }
    var curvaSuave = new THREE.CatmullRomCurve3(suave, false, 'centripetal');
    var pAm = [], lim = new Float32Array(NS + 1), limS = new Float32Array(NS + 1), va = new THREE.Vector3(), vb = new THREE.Vector3();
    for (var q0 = 0; q0 <= NS; q0++) pAm.push(new THREE.Vector3());
    var vP = new THREE.Vector3(), vT = new THREE.Vector3(), vW = new THREE.Vector3(), vH = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);

    function largura(t) { // larga na saída da lata, afina até a ponta arredondada
      var base = 0.36 - 0.06 * t;
      var ponta = t > 0.88 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.88) / 0.12, 2))) : 1;
      return Math.max(0.0001, base * ponta);
    }
    function torcao(t, tempo) {
      // deitada sobre a borda (largura ao longo do aro) e girando depois para mostrar a face à câmera
      var r = Math.min(1, Math.max(0, (t - 0.28) / 0.25));
      r = r * r * (3 - 2 * r);
      return 0.1 + r * 1.35 + Math.min(t, 0.8) * 0.5 + Math.sin(tempo * 0.8 + t * 3) * 0.06 * (1 - t);
    }

    function montarFita(tempo) {
      for (var j = 0; j < pts.length; j++) {
        var b = BASE_PTS[j], amp = j === 0 ? 0 : (j >= 5 ? 0.018 : 0.04);
        pts[j].set(b[0] + Math.sin(tempo * 0.9 + j * 0.8) * amp, b[1] + Math.cos(tempo * 1.1 + j) * amp, b[2] + Math.sin(tempo * 0.7 + j * 1.3) * amp);
      }
      curva.updateArcLengths();
      // suaviza o trajeto (média ponderada repetida) para não haver curvas mais fechadas que a largura da fita
      curva.getSpacedPoints(NSUAVE - 1).forEach(function (v, i) { suave[i].copy(v); });
      for (var it = 0; it < 12; it++) {
        for (var i2 = 1; i2 < NSUAVE - 1; i2++) tmp[i2].copy(suave[i2 - 1]).add(suave[i2 + 1]).addScaledVector(suave[i2], 2).multiplyScalar(0.25);
        for (i2 = 1; i2 < NSUAVE - 1; i2++) suave[i2].copy(tmp[i2]);
      }
      curvaSuave.updateArcLengths();
      // largura limitada pela curvatura (medida com pontos espaçados e suavizada),
      // para a borda interna não dobrar sobre si mesma nas curvas fechadas
      var s0, D = 6;
      for (s0 = 0; s0 <= NS; s0++) curvaSuave.getPointAt(s0 / NS, pAm[s0]);
      for (s0 = 0; s0 <= NS; s0++) {
        var ia = Math.max(0, s0 - D), ib = Math.min(NS, s0 + D);
        if (ib - s0 < 1 || s0 - ia < 1) { lim[s0] = 9; continue; }
        va.subVectors(pAm[s0], pAm[ia]); vb.subVectors(pAm[ib], pAm[s0]);
        var k = va.angleTo(vb) / (0.5 * (va.length() + vb.length()));
        lim[s0] = 0.8 / Math.max(k, 1e-4);
      }
      for (s0 = 0; s0 <= NS; s0++) { // média móvel
        var soma = 0, n = 0;
        for (var d = -5; d <= 5; d++) { var j2 = s0 + d; if (j2 >= 0 && j2 <= NS) { soma += lim[j2]; n++; } }
        limS[s0] = soma / n;
      }
      var o = 0;
      for (var s = 0; s <= NS; s++) {
        var t = s / NS;
        vP.copy(pAm[s]);
        curvaSuave.getTangentAt(t, vT);
        vW.copy(up).addScaledVector(vT, -up.dot(vT)).normalize();
        vW.applyAxisAngle(vT, torcao(t, tempo));
        vH.crossVectors(vT, vW).normalize();
        var w = Math.min(largura(t), limS[s]), h = Math.min(w * 0.5, t < 0.15 ? 0.12 - t * 0.45 : 0.05);
        for (var kk = 0; kk <= NK; kk++) {
          var ang = (kk / NK) * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
          // seção "achatada" com bordas arredondadas
          var sx = Math.sign(c) * Math.pow(Math.abs(c), 0.4), sy = Math.sign(sn) * Math.pow(Math.abs(sn), 0.9);
          posFita[o++] = vP.x + vW.x * sx * w + vH.x * sy * h;
          posFita[o++] = vP.y + vW.y * sx * w + vH.y * sy * h;
          posFita[o++] = vP.z + vW.z * sx * w + vH.z * sy * h;
        }
      }
      geoFita.attributes.position.needsUpdate = true;
      geoFita.computeVertexNormals();
      // costura: o primeiro e o último vértice de cada anel são o mesmo ponto; média das normais tira o vinco
      var nor = geoFita.attributes.normal.array;
      for (var r = 0; r <= NS; r++) {
        var i0 = r * (NK + 1) * 3, i1 = (r * (NK + 1) + NK) * 3;
        for (var e = 0; e < 3; e++) { var m = (nor[i0 + e] + nor[i1 + e]) / 2; nor[i0 + e] = m; nor[i1 + e] = m; }
      }
      geoFita.attributes.normal.needsUpdate = true;
    }

    /* ---------- gotas caindo da ponta ---------- */
    var gotas = [0, 1].map(function (n) {
      var g = new THREE.Mesh(new THREE.SphereGeometry(n ? 0.045 : 0.075, 24, 16), matTinta);
      g.userData = { fase: n * 0.45 };
      raiz.add(g); return g;
    });
    var pontaFita = new THREE.Vector3();

    /* ---------- reflexos de luz no piso (cáusticas) ---------- */
    var texA = texturaCaustica(THREE, 11), texB = texturaCaustica(THREE, 29);
    var matCausA = new THREE.MeshBasicMaterial({ map: texA, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xeef6c8 });
    var matCausB = matCausA.clone(); matCausB.map = texB;
    var geoPiso = new THREE.PlaneGeometry(6.5, 4.3);
    var causA = new THREE.Mesh(geoPiso, matCausA), causB = new THREE.Mesh(geoPiso, matCausB);
    [causA, causB].forEach(function (m) { m.rotation.x = -Math.PI / 2; m.position.set(0.1, -1.3, 0.25); m.renderOrder = -1; raiz.add(m); });

    /* ---------- layout responsivo ---------- */
    var W = 1, Hh = 1;
    function redimensionar() {
      W = cena.clientWidth; Hh = cena.clientHeight;
      renderer.setSize(W, Hh, false);
      camera.aspect = W / Hh;
      camera.updateProjectionMatrix();
      var dist = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));
      var altMundo = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
      var largMundo = altMundo * camera.aspect;
      var porPx = altMundo / Hh; // unidades do mundo por pixel (no plano da lata)
      var paisagem = W >= 1000 && W / Hh > 1.2; // mesmo corte do CSS
      if (paisagem) {
        // mesmo "palco" 1672×941 do CSS: a lata fica onde está no mock
        var u = Math.min(W / 1672, Hh / 941);
        var ox = (W - 1672 * u) / 2, oy = (Hh - 941 * u) / 2;
        raiz.scale.setScalar(198 * u * porPx);
        raiz.position.set((ox + 1254 * u - W / 2) * porPx, -(oy + 445 * u - Hh / 2) * porPx, 0);
      } else {
        var escala = Math.min(largMundo * 0.2, altMundo * 0.12);
        raiz.scale.setScalar(escala);
        raiz.position.set(escala * 0.95, altMundo * 0.2, 0); // celular: composição na metade de cima
      }
    }
    redimensionar();
    new ResizeObserver(function () { redimensionar(); if (semMovimento) desenhar(0); }).observe(cena);

    /* ---------- interação: leve parallax com o mouse ---------- */
    var mx = 0, my = 0, ax = 0, ay = 0;
    addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

    /* API para a etapa 3 (amostras de cor) */
    var corAlvo = corTinta.clone();
    window.maxxTinta = function (hex) { corAlvo.set(hex); ligar(); };

    var rotBase = lata.rotation.clone(), tampaBase = tampa.position.clone();
    function desenhar(tempo) {
      ax += (mx - ax) * 0.05; ay += (my - ay) * 0.05;
      raiz.rotation.y = ax * 0.12; raiz.rotation.x = ay * 0.05;
      matTinta.color.lerp(corAlvo, 0.08);
      matTinta.sheenColor.copy(matTinta.color).offsetHSL(0, -0.1, 0.25);

      lata.rotation.z = rotBase.z + Math.sin(tempo * 0.6) * 0.015;
      lata.position.y = Math.sin(tempo * 0.8) * 0.02;
      tampa.position.y = tampaBase.y + Math.sin(tempo * 0.9 + 1) * 0.06;
      tampa.rotation.z = 0.32 + Math.sin(tempo * 0.7) * 0.04;

      montarFita(tempo);
      curvaSuave.getPointAt(0.985, pontaFita);
      pontaFita.applyQuaternion(lata.quaternion).add(lata.position); // da lata para o grupo raiz
      gotas.forEach(function (g, n) {
        var ciclo = semMovimento ? 0.35 + n * 0.25 : ((tempo * 0.42 + g.userData.fase) % 1);
        var queda = ciclo * ciclo * 1.6;
        g.position.set(pontaFita.x + 0.08 + n * 0.04, pontaFita.y - 0.25 - queda, pontaFita.z + 0.05);
        var s = ciclo < 0.08 ? ciclo / 0.08 : (ciclo > 0.85 ? (1 - ciclo) / 0.15 : 1);
        g.scale.set(s, s * (n ? 1 : 1.3), s);
      });

      var f = 0.5 + 0.5 * Math.sin(tempo * 0.9);
      matCausA.opacity = 0.75 + 0.25 * f; matCausB.opacity = 0.75 + 0.25 * (1 - f);
      renderer.render(scene, camera);
    }

    /* ---------- loop só quando visível ---------- */
    var visivel = true, rodando = false;
    function passo(agora) {
      if (!visivel || document.hidden) { rodando = false; return; }
      desenhar(agora / 1000);
      requestAnimationFrame(passo);
    }
    function ligar() {
      if (semMovimento) { desenhar(1.2); return; }
      if (rodando || !visivel || document.hidden) return;
      rodando = true; requestAnimationFrame(passo);
    }
    new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; ligar(); }).observe(cena);
    document.addEventListener('visibilitychange', ligar);
    ligar();
    window.__maxx3d = true;
  }

  /* Estúdio virtual: painéis luminosos que geram os reflexos no cromo e no vidro */
  function criarAmbiente(THREE, renderer) {
    var env = new THREE.Scene();
    var caixa = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x3a4a36, side: THREE.BackSide }));
    env.add(caixa);
    function painel(w, h, cor, x, y, z, ry, rx) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); env.add(m);
    }
    painel(9, 4, 0xffffff, -6, 6, 3, 0.9, -0.6);       // luz principal (alto à esquerda)
    painel(6, 3, 0xffffff, 2, 3, 9, Math.PI, 0);        // frente (brilho no cromo voltado à câmera)
    painel(4, 6, 0xc9e3ae, -9, 0, -3, 1.4);             // lateral esquerda
    painel(0.9, 12, 0xffffff, -3, 0, 9, Math.PI);         // tiras verticais: reflexos no vidro
    painel(0.6, 12, 0xffffff, 3.5, 0, 9, Math.PI);
    painel(3, 8, 0xd9efc0, 8, 1, -2, -1.4);             // recorte à direita
    painel(10, 1.2, 0xf4ffe8, 0, 9.5, 0, 0, Math.PI / 2); // faixa no teto
    painel(16, 10, 0x8aa27a, 0, 9.8, 4, 0, Math.PI / 2);    // teto suave (cromo voltado para cima)
    painel(14, 3, 0x3c5530, 0, -9.5, 0, 0, -Math.PI / 2); // chão esverdeado
    var pm = new THREE.PMREMGenerator(renderer);
    var tex = pm.fromScene(env, 0.03).texture;
    pm.dispose();
    return tex;
  }

  /* Textura procedural das cáusticas: linhas de luz curvas saindo da base da lata */
  function texturaCaustica(THREE, semente) {
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })(semente);
    var c = document.createElement('canvas'); c.width = 1024; c.height = 683;
    var g = c.getContext('2d');
    var fx = 540, fy = 300; // foco ≈ base da lata
    var brilho = g.createRadialGradient(fx, fy, 0, fx, fy, 420);
    brilho.addColorStop(0, 'rgba(210,230,160,.28)'); brilho.addColorStop(1, 'rgba(210,230,160,0)');
    g.fillStyle = brilho; g.fillRect(0, 0, 1024, 683);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    // arcos concêntricos ondulados (anéis de luz refratada)
    for (var a = 0; a < 11; a++) {
      var r = 70 + rnd() * 300, ini = Math.PI * (0.15 + rnd() * 0.5), fim = ini + 0.4 + rnd() * 1.1;
      g.beginPath();
      for (var t = 0; t <= 1.0001; t += 0.02) {
        var ang = ini + (fim - ini) * t, rr = r + Math.sin(t * 9 + a) * 10;
        var x = fx + Math.cos(ang) * rr * 1.25, y = fy + Math.sin(ang) * rr * 0.75;
        if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      var alfa = 0.4 + rnd() * 0.5;
      g.strokeStyle = 'rgba(240,250,205,' + alfa + ')';
      g.lineWidth = 1.5 + rnd() * 3;
      g.shadowColor = 'rgba(220,240,170,.9)'; g.shadowBlur = 10;
      g.stroke();
    }
    // raios finos saindo do foco
    for (var n = 0; n < 12; n++) {
      var an = Math.PI * (0.05 + rnd() * 0.9), L = 150 + rnd() * 340;
      g.beginPath(); g.moveTo(fx + Math.cos(an) * 40, fy + Math.sin(an) * 25);
      g.quadraticCurveTo(fx + Math.cos(an + 0.25) * L * 0.6, fy + Math.sin(an + 0.25) * L * 0.4, fx + Math.cos(an) * L * 1.2, fy + Math.sin(an) * L * 0.7);
      g.strokeStyle = 'rgba(235,248,200,' + (0.12 + rnd() * 0.3) + ')';
      g.lineWidth = 0.8 + rnd() * 1.6; g.shadowBlur = 6; g.stroke();
    }
    g.globalCompositeOperation = 'destination-in'; g.shadowBlur = 0;
    var masc = g.createRadialGradient(fx, fy, 60, fx, fy, 380);
    masc.addColorStop(0, 'rgba(0,0,0,1)'); masc.addColorStop(0.6, 'rgba(0,0,0,.8)'); masc.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(fx, fy); g.scale(1.25, 0.72); g.translate(-fx, -fy); g.fillStyle = masc; g.fillRect(-400, -400, 1900, 1600); g.restore();
    var tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }
})();
