// Motor 3D da intro (three.js puro). Este módulo só é carregado por import() dinâmico,
// dentro de um bloco @defer: quem já viu a intro não baixa o three.js.
//
// Escala real, em metros: peão Staunton de 5,2 cm e casas de 5,6 cm. A casa onde o peão
// termina fica na origem; o tabuleiro fica em y = 0.

import {
  AgXToneMapping,
  Bone,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Euler,
  FogExp2,
  Group,
  LatheGeometry,
  Material,
  Matrix4,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  QuadraticBezierCurve3,
  Quaternion,
  RepeatWrapping,
  Scene,
  SkinnedMesh,
  SpotLight,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  AdditiveBlending,
  BoxGeometry,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PAWN_CABECA, PAWN_PROFILE } from '../../../shared/logo/pawn-profile';
import { HAND_ORIENTACAO, HAND_POSE, HAND_RELEASE, PoseMao } from './hand-pose';

export interface OpcoesIntro {
  /** URL da pasta dos assets (ex.: "/intro/"). */
  readonly base: string;
  /** Mobile: sem sombra real, sem partículas, peão com 32 segmentos, sem antialias. */
  readonly mobile: boolean;
  /** Fração (0–1) dos assets já baixados, para a barra de carregamento. */
  readonly aoCarregar?: (fracao: number) => void;
}

