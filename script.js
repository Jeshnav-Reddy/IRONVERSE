
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { OBJLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/MTLLoader.js';

// ELEMENTS
const container = document.getElementById('scene-container');
const instruction = document.getElementById('instruction');
const overlay = document.getElementById('transitionOverlay');
const warpStars = document.getElementById('warpStars');
const introScreen = document.getElementById('introScreen');
const homeScreen = document.getElementById('homeScreen');

// THREE.JS SCENE
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0, 7);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
container.appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const keyLight = new THREE.DirectionalLight(0xffffff, 3.5);
keyLight.position.set(3, 5, 6);
scene.add(keyLight);

const orangeLight = new THREE.PointLight(0xff6500, 45, 20);
orangeLight.position.set(-4, 1, 3);
scene.add(orangeLight);

const blueLight = new THREE.PointLight(0x4488ff, 35, 20);
blueLight.position.set(3, -2, -4);
scene.add(blueLight);

// DUMBBELL MODEL
const dumbbell = new THREE.Group();
scene.add(dumbbell);

let modelLoaded = false;
let entered = false;

const mtlLoader = new MTLLoader();
mtlLoader.setPath('./');

mtlLoader.load(
  'hex-dumbbell.mtl',
  (materials) => {
    materials.preload();

    const objLoader = new OBJLoader();
    objLoader.setMaterials(materials);
    objLoader.setPath('./');

    objLoader.load(
      'hex-dumbbell.obj',
      (model) => {
        const bounds = new THREE.Box3().setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());

        model.position.sub(center);

        const maxDimension = Math.max(size.x, size.y, size.z);
        const scale = 3.2 / maxDimension;
        model.scale.setScalar(scale);

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            if (child.material) {
              child.material.side = THREE.DoubleSide;
              child.material.needsUpdate = true;
            }
          }
        });

        dumbbell.add(model);
        dumbbell.rotation.set(0.18, -0.35, -0.18);

        modelLoaded = true;
        instruction.textContent = 'CLICK THE DUMBBELL TO ENTER';
      },
      undefined,
      (error) => {
        console.error('Dumbbell OBJ loading error:', error);
        instruction.textContent = 'MODEL COULD NOT LOAD — CHECK CONSOLE';
      }
    );
  },
  undefined,
  (error) => {
    console.error('Dumbbell material loading error:', error);
    instruction.textContent = 'MATERIAL COULD NOT LOAD — CHECK FILES';
  }
);

// MOUSE MOVEMENT
let mouseX = 0;
let mouseY = 0;

window.addEventListener('pointermove', (event) => {
  mouseX = (event.clientX / window.innerWidth - 0.5) * 0.3;
  mouseY = (event.clientY / window.innerHeight - 0.5) * 0.2;
});

// ORIGINAL HYPERSPACE STREAKS
for (let i = 0; i < 130; i++) {
  const line = document.createElement('span');
  line.className = 'warp-line';

  const angle = Math.random() * 360;
  line.style.setProperty('--angle', `${angle}deg`);
  line.style.animationDelay = `${Math.random() * 0.4}s`;

  warpStars.appendChild(line);
}

// CLICK TO ENTER
container.addEventListener('click', () => {
  if (entered || !modelLoaded) return;

  entered = true;
  instruction.textContent = 'INITIATING HYPERSPACE...';

  const start = performance.now();
  const duration = 3000;

  function launch(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = progress * progress;

    dumbbell.rotation.x += 0.08 + progress * 0.18;
    dumbbell.rotation.y += 0.12 + progress * 0.25;
    dumbbell.scale.setScalar(1 + eased * 5);
    dumbbell.position.z = eased * 2;

    if (progress < 1) {
      requestAnimationFrame(launch);
    }
  }

  requestAnimationFrame(launch);

  setTimeout(() => {
  overlay.classList.add('active');
}, 500);

setTimeout(() => {
  introScreen.style.display = 'none';
  homeScreen.classList.add('visible');
  document.body.style.overflow = 'auto';

  overlay.classList.remove('active');
  overlay.style.display = 'none';
}, 3000);
});

// DUMBBELL ANIMATION
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  if (!entered && modelLoaded) {
    dumbbell.position.y = Math.sin(time * 1.1) * 0.10;

    dumbbell.rotation.y += 0.002;
    dumbbell.rotation.x +=
      (mouseY - dumbbell.rotation.x) * 0.025;

    dumbbell.rotation.z +=
      (-0.18 + mouseX * 0.12 - dumbbell.rotation.z) * 0.025;
  }

  renderer.render(scene, camera);
}

animate();

// RESIZE
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});
