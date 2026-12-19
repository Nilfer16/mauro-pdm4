/**
 * Escena 3D del estadio (Three.js). Se importa con import() solo cuando la sección se acerca.
 *
 * - Ring con primitivas: plataforma, lona, 4 postes con esquineros (rojo = Stendel, azul = Momo),
 *   12 cuerdas rojas (tubos) que se mecen apenas en el shader.
 * - Focos: haces volumétricos (conos aditivos con ruido) + luces reales que iluminan el ring.
 * - Niebla, polvo en la luz (partículas) y humo bajo sobre la lona.
 * - Fondo: ring-estadio.jpg (desenfocado) en una cúpula cilíndrica, solo la tribuna.
 * - Mauro con guantes como figura recortada parada en el ring, siempre de frente a la cámara.
 *
 * Modos: «entrada» (la cámara baja en grúa desde la tribuna hasta el borde del ring, atada al scroll)
 * y «noche» (el ring vacío, más oscuro, la cámara orbita y los focos barren).
 * Calidad: «alta» o «baja» (menos partículas y haces, sin sombras, pixel ratio 1). Ver README.
 */
import * as THREE from 'three';

export type Calidad = 'alta' | 'baja';
export type Modo = 'entrada' | 'noche';

export interface OpcionesEscena {
  canvas: HTMLCanvasElement;
  calidad: Calidad;
  modo: Modo;
  fondo: string;   // URL de la tribuna desenfocada
  figura?: string; // URL del recorte de Mauro (solo modo entrada)
  alPrimerCuadro?: () => void;
}

export interface Escena {
  setProgreso(p: number): void;
  iniciar(): void;
  pausar(): void;
  medir(): void;
  destruir(): void;
}

const ROJO = new THREE.Color('#ff2b3a');
const AZUL = new THREE.Color('#1f4fd1');
const LONA_Y = 1.0;
const MEDIA = 3; // medio lado del ring (postes en ±3)

export function calidadSugerida(): Calidad {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const nucleos = nav.hardwareConcurrency ?? 8;
  const memoria = nav.deviceMemory ?? 8;
  return nucleos <= 4 || memoria <= 4 ? 'baja' : 'alta';
}

/* ---------- Shaders ---------- */

// Ruido barato (value noise 3D) compartido por haces y humo.
const RUIDO = /* glsl */ `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float ruido(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
`;