/** Retângulo em px, relativo ao canto superior esquerdo do canvas. */
export interface RetanguloSlot {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

export interface CenaIntro {
  /** Calcula o quadro do progresso (0–1) e redesenha uma vez. */
  definirProgresso(p: number): void;
  redimensionar(largura: number, altura: number): void;
  /** Onde o peão deve terminar na tela (o slot do "I" da logo). */
  encaixarLogo(slot: RetanguloSlot | null): void;
  descartar(): void;
}

// ---------------------------------------------------------------- constantes da cena
const ALTURA_PEAO = 0.052;
const CASA = 0.056;
const CABECA_Y = PAWN_CABECA.cy * ALTURA_PEAO;
const COR_LUZ = 0xffcf96;
const COR_RIM = 0x8fb0ff;
const NEVOA = 0.55;
/** Iluminância desejada no assunto; a intensidade do spot é E·d² (decay físico = 2). */
const ILUMINANCIA = 15;
const RIM = 9;

// Pontas dos dedos: comprimento aproximado da última falange (m).
const PONTAS: Readonly<Record<string, number>> = { thumb_03_r: 0.026, index_03_r: 0.021, middle_03_r: 0.023 };

export async function criarCenaIntro(canvas: HTMLCanvasElement, opcoes: OpcoesIntro): Promise<CenaIntro> {
  const { mobile, base } = opcoes;

  // ------------------------------------------------------------------ renderer
  const renderer = new WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.setClearColor(0x000000, 1);
  renderer.shadowMap.enabled = !mobile;
  // PCFSoftShadowMap foi removido no three r18x: o PCFShadowMap agora é suave (shadow.radius).
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.background = new Color(0x000000);
  const nevoa = new FogExp2(0x000000, NEVOA);
  scene.fog = nevoa;

  // Reflexos suaves sem baixar HDRI.
  const pmrem = new PMREMGenerator(renderer);
  const ambiente = new RoomEnvironment();
  const envRT = pmrem.fromScene(ambiente, 0.04);
  ambiente.traverse((o) => descartarObjeto(o));
  pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.1;

  const camera = new PerspectiveCamera(mobile ? 36 : 30, 1, 0.01, 8);

  // ------------------------------------------------------------------ assets
  let carregados = 0;
  const total = 7;
  const avancar = <T>(promessa: Promise<T>): Promise<T> =>
    promessa.then((valor) => {
      carregados++;
      opcoes.aoCarregar?.(carregados / total);
      return valor;
    });
  const texLoader = new TextureLoader();
  const tex = (nome: string, cor = false) =>
    avancar(texLoader.loadAsync(`${base}${nome}.webp`)).then((t) => {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = mobile ? 2 : 4;
      if (cor) t.colorSpace = SRGBColorSpace;
      return t;
    });
  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  const [buxoDiff, buxoRough, buxoNor, escuraDiff, escuraRough, escuraNor, gltf] = await Promise.all([
    tex('buxo-diff', true),
    tex('buxo-rough'),
    tex('buxo-nor'),
    tex('escura-diff', true),
    tex('escura-rough'),
    tex('escura-nor'),
    avancar(gltfLoader.loadAsync(`${base}hand.glb`)),
  ]);

  // ------------------------------------------------------------------ peão
  const perfil = PAWN_PROFILE.map((p) => new Vector2(p.x * ALTURA_PEAO, p.y * ALTURA_PEAO));
  const geoPeao = new LatheGeometry(perfil, mobile ? 32 : 48);
  const matPeao = new MeshPhysicalMaterial({
    map: buxoDiff,
    roughnessMap: buxoRough,
    normalMap: buxoNor,
    normalScale: new Vector2(0.4, 0.4),
    roughness: 0.62,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  const peao = new Mesh(geoPeao, matPeao);
  peao.castShadow = true;
  peao.position.y = -CABECA_Y; // o "rig" gira em torno da cabeça (ponto da pinça)

  // ------------------------------------------------------------------ mão
  const raizMao = gltf.scene;
  const ossos = new Map<string, Bone>();
  const repouso = new Map<string, Quaternion>();
  const malhas: Mesh[] = [];
  const matPele = new MeshPhysicalMaterial({
    color: 0x150e0b,
    roughness: 0.6,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new Color(0x7a5546),
  });
  raizMao.traverse((o) => {
    if ((o as Bone).isBone) {
      ossos.set(o.name, o as Bone);
      repouso.set(o.name, o.quaternion.clone());
    }
    if ((o as Mesh).isMesh) {
      const m = o as Mesh;
      descartarMaterial(m.material as Material);
      m.material = matPele;
      m.castShadow = true;
      m.frustumCulled = false;
      recalcularNormais(m);
      malhas.push(m);
    }
  });
  const malhaMao = malhas[0];
  if (!malhaMao || ossos.size < 16) throw new Error('Modelo da mão inválido');

  const qTmp = new Quaternion();
  const eTmp = new Euler();
  const aplicarPose = (a: PoseMao, b: PoseMao, t: number) => {
    for (const [nome, osso] of ossos) {
      const ra = a[nome];
      const rb = b[nome];
      if (!ra || !rb) continue;
      eTmp.set(MathUtils.lerp(ra[0], rb[0], t), MathUtils.lerp(ra[1], rb[1], t), MathUtils.lerp(ra[2], rb[2], t));
      osso.quaternion.copy(repouso.get(nome)!).multiply(qTmp.setFromEuler(eTmp));
    }
  };

  // Hierarquia: rig (na cabeça do peão) > grupoMao (orientação) > ancora (desloca a pinça para a origem).
  // Tudo é medido com a mão ainda solta (sem pai), no espaço da própria raiz do glTF.
  raizMao.updateWorldMatrix(false, true);
  const posOsso = (nome: string) => new Vector3().setFromMatrixPosition(ossos.get(nome)!.matrixWorld);
  const ponta = (nome: string) => {
    const osso = ossos.get(nome)!;
    const eixo = new Vector3(0, 1, 0).transformDirection(osso.matrixWorld);
    return posOsso(nome).addScaledVector(eixo, PONTAS[nome]);
  };

  // Repouso: pulso e eixo pulso→nós dos dedos, para escurecer o pulso (o modelo não tem antebraço).
  const pulsoRep = posOsso('hand_r');
  const eixoPalma = posOsso('middle_01_r').sub(pulsoRep).normalize();
  const indicadorRep = ponta('index_03_r');
  aplicarFadePulso(malhaMao, pulsoRep, eixoPalma);
  // Normal do dorso: perpendicular à palma, do lado oposto ao que os dedos fecham.
  const dorso = posOsso('index_01_r').sub(pulsoRep).cross(posOsso('pinky_01_r').sub(pulsoRep)).normalize();

  aplicarPose(HAND_POSE, HAND_POSE, 0);
  raizMao.updateWorldMatrix(false, true);
  const polegar = ponta('thumb_03_r');
  const indicador = ponta('index_03_r');
  const dedos = indicador.clone().add(ponta('middle_03_r')).multiplyScalar(0.5);
  const pinca = polegar.add(dedos).multiplyScalar(0.5);
  if (dorso.dot(indicador.sub(indicadorRep)) > 0) dorso.negate();

  const ancora = new Group();
  ancora.position.copy(pinca).negate();
  ancora.add(raizMao);
  const grupoMao = new Group();
  grupoMao.quaternion.copy(orientarMao(pinca.clone().sub(posOsso('hand_r')), dorso));
  grupoMao.add(ancora);

  // Grupo do movimento da mão (recuo e inclinação), separado da orientação calculada.
  const movMao = new Group();
  movMao.add(grupoMao);
  const rig = new Group();
  rig.add(peao, movMao);

  // ------------------------------------------------------------------ tabuleiro
  const tabuleiro = criarTabuleiro(buxoDiff, buxoNor, escuraDiff, escuraRough, escuraNor, !mobile);
  tabuleiro.visible = false;
  // Cores originais do tabuleiro, para escurecê-lo até o preto no fim (o enquadramento final é
  // horizontal: o tabuleiro vira uma faixa de perfil que não existe na logo SVG).
  const matsTabuleiro: Array<{ mat: MeshStandardMaterial; cor: Color; env: number }> = [];
  tabuleiro.traverse((o) => {
    const mat = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (mat?.isMeshStandardMaterial) matsTabuleiro.push({ mat, cor: mat.color.clone(), env: mat.envMapIntensity });
  });

  // Sombra de contato falsa (mobile): gradiente radial sob o peão.
  let sombraContato: Mesh | null = null;
  if (mobile) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    sombraContato = new Mesh(
      new PlaneGeometry(ALTURA_PEAO * 1.3, ALTURA_PEAO * 1.3),
      new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }),
    );
    sombraContato.rotation.x = -Math.PI / 2;
    sombraContato.position.y = 0.0006;
    tabuleiro.add(sombraContato);
  }

