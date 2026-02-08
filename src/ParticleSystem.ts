import * as THREE from 'three';

export class ParticleSystem {
    private particles: THREE.Points;
    private geometry: THREE.BufferGeometry;
    private material: THREE.ShaderMaterial;
    private particleCount: number = 80000;

    constructor(scene: THREE.Scene) {
        // MOBILE OPTIMIZATION: Reduce count if mobile
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobile) {
            this.particleCount = 35000; // Efficient for mobile GPUs
        }

        this.geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const randomness = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);

        const palette = [
            new THREE.Color(0x60a5fa), // Cyan
            new THREE.Color(0x3b82f6), // Light Blue
            new THREE.Color(0x1e40af), // Deep Blue
            new THREE.Color(0x8b5cf6), // Purple
            new THREE.Color(0xffffff)  // Bright White
        ];

        for (let i = 0; i < this.particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 35;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 25;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

            randomness[i * 3] = Math.random();
            randomness[i * 3 + 1] = Math.random();
            randomness[i * 3 + 2] = Math.random();

            sizes[i] = 0.2 + Math.random() * 0.8;

            const color = palette[Math.floor(Math.random() * palette.length)];
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }

        this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        this.geometry.setAttribute('randomness', new THREE.BufferAttribute(randomness, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        this.material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uMousePos: { value: new THREE.Vector3(0, 0, 0) },
                uHandPos: { value: new THREE.Vector3(-100, -100, -100) },
                uScale: { value: 1.0 },
                uInteractionRadius: { value: 6.0 },
                uExplosionStrength: { value: 0.0 }
            },
            vertexShader: `
                uniform float uTime;
                uniform vec3 uMousePos;
                uniform vec3 uHandPos;
                uniform float uScale;
                uniform float uInteractionRadius;
                uniform float uExplosionStrength;
                
                attribute float size;
                attribute vec3 randomness;
                attribute vec3 color;
                varying float vAlpha;
                varying vec3 vColor;

                void main() {
                    vColor = color;
                    vec3 pos = position * uScale;
                    
                    float t = uTime * 0.2;
                    pos.x += sin(t + position.y * 0.1 + randomness.x * 6.28) * 0.3;
                    pos.y += cos(t + position.z * 0.1 + randomness.y * 6.28) * 0.3;
                    pos.z += sin(t + position.x * 0.1 + randomness.z * 6.28) * 0.2;

                    vec3 explosionDir = normalize(randomness - 0.5);
                    pos += explosionDir * uExplosionStrength * 25.0;

                    float distMouse = distance(pos, uMousePos);
                    if (distMouse < 5.0) {
                        pos += normalize(pos - uMousePos) * (1.0 - distMouse / 5.0) * 0.8;
                    }

                    float distHand = distance(pos, uHandPos);
                    if (distHand < uInteractionRadius) {
                        float force = pow(1.0 - distHand / uInteractionRadius, 2.0) * 5.0;
                        pos += normalize(pos - uHandPos) * force;
                    }

                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    
                    // BRIGHTNESS CALIBRATION: Reduce size growth on zoom-in
                    float sizeFactor = (uScale > 1.5) ? (400.0 / (1.0 + (uScale-1.5)*0.5)) : 400.0;
                    gl_PointSize = size * (sizeFactor / -mvPosition.z) * uScale;
                    
                    // Cap max size to avoid white-out clusters
                    gl_PointSize = min(gl_PointSize, 8.0); 
                    
                    gl_PointSize *= (1.0 + uExplosionStrength * 0.5); 
                    gl_Position = projectionMatrix * mvPosition;
                    
                    vAlpha = smoothstep(30.0, 5.0, -mvPosition.z) * (1.0 - uExplosionStrength * 0.3);
                    
                    // BRIGHTNESS CALIBRATION: Fade particles as they get too close to camera
                    vAlpha *= smoothstep(2.0, 5.0, -mvPosition.z);
                }
            `,
            fragmentShader: `
                uniform float uExplosionStrength;
                uniform float uScale;
                varying float vAlpha;
                varying vec3 vColor;

                void main() {
                    float dist = distance(gl_PointCoord, vec2(0.5));
                    if (dist > 0.5) discard;
                    
                    // BRIGHTNESS CALIBRATION: Sharper falloff during high zoom
                    float falloff = (uScale > 1.5) ? 4.5 : 3.5;
                    float glow = pow(1.0 - dist * 2.0, falloff);
                    
                    vec3 finalColor = mix(vColor, vec3(1.0, 1.0, 1.0), uExplosionStrength * 0.5);
                    
                    // Fade out color intensity during zoom specifically to avoid white-out
                    float intensity = 1.0;
                    if(uScale > 2.0) intensity = 1.0 - (uScale - 2.0) * 0.3;
                    
                    gl_FragColor = vec4(finalColor * intensity, vAlpha * glow);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.particles = new THREE.Points(this.geometry, this.material);
        scene.add(this.particles);
    }

    public update(time: number, mouse: THREE.Vector3, hand: THREE.Vector3 | null, scale: number, explosion: number) {
        this.material.uniforms.uTime.value = time;
        this.material.uniforms.uMousePos.value.lerp(mouse, 0.1);
        this.material.uniforms.uScale.value = THREE.MathUtils.lerp(this.material.uniforms.uScale.value, scale, 0.1);
        this.material.uniforms.uExplosionStrength.value = THREE.MathUtils.lerp(this.material.uniforms.uExplosionStrength.value, explosion, 0.1);

        if (hand) {
            this.material.uniforms.uHandPos.value.lerp(hand, 0.2);
            this.material.uniforms.uInteractionRadius.value = 6.0 * scale;
        } else {
            this.material.uniforms.uHandPos.value.lerp(new THREE.Vector3(-100, -100, -100), 0.05);
        }
    }
}