function materialHaz(color: THREE.Color, intensidad: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: color }, uTiempo: { value: 0 }, uIntensidad: { value: intensidad } },
    vertexShader: /* glsl */ `
      varying float vLargo; varying vec3 vNormal; varying vec3 vVista; varying vec3 vPos;
      void main() {
        vLargo = uv.y;                       // 1 en la punta (el foco), 0 en la base
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        vPos = mundo.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vVista = normalize(cameraPosition - mundo.xyz);
        gl_Position = projectionMatrix * viewMatrix * mundo;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTiempo; uniform float uIntensidad;
      varying float vLargo; varying vec3 vNormal; varying vec3 vVista; varying vec3 vPos;
      ${RUIDO}
      void main() {
        float borde = pow(abs(dot(normalize(vNormal), vVista)), 1.6);     // más denso en el centro del cono
        float largo = smoothstep(0.0, 0.35, vLargo) * (0.35 + 0.65 * vLargo); // se apaga hacia la lona
        float humo = 0.55 + 0.45 * ruido(vPos * 1.4 + vec3(0.0, -uTiempo * 0.35, uTiempo * 0.12));
        float a = borde * largo * humo * uIntensidad;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

/* ---------- Construcción ---------- */

export function crearEscena(o: OpcionesEscena): Escena {
  const alta = o.calidad === 'alta';
  const noche = o.modo === 'noche';

  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: alta, powerPreference: 'high-performance' });
  // Pixel ratio: con 1 en un iPhone (que tiene 3) la escena se ampliaba ×3 y Mauro se veía pixelado.
  // Baja: hasta 1,5 (sigue liviano); alta: hasta 2.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, alta ? 2 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = noche ? 0.95 : 1.1;
  renderer.setClearColor(0x000000, 1);
  renderer.shadowMap.enabled = alta && !noche;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const escena = new THREE.Scene();
  escena.fog = new THREE.FogExp2(0x000000, noche ? 0.055 : 0.04);
  const camara = new THREE.PerspectiveCamera(42, 1, 0.1, 120);

  const limpiar: Array<{ dispose: () => void }> = [];
  const guardar = <T extends { dispose: () => void }>(x: T): T => { limpiar.push(x); return x; };
  const cargador = new THREE.TextureLoader();

  // Luces
  escena.add(new THREE.AmbientLight(0xffffff, noche ? 0.06 : 0.1));
  const clave = new THREE.SpotLight(0xffffff, noche ? 0 : 0, 22, Math.PI / 7, 0.55, 1.2);
  clave.position.set(0.8, 9, 2.5);
  clave.target.position.set(0, 1.6, 0);
  clave.castShadow = renderer.shadowMap.enabled;
  clave.shadow.mapSize.set(1024, 1024);
  clave.shadow.bias = -0.0008;
  escena.add(clave, clave.target);
  const luzRoja = new THREE.SpotLight(ROJO, noche ? 110 : 90, 26, Math.PI / 6, 0.7, 1.4);
  luzRoja.position.set(-6, 8, -3);
  luzRoja.target.position.set(-1, LONA_Y, 0);
  escena.add(luzRoja, luzRoja.target);
  const luzBlanca = new THREE.SpotLight(0xfff4e6, noche ? 50 : 120, 26, Math.PI / 6, 0.7, 1.4);
  luzBlanca.position.set(6, 8, 4);
  luzBlanca.target.position.set(1, LONA_Y, 0);
  escena.add(luzBlanca, luzBlanca.target);

  // Piso del estadio
  const piso = new THREE.Mesh(guardar(new THREE.CircleGeometry(45, 48)), guardar(new THREE.MeshStandardMaterial({ color: 0x070707, roughness: 1 })));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = renderer.shadowMap.enabled;
  escena.add(piso);

  // Plataforma y lona
  const negro = guardar(new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.95 }));
  const plataforma = new THREE.Mesh(guardar(new THREE.BoxGeometry(MEDIA * 2 + 0.8, LONA_Y, MEDIA * 2 + 0.8)), negro);
  plataforma.position.y = LONA_Y / 2;
  escena.add(plataforma);
  const lona = new THREE.Mesh(guardar(new THREE.PlaneGeometry(MEDIA * 2 + 0.7, MEDIA * 2 + 0.7)), guardar(new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.8 })));
  lona.rotation.x = -Math.PI / 2;
  lona.position.y = LONA_Y + 0.002;
  lona.receiveShadow = renderer.shadowMap.enabled;
  escena.add(lona);
  // Borde rojo del delantal
  const borde = guardar(new THREE.MeshStandardMaterial({ color: ROJO, emissive: ROJO, emissiveIntensity: 0.25, roughness: 0.6 }));
  for (const [x, z, w, d] of [[0, MEDIA + 0.4, MEDIA * 2 + 0.8, 0.02], [0, -MEDIA - 0.4, MEDIA * 2 + 0.8, 0.02], [MEDIA + 0.4, 0, 0.02, MEDIA * 2 + 0.8], [-MEDIA - 0.4, 0, 0.02, MEDIA * 2 + 0.8]] as const) {
    const b = new THREE.Mesh(guardar(new THREE.BoxGeometry(w, 0.08, d)), borde);
    b.position.set(x, LONA_Y - 0.04, z);
    escena.add(b);
  }

  // Postes y esquineros: rojo (Stendel) y azul (Momo) en esquinas opuestas, blancos los neutrales.
  const metal = guardar(new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.8, roughness: 0.35 }));
  const esquinas: Array<[number, number, THREE.Color]> = [
    [-MEDIA, MEDIA, ROJO], [MEDIA, -MEDIA, AZUL], [MEDIA, MEDIA, new THREE.Color(0xdddddd)], [-MEDIA, -MEDIA, new THREE.Color(0xdddddd)],
  ];
  const geoPoste = guardar(new THREE.CylinderGeometry(0.07, 0.07, 1.65, 12));
  const geoAlmohadilla = guardar(new THREE.BoxGeometry(0.26, 1.05, 0.26));
  for (const [x, z, color] of esquinas) {
    const poste = new THREE.Mesh(geoPoste, metal);
    poste.position.set(x, LONA_Y + 0.82, z);
    escena.add(poste);
    const almohadilla = new THREE.Mesh(geoAlmohadilla, guardar(new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.12 })));
    almohadilla.position.set(x, LONA_Y + 0.85, z);
    escena.add(almohadilla);
  }

  // Cuerdas: 3 alturas × 4 lados, con caída en el medio y un vaivén chico en el vertex shader.
  const uTiempo = { value: 0 };
  const matCuerda = guardar(new THREE.MeshStandardMaterial({ color: ROJO, emissive: new THREE.Color('#5a0010'), roughness: 0.45 }));
  matCuerda.onBeforeCompile = (s) => {
    s.uniforms.uTiempo = uTiempo;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTiempo; attribute float aCaida; attribute float aFase;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(uTiempo * 1.7 + aFase) * 0.018 * aCaida;');
  };
  const alturas = [0.42, 0.82, 1.22];
  const lados: Array<[number, number, number, number]> = [
    [-MEDIA, MEDIA, MEDIA, MEDIA], [MEDIA, MEDIA, MEDIA, -MEDIA], [MEDIA, -MEDIA, -MEDIA, -MEDIA], [-MEDIA, -MEDIA, -MEDIA, MEDIA],
  ];
  const SEG = 24;
  const RAD = 6;
  alturas.forEach((h, ia) => lados.forEach(([x1, z1, x2, z2], il) => {
    const y = LONA_Y + h;
    const medio = new THREE.Vector3((x1 + x2) / 2, y - 0.05, (z1 + z2) / 2);
    const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, y, z1), medio, new THREE.Vector3(x2, y, z2));
    const geo = guardar(new THREE.TubeGeometry(curva, SEG, 0.032, RAD, false));
    const n = geo.attributes.position.count;
    const caida = new Float32Array(n);
    const fase = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = Math.floor(i / (RAD + 1)) / SEG;
      caida[i] = Math.sin(Math.PI * t);
      fase[i] = ia * 1.3 + il * 0.7;
    }
    geo.setAttribute('aCaida', new THREE.BufferAttribute(caida, 1));
    geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
    escena.add(new THREE.Mesh(geo, matCuerda));
  }));

  // Los focos cuelgan de la oscuridad (sin estructura visible: se veía como un marco negro).
  const T = 4.6;

  // Haces volumétricos
  type Haz = { malla: THREE.Mesh; material: THREE.ShaderMaterial; base: THREE.Vector3; objetivo: THREE.Vector3; fase: number };
  const haces: Haz[] = [];
  const crearHaz = (desde: THREE.Vector3, hacia: THREE.Vector3, color: THREE.Color, radio: number, intensidad: number): void => {
    const largo = desde.distanceTo(hacia);
    const geo = guardar(new THREE.ConeGeometry(radio, largo, 32, 1, true));
    geo.translate(0, -largo / 2, 0);
    geo.rotateX(-Math.PI / 2);
    const material = guardar(materialHaz(color, intensidad));
    const malla = new THREE.Mesh(geo, material);
    malla.position.copy(desde);
    malla.lookAt(hacia);
    malla.renderOrder = 2;
    escena.add(malla);
    haces.push({ malla, material, base: desde.clone(), objetivo: hacia.clone(), fase: Math.random() * 10 });
  };
  const blanco = new THREE.Color(0xfff1dc);
  const focos: Array<[THREE.Vector3, THREE.Vector3, THREE.Color, number]> = [
    [new THREE.Vector3(0.8, 8.1, 2.5), new THREE.Vector3(0, LONA_Y, 0), blanco, 1.5],
    [new THREE.Vector3(-T, 8.1, T), new THREE.Vector3(-1.2, LONA_Y, 0.8), ROJO, 1.7],
    [new THREE.Vector3(T, 8.1, -T), new THREE.Vector3(1.2, LONA_Y, -0.8), blanco, 1.6],
    [new THREE.Vector3(T, 8.1, T), new THREE.Vector3(0.8, LONA_Y, 1.4), ROJO, 1.5],
    [new THREE.Vector3(-T, 8.1, -T), new THREE.Vector3(-0.8, LONA_Y, -1.4), blanco, 1.4],
    [new THREE.Vector3(0, 8.1, -T), new THREE.Vector3(0, LONA_Y, -1.6), ROJO, 1.3],
  ];
  (alta ? focos : focos.slice(0, 4)).forEach(([d, h, c, r]) => crearHaz(d, h, c, r, noche ? 0.62 : 0.55));

  // Polvo en la luz
  const N = alta ? 1400 : 350;
  const posPolvo = new Float32Array(N * 3);
  const semPolvo = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    posPolvo[i * 3] = (Math.random() - 0.5) * 9;
    posPolvo[i * 3 + 1] = LONA_Y + Math.random() * 7;
    posPolvo[i * 3 + 2] = (Math.random() - 0.5) * 9;
    semPolvo[i] = Math.random();
  }
  const geoPolvo = guardar(new THREE.BufferGeometry());
  geoPolvo.setAttribute('position', new THREE.BufferAttribute(posPolvo, 3));
  geoPolvo.setAttribute('aSemilla', new THREE.BufferAttribute(semPolvo, 1));
  const matPolvo = guardar(new THREE.ShaderMaterial({
    uniforms: { uTiempo, uEscala: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      uniform float uTiempo; uniform float uEscala; attribute float aSemilla; varying float vBrillo;
      void main() {
        vec3 p = position;
        p.y = ${LONA_Y.toFixed(1)} + mod(p.y - ${LONA_Y.toFixed(1)} + uTiempo * (0.05 + aSemilla * 0.08), 7.0);
        p.x += sin(uTiempo * 0.3 + aSemilla * 20.0) * 0.25;
        p.z += cos(uTiempo * 0.25 + aSemilla * 15.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float centro = 1.0 - smoothstep(0.5, 4.5, length(p.xz));      // más polvo visible bajo los focos
        vBrillo = centro * (0.35 + 0.65 * fract(aSemilla * 7.13 + uTiempo * 0.1));
        gl_PointSize = (1.4 + aSemilla * 2.6) * uEscala * (12.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vBrillo;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vBrillo * 0.8;
        gl_FragColor = vec4(vec3(1.0, 0.95, 0.88) * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  escena.add(new THREE.Points(geoPolvo, matPolvo));

  // Humo bajo sobre la lona (tapa las piernas de la figura recortada)
  const matHumo = guardar(new THREE.ShaderMaterial({
    uniforms: { uTiempo },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vPos; void main(){ vUv = uv; vec4 m = modelMatrix * vec4(position,1.0); vPos = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: /* glsl */ `
      uniform float uTiempo; varying vec2 vUv; varying vec3 vPos;
      ${RUIDO}
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float n = ruido(vec3(vPos.xz * 0.9, uTiempo * 0.15)) * 0.7 + ruido(vec3(vPos.xz * 2.3, uTiempo * 0.3)) * 0.3;
        float a = smoothstep(1.0, 0.2, r) * n * 0.5;
        gl_FragColor = vec4(vec3(0.85) * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  const geoHumo = guardar(new THREE.PlaneGeometry(7.5, 7.5));
  [0.05, 0.22, 0.4].forEach((h, i) => {
    const capa = new THREE.Mesh(geoHumo, matHumo);
    capa.rotation.x = -Math.PI / 2;
    capa.rotation.z = i * 0.8;
    capa.position.y = LONA_Y + h;
    capa.renderOrder = 3;
    escena.add(capa);
  });

  // Fondo: la tribuna de ring-estadio.jpg en una cúpula cilíndrica (solo la parte de arriba de la foto).
  const texFondo = guardar(cargador.load(o.fondo));
  texFondo.colorSpace = THREE.SRGBColorSpace;
  texFondo.wrapS = THREE.RepeatWrapping;
  texFondo.repeat.set(-1, 0.55);
  texFondo.offset.set(1, 0.45);
  const arco = Math.PI * 1.15;
  const cupula = new THREE.Mesh(
    guardar(new THREE.CylinderGeometry(32, 32, 20, 48, 1, true, Math.PI - arco / 2, arco)),
    guardar(new THREE.MeshBasicMaterial({ map: texFondo, side: THREE.BackSide, fog: false, color: new THREE.Color(noche ? 0.55 : 1.15, noche ? 0.55 : 1.15, noche ? 0.62 : 1.15) })),
  );
  cupula.position.y = 9;
  escena.add(cupula);

  // Mauro: figura recortada parada en el ring (solo en la entrada).
  let figura: THREE.Mesh | null = null;
  const uLuz = { value: 0 };
  if (o.figura && !noche) {
    const tex = guardar(cargador.load(o.figura));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // más nítida vista en ángulo
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const ALTO = 2.25;
    const geo = guardar(new THREE.PlaneGeometry(ALTO * (765 / 1024), ALTO));
    geo.translate(0, ALTO / 2, 0);
    const mat = guardar(new THREE.ShaderMaterial({
      uniforms: { uMapa: { value: tex }, uLuz, uTiempo },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMapa; uniform float uLuz; uniform float uTiempo; varying vec2 vUv;
        void main() {
          vec4 c = texture2D(uMapa, vUv);
          float pie = smoothstep(0.02, 0.3, vUv.y);                       // se funde con el humo
          float foco = 0.55 + 0.45 * smoothstep(0.15, 0.95, vUv.y);        // luz cenital: más arriba, más luz
          float parpadeo = 0.97 + 0.03 * sin(uTiempo * 23.0);
          vec3 col = c.rgb * foco * uLuz * parpadeo * 1.15;
          // Contraluz rojo en los bordes del recorte
          float borde = smoothstep(0.55, 0.0, c.a) * step(0.02, c.a);
          col += vec3(1.0, 0.17, 0.23) * borde * 0.6 * uLuz;
          float a = c.a * pie * smoothstep(0.0, 0.15, uLuz);
          if (a < 0.02) discard;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
    }));
    figura = new THREE.Mesh(geo, mat);
    figura.position.set(0, LONA_Y - 0.25, 0.2);
    figura.renderOrder = 1;
    if (renderer.shadowMap.enabled) {
      figura.castShadow = true;
      figura.customDepthMaterial = guardar(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }));
    }
    escena.add(figura);
  }

  /* ---------- Cámara ---------- */
  const recorrido = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 12, 23),     // arriba en la tribuna
    new THREE.Vector3(-7, 8.5, 15),
    new THREE.Vector3(5.5, 4.4, 10),  // bajando en grúa
    new THREE.Vector3(0.8, 2.55, 6.6),// borde del ring, a la altura de la cara
  ]);
  const mirarDesde = new THREE.Vector3(0, 1.2, 0);
  const mirarHasta = new THREE.Vector3(0, 2.25, 0.2);
  const mira = new THREE.Vector3();
  let progreso = 0;
  let suave = 0;

  const ubicarCamara = (t: number, tiempo: number): void => {
    if (noche) {
      const ang = -0.6 + t * 1.6 + tiempo * 0.04;
      camara.position.set(Math.sin(ang) * 11, 5 + Math.sin(tiempo * 0.2) * 0.3, Math.cos(ang) * 11);
      camara.lookAt(0, 1.8, 0);
      return;
    }
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOutQuad
    recorrido.getPointAt(e, camara.position);
    camara.position.y += Math.sin(tiempo * 0.6) * 0.03; // respiración de cámara en mano
    mira.lerpVectors(mirarDesde, mirarHasta, e);
    // En vertical (celular) el ángulo es más abierto y Mauro quedaba chico: al final la cámara se acerca más.
    if (camara.aspect < 0.8) camara.position.lerp(mira, 0.25 * e * e * e);
    camara.lookAt(mira);
  };

  /* ---------- Bucle ---------- */
  // Tiempo propio que solo avanza mientras la escena está en pantalla.
  let tiempo = 0;
  let ultimoCuadro = 0;
  let corriendo = false;
  let primerCuadro = false;
  let idCuadro = 0;

  const cuadro = (): void => {
    if (!corriendo) return;
    const ahora = performance.now();
    const dt = Math.min(0.1, (ahora - ultimoCuadro) / 1000);
    tiempo += dt;
    ultimoCuadro = ahora;
    const t = tiempo;
    uTiempo.value = t;
    // Suavizado que no depende de los cuadros por segundo (igual en un celular lento).
    suave += (progreso - suave) * (1 - Math.exp(-dt * 7));
    ubicarCamara(suave, t);

    // La figura aparece cuando se prende el foco (entre 45 % y 75 % del recorrido).
    if (figura) {
      const luz = THREE.MathUtils.smoothstep(suave, 0.42, 0.72);
      uLuz.value = luz;
      clave.intensity = luz * 160;
      figura.rotation.y = Math.atan2(camara.position.x - figura.position.x, camara.position.z - figura.position.z);
    }
    // Los focos se mecen; de noche barren más.
    for (const h of haces) {
      const amp = noche ? 1.4 : 0.35;
      const obj = h.objetivo.clone();
      obj.x += Math.sin(t * (noche ? 0.5 : 0.3) + h.fase) * amp;
      obj.z += Math.cos(t * (noche ? 0.4 : 0.25) + h.fase) * amp;
      h.malla.lookAt(obj);
      h.material.uniforms.uTiempo.value = t;
    }
    renderer.render(escena, camara);
    if (!primerCuadro) { primerCuadro = true; o.alPrimerCuadro?.(); }
    idCuadro = requestAnimationFrame(cuadro);
  };

  const medir = (): void => {
    const w = o.canvas.clientWidth || window.innerWidth;
    const h = o.canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    // En vertical (celular) abrir un poco el ángulo para que entre el ring.
    camara.fov = camara.aspect < 0.8 ? 58 : 42;
    camara.updateProjectionMatrix();
  };
  medir();

  return {
    setProgreso(p: number) { progreso = THREE.MathUtils.clamp(p, 0, 1); },
    iniciar() {
      if (corriendo) return;
      corriendo = true;
      ultimoCuadro = performance.now();
      idCuadro = requestAnimationFrame(cuadro);
    },
    pausar() {
      corriendo = false;
      cancelAnimationFrame(idCuadro);
    },
    medir,
    destruir() {
      corriendo = false;
      cancelAnimationFrame(idCuadro);
      limpiar.forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