  // ------------------------------------------------------------------ luzes
  const spot = new SpotLight(COR_LUZ, 1, 0, 0.17, 0.85, 2);
  spot.castShadow = !mobile;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.camera.near = 0.05;
  spot.shadow.camera.far = 2.5;
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.0008;
  spot.shadow.radius = 4;
  const alvoSpot = new Object3D();
  spot.target = alvoSpot;

  // Rim light: spot frio, rasante, por trás do peão; contorna dedos e peão sem lavar o tabuleiro.
  const rim = new SpotLight(COR_RIM, 1, 0, 0.3, 0.6, 2);
  const alvoRim = new Object3D();
  rim.target = alvoRim;
  const RIM_OFFSET = new Vector3(0.14, 0.1, -0.46);

  // Poeira no cone de luz (só desktop): estática, deriva junto com o scroll.
  let poeira: Points | null = null;
  if (!mobile) poeira = criarPoeira(260);

  scene.add(rig, tabuleiro, spot, alvoSpot, rim, alvoRim);
  if (poeira) scene.add(poeira);

  // ------------------------------------------------------------------ roteiro
  let slot: RetanguloSlot | null = null;
  let largura = 1;
  let altura = 1;
  let ultimoP = 0;

  const vA = new Vector3();
  const vB = new Vector3();
  const olhar = new Vector3();
  const camFinal = new Vector3();
  const spotSeguir = new Vector3();
  const SPOT_FINAL = new Vector3(-0.2, 0.78, 0.22);

