import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ParticleSystem } from './ParticleSystem';
import { HandTracker } from './HandTracker';

const videoElement = document.getElementById('input_video') as HTMLVideoElement;
const statusElement = document.getElementById('status') as HTMLElement;
const debugElement = document.getElementById('debug-log') as HTMLElement;
const canvas = document.getElementById('canvas') as HTMLCanvasElement;

const log = (msg: string) => {
    if (debugElement) debugElement.innerText = `> ${msg}`;
    console.log(`[Gemini] ${msg}`);
};

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 15;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio); // Full resolution support

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.7, 0.5, 0.85); // More ethereal glow
composer.addPass(bloomPass);

const particleSystem = new ParticleSystem(scene);

let mousePos = new THREE.Vector3(0, 0, 0);
let handPoint: THREE.Vector3 | null = null;
let currentScale = 1.0;
let explosionStrength = 0;
let targetSceneRotation = new THREE.Euler(0, 0, 0);
let currentSceneRotation = new THREE.Euler(0, 0, 0);

window.addEventListener('mousemove', (event) => {
    mousePos.set((event.clientX / window.innerWidth - 0.5) * 35, (0.5 - event.clientY / window.innerHeight) * 25, 5);
});

// TOUCH SUPPORT (Mobile)
window.addEventListener('touchmove', (event) => {
    if (event.touches.length > 0) {
        const touch = event.touches[0];
        mousePos.set((touch.clientX / window.innerWidth - 0.5) * 35, (0.5 - touch.clientY / window.innerHeight) * 25, 5);
    }
}, { passive: false });

window.addEventListener('touchstart', (event) => {
    if (event.touches.length > 0) {
        const touch = event.touches[0];
        mousePos.set((touch.clientX / window.innerWidth - 0.5) * 35, (0.5 - touch.clientY / window.innerHeight) * 25, 5);
    }
}, { passive: false });

const handTracker = new HandTracker(videoElement, (results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const mainHand = results.multiHandLandmarks[0];
        const tip = mainHand[8];
        const wrist = mainHand[0];
        handPoint = new THREE.Vector3((0.5 - tip.x) * 40, (0.5 - tip.y) * 30, (0.5 - tip.z) * 20);

        // FULL 360° ROTATION MAPPING
        // Map 0-1 range to -PI to PI (Full 360)
        targetSceneRotation.y = (wrist.x - 0.5) * Math.PI * 2.0;
        targetSceneRotation.x = (wrist.y - 0.5) * Math.PI * 1.5;

        const wristToIndexBase = Math.sqrt(Math.pow(mainHand[0].x - mainHand[5].x, 2) + Math.pow(mainHand[0].y - mainHand[5].y, 2));
        const thumbTip = mainHand[4];
        const indexTip = mainHand[8];
        const middleTip = mainHand[12];
        const ringTip = mainHand[16];
        const pinkyTip = mainHand[20];

        const pinchDist = Math.sqrt(Math.pow(indexTip.x - thumbTip.x, 2) + Math.pow(indexTip.y - thumbTip.y, 2));
        const openness = (Math.sqrt(Math.pow(indexTip.x - wrist.x, 2) + Math.pow(indexTip.y - wrist.y, 2)) +
            Math.sqrt(Math.pow(middleTip.x - wrist.x, 2) + Math.pow(middleTip.y - wrist.y, 2)) +
            Math.sqrt(Math.pow(ringTip.x - wrist.x, 2) + Math.pow(ringTip.y - wrist.y, 2)) +
            Math.sqrt(Math.pow(pinkyTip.x - wrist.x, 2) + Math.pow(pinkyTip.y - wrist.y, 2))) / 4 / wristToIndexBase;

        explosionStrength = THREE.MathUtils.lerp(explosionStrength, THREE.MathUtils.smoothstep(openness, 1.5, 2.3), 0.2);

        if (wristToIndexBase > 0.01) {
            currentScale = THREE.MathUtils.lerp(currentScale, Math.max(0.5, Math.min(3.0, (pinchDist / wristToIndexBase - 0.3) * 2.5 + 0.5)), 0.1);
        }

        statusElement.innerText = (explosionStrength > 0.4) ? "BOOM_MODE" : "STABLE_CORE";
    } else {
        handPoint = null;
        targetSceneRotation.set(0, 0, 0);
        explosionStrength = THREE.MathUtils.lerp(explosionStrength, 0, 0.1);
        statusElement.innerText = "WAIT_HANDS";
    }
}, log);

const clock = new THREE.Clock();
const animate = () => {
    requestAnimationFrame(animate);
    const dt = clock.getElapsedTime();

    // Smooth damping for rotation
    currentSceneRotation.x = THREE.MathUtils.lerp(currentSceneRotation.x, targetSceneRotation.x, 0.05);
    currentSceneRotation.y = THREE.MathUtils.lerp(currentSceneRotation.y, targetSceneRotation.y, 0.05);

    scene.rotation.copy(currentSceneRotation);
    scene.rotation.y += Math.sin(dt * 0.1) * 0.01;

    particleSystem.update(dt, mousePos, handPoint, currentScale, explosionStrength);
    composer.render();
};

log("INIT_START");
handTracker.start().then(() => { log("SYS_READY"); animate(); }).catch(() => { log("CAM_OFFLINE"); animate(); });

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});
