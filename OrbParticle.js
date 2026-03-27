(async function () {
    if (window.__orbParticleLoaded) return;
    window.__orbParticleLoaded = true;

    // ─── Load Three.js & OrbitControls via CDN ───────────────────────────────
    const THREE = await import("https://esm.sh/three@0.160.0");
    const { OrbitControls } = await import(
        "https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js?deps=three@0.160.0"
    );

    // ─── Config (edit values here to customize) ──────────────────────────────
    const CONFIG = {
        globalScale: 1,
        enableScrollZoom: true,
        scrollZoomRadius: 150,
        centerLogoImage: null, // ganti dengan URL gambar logo jika ada, contoh: "https://..."
        particleCount: 20000,
        autoRotateSpeed: 0.3,
    };

    // ─── Companies Data ──────────────────────────────────────────────────────
    const companiesData = [
        { name: "Atlas Manufacturing Corporation", industry: "Industrial & Manufacturing", tier: "Tier 1" },
        { name: "Ironclad Prospect Investment 01", industry: "Strategic Investments", tier: "Tier 1" },
        { name: "Quantum Data Systems", industry: "Technology", tier: "Tier 2" },
        { name: "Apex Logistics International", industry: "Supply Chain", tier: "Tier 1" },
        { name: "Helios Energy", industry: "Renewable", tier: "Tier 3" },
        { name: "Candid Health Services", industry: "Healthcare", tier: "Tier 1" },
    ];

    // ─── Inject CSS ──────────────────────────────────────────────────────────
    const style = document.createElement("style");
    style.textContent = `
        #orb-particle-root {
            position: relative;
            width: 100%;
            height: 100%;
            min-width: 400px;
            min-height: 400px;
            overflow: visible;
            font-family: 'Inter', sans-serif;
        }
        #orb-particle-canvas {
            position: absolute;
            inset: 0;
            z-index: 1;
        }
        #orb-particle-overlay {
            position: absolute;
            inset: 0;
            z-index: 10;
            pointer-events: none;
        }
        .company-card {
            position: absolute;
            top: 0; left: 0;
            background: #ffffff;
            border: 1px solid rgba(0, 0, 0, 0.1);
            border-radius: 50px;
            padding: 5px 16px 5px 5px;
            display: flex;
            align-items: center;
            gap: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
            pointer-events: none;
            transform-origin: center center;
            transition: opacity 0.3s ease-out;
            max-width: 220px;
            width: max-content;
        }
        .card-icon {
            width: 36px;
            height: 36px;
            background-color: #3b82f6;
            border-radius: 50%;
            display: flex;
            justify-content: center;
            align-items: center;
            color: white;
            flex-shrink: 0;
        }
        .card-icon svg { width: 20px; height: 20px; }
        .card-info {
            display: flex;
            flex-direction: column;
            justify-content: center;
            flex: 1;
            min-width: 0;
        }
        .company-name {
            font-size: 12px;
            font-weight: 500;
            color: #333333;
            line-height: 1.2;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
        }
        .company-sub {
            font-size: 10px;
            color: #777777;
            line-height: 1.2;
            margin-top: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
        }
        .card-separator {
            width: 1px;
            height: 24px;
            background-color: #e5e7eb;
        }
        .card-tier {
            font-size: 13px;
            font-weight: 500;
            color: #3b82f6;
            white-space: nowrap;
        }
        #center-logo {
            position: absolute;
            transform-origin: center center;
            width: 85px;
            height: 85px;
            background: linear-gradient(135deg, #3b82f6, #0055ff);
            border-radius: 20px;
            border: 3px solid #ffffff;
            box-shadow: 0 6px 20px rgba(0, 85, 255, 0.3), inset 0 2px 10px rgba(255, 255, 255, 0.2);
            display: flex;
            justify-content: center;
            align-items: center;
            pointer-events: auto;
            transition: opacity 0.3s ease;
        }
    `;
    document.head.appendChild(style);

    // ─── Mount DOM ───────────────────────────────────────────────────────────
    function init() {
        const target = document.getElementById("orb-particle-mount");
        if (!target) {
            console.warn("[OrbParticle] Nggak nemu #orb-particle-mount di DOM");
            return;
        }

        target.innerHTML = `
            <div id="orb-particle-root">
                <div id="orb-particle-canvas"></div>
                <div id="orb-particle-overlay"></div>
            </div>
        `;

        const container = document.getElementById("orb-particle-canvas");
        const overlay = document.getElementById("orb-particle-overlay");

        let width = container.clientWidth || 500;
        let height = container.clientHeight || 500;

        // ─── Scene Setup ─────────────────────────────────────────────────────
        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0xffffff, 0.012);

        const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        camera.position.set(0, 0, 45);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setClearColor(0x000000, 0);
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.appendChild(renderer.domElement);

        // ─── OrbitControls ───────────────────────────────────────────────────
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.autoRotate = true;
        controls.autoRotateSpeed = CONFIG.autoRotateSpeed;
        controls.minDistance = 10;
        controls.maxDistance = 80;
        controls.enableZoom = false;

        // ─── Scroll Zoom ─────────────────────────────────────────────────────
        function onWheel(event) {
            if (!CONFIG.enableScrollZoom) return;
            const rect = renderer.domElement.getBoundingClientRect();
            const dx = event.clientX - rect.left - rect.width / 2;
            const dy = event.clientY - rect.top - rect.height / 2;
            const r = CONFIG.scrollZoomRadius;
            if (dx * dx + dy * dy > r * r) return;
            event.preventDefault();
            event.stopPropagation();
            const delta = event.deltaY > 0 ? 1.1 : 0.9;
            const newDist = camera.position.length() * delta;
            if (newDist >= controls.minDistance && newDist <= controls.maxDistance) {
                camera.position.multiplyScalar(delta);
            }
        }
        renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

        // ─── Particles ───────────────────────────────────────────────────────
        const particleCount = CONFIG.particleCount;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        const randoms = new Float32Array(particleCount * 3);

        const colorBase = new THREE.Color(0x00bfff);
        const colorAccent = new THREE.Color(0x0055ff);
        const mixedColor = new THREE.Color();

        for (let i = 0; i < particleCount; i++) {
            const u = Math.random();
            const radius = Math.pow(u, 0.5) * 40;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const i3 = i * 3;
            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = radius * Math.cos(phi);
            mixedColor.copy(colorBase).lerp(colorAccent, Math.random());
            colors[i3] = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
            sizes[i] = Math.pow(1.0 - u, 2) * 2.5 + (Math.random() * 1.0 + 0.3);
            randoms[i3] = Math.random() * 2 - 1;
            randoms[i3 + 1] = Math.random() * 2 - 1;
            randoms[i3 + 2] = Math.random() * 2 - 1;
        }

        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 3));

        const shaderMaterial = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                uniform float uTime;
                attribute float aSize;
                attribute vec3 aRandom;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vec3 pos = position;
                    vColor = color;
                    float dist = length(pos);
                    float angle = uTime * (1.0 / (dist + 2.0)) * 2.0;
                    float s = sin(angle); float c = cos(angle);
                    float x1 = pos.x * c - pos.z * s;
                    float z1 = pos.x * s + pos.z * c;
                    pos.x = x1; pos.z = z1;
                    float waveOffset = uTime * 0.5;
                    pos.x += sin(waveOffset + aRandom.x * 10.0) * (dist * 0.05);
                    pos.y += cos(waveOffset + aRandom.y * 10.0) * (dist * 0.05);
                    pos.z += sin(waveOffset + aRandom.z * 10.0) * (dist * 0.05);
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_PointSize = aSize * (150.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                    vAlpha = smoothstep(45.0, 0.0, dist);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vec2 uv = gl_PointCoord.xy - vec2(0.5);
                    float dist = length(uv);
                    if (dist > 0.5) discard;
                    float strength = pow((0.5 - dist) * 2.0, 1.5);
                    gl_FragColor = vec4(vColor, strength * vAlpha * 0.85);
                }
            `,
            transparent: true,
            blending: THREE.NormalBlending,
            depthWrite: false,
            vertexColors: true,
        });

        scene.add(new THREE.Points(geometry, shaderMaterial));

        // ─── Globe Wireframe ─────────────────────────────────────────────────
        const globeGeometry = new THREE.SphereGeometry(24, 18, 18);
        const globeMaterial = new THREE.MeshBasicMaterial({ color: 0x3b82f6, wireframe: true, transparent: true, opacity: 0.15 });
        const globeMesh = new THREE.Mesh(globeGeometry, globeMaterial);
        globeMesh.rotation.z = Math.PI / 8;
        scene.add(globeMesh);

        // ─── Center Logo ─────────────────────────────────────────────────────
        const centerLogo = document.createElement("div");
        centerLogo.id = "center-logo";
        centerLogo.innerHTML = CONFIG.centerLogoImage
            ? `<img src="${CONFIG.centerLogoImage}" alt="Logo" style="width:55%;height:55%;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.2))" />`
            : `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="width:45px;height:45px;fill:white;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.2))"><path d="M25 45 L50 60 L60 45 L35 30 Z"/><path d="M70 30 L80 40 L55 75 L45 65 Z"/></svg>`;
        overlay.appendChild(centerLogo);

        // ─── Entity Cards ─────────────────────────────────────────────────────
        const activeEntities = [];
        const maxEntities = 8;
        const sharedEntityGeo = new THREE.SphereGeometry(0.3, 12, 12);

        for (let i = 0; i < maxEntities; i++) {
            const mesh = new THREE.Mesh(sharedEntityGeo, new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true }));
            scene.add(mesh);

            const el = document.createElement("div");
            el.className = "company-card";
            overlay.appendChild(el);

            const entity = {
                mesh, el,
                isHidden: false,
                currentData: null,
                resetPosition() {
                    this.baseRadius = 18 + Math.random() * 12;
                    this.yBase = (Math.random() - 0.5) * 16;
                    this.orbitSpeed = (1.0 / (this.baseRadius + 2.0)) * 3.0;
                },
                resetData() {
                    this.currentData = companiesData[Math.floor(Math.random() * companiesData.length)];
                    this.el.innerHTML = `
                        <div class="card-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                                <polyline points="2 12 12 17 22 12"></polyline>
                                <polyline points="2 17 12 22 22 17"></polyline>
                            </svg>
                        </div>
                        <div class="card-info">
                            <div class="company-name">${this.currentData.name}</div>
                            <div class="company-sub">${this.currentData.industry}</div>
                        </div>
                        <div class="card-separator"></div>
                        <div class="card-tier">${this.currentData.tier}</div>
                    `;
                },
            };

            entity.resetPosition();
            entity.resetData();
            entity.angleOffset = (i / maxEntities) * Math.PI * 2;
            activeEntities.push(entity);
        }

        // ─── Resize Observer ─────────────────────────────────────────────────
        new ResizeObserver((entries) => {
            for (let entry of entries) {
                if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
                    width = entry.contentRect.width;
                    height = entry.contentRect.height;
                    renderer.setSize(width, height);
                    camera.aspect = width / height;
                    camera.updateProjectionMatrix();
                }
            }
        }).observe(container);

        // ─── Animation Loop ───────────────────────────────────────────────────
        const clock = new THREE.Clock();
        const tempV = new THREE.Vector3();
        const originPos = new THREE.Vector3();

        function animate() {
            requestAnimationFrame(animate);
            const t = clock.getElapsedTime();

            camera.zoom = CONFIG.globalScale;
            camera.updateProjectionMatrix();
            shaderMaterial.uniforms.uTime.value = t;
            globeMesh.rotation.y += 0.002;
            globeMesh.rotation.x += 0.0005;

            const camDist = camera.position.length();

            // Center logo position
            originPos.set(0, 0, 0).project(camera);
            if (originPos.z < 1) {
                const cx = (originPos.x * 0.5 + 0.5) * width;
                const cy = (originPos.y * -0.5 + 0.5) * height;
                centerLogo.style.left = `${cx}px`;
                centerLogo.style.top = `${cy}px`;
                centerLogo.style.opacity = "1";
                centerLogo.style.transform = `translate(-50%, -50%) scale(${CONFIG.globalScale})`;
                centerLogo.style.zIndex = Math.floor(1000 - camDist * 10);
            } else {
                centerLogo.style.opacity = "0";
            }

            // Entity cards
            activeEntities.forEach((entity) => {
                const angle = entity.angleOffset + t * entity.orbitSpeed;
                entity.mesh.position.set(
                    Math.cos(angle) * entity.baseRadius,
                    entity.yBase + Math.sin(t * 0.5 + entity.angleOffset) * 1.5,
                    Math.sin(angle) * entity.baseRadius
                );

                tempV.copy(entity.mesh.position).project(camera);

                if (tempV.z < 1 && tempV.x > -1 && tempV.x < 1 && tempV.y > -1 && tempV.y < 1) {
                    const x = (tempV.x * 0.5 + 0.5) * width;
                    const y = (tempV.y * -0.5 + 0.5) * height;
                    entity.el.style.left = `${x}px`;
                    entity.el.style.top = `${y}px`;

                    const distToCamera = camera.position.distanceTo(entity.mesh.position);
                    entity.el.style.zIndex = Math.floor(1000 - distToCamera * 10);

                    const deltaZ = distToCamera - camDist;
                    const baseScale = Math.max(0.35, Math.min(0.9, 0.72 - deltaZ * 0.012));
                    const blurAmount = deltaZ > 0 ? Math.min(8, deltaZ * 0.35) : 0;
                    let opacity = deltaZ > 4 ? Math.max(0, 1.0 - (deltaZ - 4) / 12) : 1.0;

                    entity.el.style.opacity = opacity;
                    entity.el.style.filter = `blur(${blurAmount}px)`;
                    entity.el.style.transform = `translate(-50%, -50%) scale(${baseScale * CONFIG.globalScale})`;
                    entity.mesh.material.opacity = opacity * 0.5;

                    if (opacity === 0 && !entity.isHidden) {
                        entity.isHidden = true;
                        entity.resetData();
                    } else {
                        entity.isHidden = false;
                    }
                } else {
                    entity.el.style.opacity = 0;
                    entity.mesh.material.opacity = 0;
                    entity.isHidden = true;
                }
            });

            controls.update();
            renderer.render(scene, camera);
        }

        animate();
    }

    // ─── Wait for DOM ─────────────────────────────────────────────────────────
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