  // Arco do peão: Bézier quadrática com o controle na altura do início ⇒ y = topo − k·s²
  // (parábola) e z linear em s. Começa no fundo e alto; termina pousado na casa (origem).
  const ARCO_TOPO = 0.36;
  const POUSO = 0.018;
  const ARCO = new QuadraticBezierCurve3(
    new Vector3(0, ARCO_TOPO, -1.8),
    new Vector3(0, ARCO_TOPO, -0.9),
    new Vector3(0, CABECA_Y + POUSO, 0),
  );
  const ARCO_FIM = ARCO.getPoint(1);
  const vArco = new Vector3();
  // y: parábola topo − k·t² até POUSO acima da casa (p = 0.685); depois pousa com ease-out.
  // z: ease-in-out, termina em 0.72, antes do toque, para o peão não deslizar na casa.
  const posicaoArco = (p: number, destino: Vector3) => {
    const ty = MathUtils.clamp((p - 0.08) / 0.605, 0, 1);
    const y = ARCO.getPoint(ty, vArco).y - POUSO * faixa(p, 0.685, 0.75, saida);
    return ARCO.getPoint(faixa(p, 0.08, 0.72, suave), destino).setY(y);
  };
  const KEY_CAMERA: Array<[number, number, number, number]> = [
    // A câmera começa acima do arco, olhando um pouco para baixo: ao se aproximar, o peão
    // desce na tela (com a câmera abaixo dele, a aproximação o faria subir).
    [0.08, 0, 0.46, 0.75],
    [0.35, 0, 0.44, 0.3],
    [0.48, 0, 0.3, -0.06],
    [0.58, 0, 0.18, 0.08],
    [0.7, 0.095, 0.028, 0.3],
    [0.85, 0.08, 0.028, 0.26],
  ];
  const OLHAR_INICIO = new Vector3(0, 0.07, -1.4);

  // Vértices do peão já na posição final (pousado na casa), para medir a silhueta na tela.
  const BASE_FINAL = posicaoArco(1, new Vector3()).add(peao.position);
  const posPeao = geoPeao.getAttribute('position');
  const vertPeao: Vector3[] = [];
  for (let i = 0; i < posPeao.count; i++) vertPeao.push(new Vector3().fromBufferAttribute(posPeao, i).add(BASE_FINAL));
  const camMedida = new PerspectiveCamera();
  const vMedida = new Vector3();
  /** Caixa (px) do peão final visto de `pos`, olhando na horizontal. */
  const medirPeao = (pos: Vector3) => {
    camMedida.copy(camera);
    camMedida.position.copy(pos);
    camMedida.lookAt(pos.x, pos.y, pos.z - 1);
    camMedida.updateMatrixWorld();
    let esq = Infinity, dir = -Infinity, topo = Infinity, base = -Infinity;
    for (const v of vertPeao) {
      vMedida.copy(v).project(camMedida);
      const x = ((vMedida.x + 1) / 2) * largura;
      const y = ((1 - vMedida.y) / 2) * altura;
      if (x < esq) esq = x;
      if (x > dir) dir = x;
      if (y < topo) topo = y;
      if (y > base) base = y;
    }
    return { esq, dir, topo, base };
  };

  let finalSujo = true;
  /**
   * Câmera do último quadro: o peão pousado ocupa exatamente o slot do "I" (base na base do
   * slot, mesma altura, centrado), para o crossfade com o SVG não ter salto. Começa pela conta
   * analítica e corrige a perspectiva medindo a silhueta projetada (converge em 2–3 passos).
   */
  const calcularCameraFinal = (destino: Vector3) => {
    finalSujo = false;
    if (!slot || slot.altura <= 0) return destino.set(0, 0.028, 0.42);
    const tanMeio = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const d = (ALTURA_PEAO * altura) / (2 * tanMeio * slot.altura);
    const nx = ((slot.x + slot.largura / 2) / largura) * 2 - 1;
    const ny = 1 - ((slot.y + slot.altura) / altura) * 2;
    destino.set(BASE_FINAL.x - nx * d * tanMeio * camera.aspect, BASE_FINAL.y - ny * d * tanMeio, BASE_FINAL.z + d);
    const alvoBase = slot.y + slot.altura;
    const alvoCx = slot.x + slot.largura / 2;
    for (let i = 0; i < 4; i++) {
      const m = medirPeao(destino);
      destino.z = BASE_FINAL.z + (destino.z - BASE_FINAL.z) * ((m.base - m.topo) / slot.altura);
      const m2 = medirPeao(destino);
      const mPorPx = (2 * (destino.z - BASE_FINAL.z) * tanMeio) / altura;
      destino.y -= (m2.base - alvoBase) * mPorPx;
      destino.x += ((m2.esq + m2.dir) / 2 - alvoCx) * mPorPx;
    }
    return destino;
  };

  const quadro = (p: number) => {
    // --- rig (centro da cabeça do peão): metade descendente de uma parábola (∩).
    // z avança com ease-in-out; y cai como topo − k·t² (t linear), acelerando no fim.
    const s = faixa(p, 0.08, 0.75, suave);
    posicaoArco(p, rig.position);
    // Pitch segue a tangente do arco (no máximo ~17°) e volta a zero antes de pousar,
    // com uma acomodação mínima (leve contra-inclinação), sem quicar.
    posicaoArco(Math.min(p + 0.004, 0.75), vA).sub(rig.position);
    const pitch = MathUtils.clamp(Math.atan2(-vA.y, vA.z), 0, MathUtils.degToRad(17));
    const pousa = faixa(p, 0.66, 0.74, suave);
    rig.rotation.set(pitch * (1 - pousa) - 0.035 * janela(p, 0.7, 0.725, 0.745), 0.08 * janela(p, 0.3, 0.45, 0.66), 0);
    // O peão gira entre os dedos para a luz passar pelos veios.
    peao.rotation.y = MathUtils.lerp(-0.6, 0.9, s);

    // --- mão: pinça → soltar → volta pelo mesmo arco (sobe e recua) e some antes de 0.82
    aplicarPose(HAND_POSE, HAND_RELEASE, faixa(p, 0.75, 0.77, suave));
    const volta = 0.6 * faixa(p, 0.765, 0.815, entrada);
    ARCO.getPoint(1 - volta, movMao.position).sub(ARCO_FIM);
    movMao.rotation.x = -0.25 * (volta / 0.6);
    movMao.visible = p < 0.815;
    malhaMao.castShadow = p < 0.765;

    // --- câmera: aproxima (dolly) enquanto o peão desce; depois desce ao tabuleiro
    interpolarChaves(KEY_CAMERA, p, camera.position, []);
    // Olhar: no início fixo (o peão atravessa o quadro de cima para baixo), depois acompanha o
    // peão e, por fim, desce para a casa de destino.
    olhar.copy(OLHAR_INICIO).lerp(rig.position, faixa(p, 0.4, 0.55, suave));
    olhar.lerp(vB.set(0, 0.022, 0), faixa(p, 0.6, 0.7, suave));
    const recua = faixa(p, 0.85, 1, suave);
    if (recua > 0) {
      if (finalSujo) calcularCameraFinal(camFinal);
      camera.position.lerp(camFinal, recua);
      olhar.lerp(vA.copy(camFinal).setZ(camFinal.z - 1), recua);
    }
    camera.lookAt(olhar);

    // --- luz: segue o peão de perto (sem alcançar o tabuleiro) e depois assume o alto da cena
    spotSeguir.copy(rig.position).add(vA.set(-0.08, 0.22, 0.2));
    const fixa = faixa(p, 0.55, 0.7, suave);
    spot.position.lerpVectors(spotSeguir, SPOT_FINAL, fixa);
    // O alvo acompanha o peão até ele pousar na casa (origem).
    alvoSpot.position.copy(rig.position).setY(rig.position.y - 0.02);
    const d = spot.position.distanceTo(alvoSpot.position);
    spot.distance = MathUtils.lerp(d * 1.35, 3, fixa);
    spot.intensity = ILUMINANCIA * d * d * faixa(p, 0.06, 0.2, suave);
    alvoRim.position.copy(rig.position);
    rim.position.copy(rig.position).add(RIM_OFFSET);
    // O rim nunca chega ao tabuleiro: apaga antes de ele aparecer.
    rim.intensity = RIM * RIM_OFFSET.lengthSq() * faixa(p, 0.06, 0.24, suave) * (1 - faixa(p, 0.48, 0.56, suave));
    rim.visible = p < 0.56;

    const apaga = 1 - faixa(p, 0.9, 1, suave);
    tabuleiro.visible = p > 0.56 && apaga > 0.01;
    for (const t of matsTabuleiro) {
      t.mat.color.copy(t.cor).multiplyScalar(apaga);
      t.mat.envMapIntensity = t.env * apaga;
    }
    if (sombraContato) {
      sombraContato.visible = p > 0.62;
      (sombraContato.material as MeshBasicMaterial).opacity = faixa(p, 0.62, 0.75, suave);
    }
    if (poeira) {
      poeira.visible = p > 0.56 && p < 0.98;
      (poeira.material as PointsMaterial).opacity = 0.32 * janela(p, 0.56, 0.72, 0.98);
      poeira.position.y = p * 0.03;
      poeira.rotation.y = p * 0.4;
    }

    // Névoa some no fim, para o peão não "apagar" quando a câmera recua até o enquadramento da logo.
    nevoa.density = NEVOA * (1 - recua);
  };

  const renderizar = () => renderer.render(scene, camera);

  const api: CenaIntro = {
    definirProgresso(p: number) {
      ultimoP = MathUtils.clamp(p, 0, 1);
      quadro(ultimoP);
      renderizar();
    },
    redimensionar(w: number, h: number) {
      largura = Math.max(1, w);
      altura = Math.max(1, h);
      renderer.setSize(largura, altura, false);
      camera.aspect = largura / altura;
      camera.updateProjectionMatrix();
      finalSujo = true;
      api.definirProgresso(ultimoP);
    },
    encaixarLogo(novo: RetanguloSlot | null) {
      slot = novo;
      finalSujo = true;
      if (ultimoP > 0.85) api.definirProgresso(ultimoP);
    },
    descartar() {
      scene.traverse((o) => descartarObjeto(o));
      scene.environment = null;
      for (const t of [buxoDiff, buxoRough, buxoNor, escuraDiff, escuraRough, escuraNor]) t.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  // Compila os shaders antes do primeiro scroll para não travar no início.
  quadro(0);
  renderer.compile(scene, camera);
  return api;
}

// ---------------------------------------------------------------- tabuleiro
function criarTabuleiro(
  claraDiff: Texture,
  claraNor: Texture,
  escuraDiff: Texture,
  escuraRough: Texture,
  escuraNor: Texture,
  sombras: boolean,
): Group {
  const grupo = new Group();
  // Casas com UV sorteado (recorte de 1/4 da textura, girado) para o veio não se repetir.
  const casas = (clara: boolean) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    let aleatorio = clara ? 7 : 13;
    const rnd = () => ((aleatorio = (aleatorio * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        if (((i + j) % 2 === 0) !== clara) continue;
        const x0 = (i - 3.5) * CASA;
        const z0 = (j - 3.5) * CASA;
        const h = CASA / 2;
        const n = pos.length / 3;
        pos.push(x0 - h, 0, z0 + h, x0 + h, 0, z0 + h, x0 + h, 0, z0 - h, x0 - h, 0, z0 - h);
        const u = rnd() * 0.7;
        const v = rnd() * 0.7;
        const s = 0.28;
        const cantos = [[u, v], [u + s, v], [u + s, v + s], [u, v + s]];
        const giro = (i + j * 3) % 2;
        for (let k = 0; k < 4; k++) uv.push(...cantos[(k + giro) % 4]);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  const matClara = new MeshStandardMaterial({ map: claraDiff, normalMap: claraNor, color: 0xa8916c, roughness: 0.68, envMapIntensity: 0.15 });
  const matEscura = new MeshStandardMaterial({ map: escuraDiff, roughnessMap: escuraRough, normalMap: escuraNor, color: 0x7a5a48, roughness: 0.8, envMapIntensity: 0.15 });
  const claras = new Mesh(casas(true), matClara);
  const escuras = new Mesh(casas(false), matEscura);
  claras.receiveShadow = escuras.receiveShadow = sombras;

  const borda = 0.024;
  const lado = CASA * 8 + borda * 2;
  const moldura = new Mesh(
    new BoxGeometry(lado, 0.018, lado),
    new MeshStandardMaterial({ map: escuraDiff, color: 0x5a4030, roughness: 0.6 }),
  );
  moldura.position.y = -0.009 - 0.0004;
  moldura.receiveShadow = sombras;
  grupo.add(claras, escuras, moldura);
  // A casa de destino (centro de uma casa) fica na origem.
  grupo.position.set(CASA / 2, 0, CASA / 2);
  return grupo;
}

// ---------------------------------------------------------------- poeira
function criarPoeira(qtd: number): Points {
  const pos = new Float32Array(qtd * 3);
  const cor = new Float32Array(qtd * 3);
  let s = 42;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < qtd; i++) {
    // Dentro do cone do spot final (do alto-esquerda até a origem).
    const t = rnd();
    const r = 0.012 + t * 0.09 * Math.sqrt(rnd());
    const a = rnd() * Math.PI * 2;
    const x = -0.2 * t + Math.cos(a) * r;
    const z = 0.22 * t + Math.sin(a) * r;
    const y = 0.78 * t + 0.01;
    pos.set([x, y, z], i * 3);
    const brilho = 0.4 + rnd() * 0.6;
    cor.set([brilho, brilho * 0.86, brilho * 0.66], i * 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(cor, 3));
  const mat = new PointsMaterial({
    size: 0.0014,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const pontos = new Points(geo, mat);
  pontos.visible = false;
  return pontos;
}

// ---------------------------------------------------------------- mão: orientação e pulso
/**
 * Rotação que leva a mão (eixo pulso→pinça e normal do dorso) para a pose de câmera:
 * dedos apontando para a câmera (+Z) e levemente para baixo, pulso para trás e para cima.
 */
function orientarMao(frente: Vector3, dorso: Vector3): Quaternion {
  const f = frente.clone().normalize();
  const u = dorso.clone().addScaledVector(f, -dorso.dot(f)).normalize();
  const origem = new Matrix4().makeBasis(f, u, new Vector3().crossVectors(f, u));
  const { elevacao, giro, guinada } = HAND_ORIENTACAO;
  const ft = new Vector3(0, -Math.sin(elevacao), Math.cos(elevacao));
  const ut = new Vector3(0, Math.cos(elevacao), Math.sin(elevacao)).applyAxisAngle(ft, giro);
  const destino = new Matrix4().makeBasis(ft, ut, new Vector3().crossVectors(ft, ut));
  const q = new Quaternion().setFromRotationMatrix(destino.multiply(origem.transpose()));
  return q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), guinada));
}

/**
 * O modelo termina no pulso. Um atributo "fade" (0 no corte → 1 na palma) multiplica a cor
 * final da pele, então o pulso se dissolve no preto do fundo e o corte nunca aparece.
 */
function aplicarFadePulso(malha: Mesh, pulso: Vector3, eixo: Vector3): void {
  const pos = malha.geometry.getAttribute('position');
  const v = new Vector3();
  const t = new Float32Array(pos.count);
  let min = Infinity;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(malha.matrixWorld);
    t[i] = v.sub(pulso).dot(eixo);
    min = Math.min(min, t[i]);
  }
  const fade = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = MathUtils.clamp((t[i] - min - 0.01) / 0.06, 0, 1);
    fade[i] = x * x * (3 - 2 * x);
  }
  malha.geometry.setAttribute('fade', new BufferAttribute(fade, 1));
  const material = malha.material as Material;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float fade;\nvarying float vFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFade;')
      .replace('#include <dithering_fragment>', 'gl_FragColor.rgb *= vFade;\n#include <dithering_fragment>');
  };
}

/**
 * O meshopt quantiza as normais em 8 bits, o que serrilha o rim light no contorno dos dedos.
 * Recalcula em float; como o nó da malha tem escala negativa (a ordem dos triângulos se
 * inverte), a orientação é conferida contra as normais originais.
 */
function recalcularNormais(malha: Mesh): void {
  const geo = malha.geometry;
  const original = geo.getAttribute('normal');
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  const nova = geo.getAttribute('normal') as BufferAttribute;
  if (!original) return;
  let soma = 0;
  for (let i = 0; i < nova.count; i += 7) {
    soma += original.getX(i) * nova.getX(i) + original.getY(i) * nova.getY(i) + original.getZ(i) * nova.getZ(i);
  }
  if (soma < 0) {
    const arr = nova.array as Float32Array;
    for (let i = 0; i < arr.length; i++) arr[i] = -arr[i];
  }
}

// ---------------------------------------------------------------- utilidades
function descartarObjeto(o: Object3D): void {
  const m = o as Mesh;
  m.geometry?.dispose();
  const materiais = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
  for (const mat of materiais) descartarMaterial(mat);
  // Textura dos ossos (SkinnedMesh) e shadow map das luzes.
  (o as SkinnedMesh).skeleton?.dispose();
  (o as SpotLight).shadow?.dispose();
}

function descartarMaterial(mat: Material): void {
  for (const valor of Object.values(mat)) {
    if (valor instanceof Texture) {
      const imagem = valor.image as { close?: () => void } | undefined;
      valor.dispose();
      // Texturas do glTF chegam como ImageBitmap: fechar devolve a memória já.
      if (typeof ImageBitmap !== 'undefined' && imagem instanceof ImageBitmap) imagem.close();
    }
  }
  mat.dispose();
}

const suave = (t: number) => t * t * (3 - 2 * t);
const saida = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const entrada = (t: number) => t * t;

/** 0→1 entre a e b, com easing. */
function faixa(p: number, a: number, b: number, ease: (t: number) => number = (t) => t): number {
  return ease(MathUtils.clamp((p - a) / (b - a), 0, 1));
}

/** Sobe de 0→1 entre a e pico e desce 1→0 entre pico e b. */
function janela(p: number, a: number, pico: number, b: number): number {
  return p <= pico ? faixa(p, a, pico, suave) : 1 - faixa(p, pico, b, suave);
}

/** Interpola chaves [p, x, y, z]; ease[i] vale para o trecho que termina na chave i+1. */
function interpolarChaves(
  chaves: ReadonlyArray<readonly [number, number, number, number]>,
  p: number,
  saidaVetor: Vector3,
  eases: ReadonlyArray<(t: number) => number>,
): void {
  if (p <= chaves[0][0]) {
    saidaVetor.set(chaves[0][1], chaves[0][2], chaves[0][3]);
    return;
  }
  for (let i = 0; i < chaves.length - 1; i++) {
    const [p0, x0, y0, z0] = chaves[i];
    const [p1, x1, y1, z1] = chaves[i + 1];
    if (p <= p1) {
      const t = (eases[i] ?? suave)((p - p0) / (p1 - p0));
      saidaVetor.set(MathUtils.lerp(x0, x1, t), MathUtils.lerp(y0, y1, t), MathUtils.lerp(z0, z1, t));
      return;
    }
  }
  const ult = chaves[chaves.length - 1];
  saidaVetor.set(ult[1], ult[2], ult[3]);
}
