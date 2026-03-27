import * as React from "react"
import { useEffect, useRef } from "react"
import { addPropertyControls, ControlType } from "framer"

import * as THREE from "https://esm.sh/three@0.160.0"
import { OrbitControls } from "https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js?deps=three@0.160.0"

const companiesData = [
    {
        name: "Atlas Manufacturing Corporation",
        industry: "Industrial & Manufacturing",
        tier: "Tier 1",
    },
    {
        name: "Ironclad Prospect Investment 01",
        industry: "Strategic Investments",
        tier: "Tier 1",
    },
    { name: "Quantum Data Systems", industry: "Technology", tier: "Tier 2" },
    {
        name: "Apex Logistics International",
        industry: "Supply Chain",
        tier: "Tier 1",
    },
    { name: "Helios Energy", industry: "Renewable", tier: "Tier 3" },
    { name: "Candid Health Services", industry: "Healthcare", tier: "Tier 1" },
]

export default function OrbParticle(props) {
    const mountRef = useRef(null)
    const overlayRef = useRef(null)
    const centerLogoRef = useRef(null)

    const scaleRef = useRef(props.globalScale || 1)
    const enableScrollZoomRef = useRef(props.enableScrollZoom !== false)
    const scrollZoomRadiusRef = useRef(props.scrollZoomRadius || 150)

    useEffect(() => {
        scaleRef.current = props.globalScale || 1
    }, [props.globalScale])

    useEffect(() => {
        enableScrollZoomRef.current = props.enableScrollZoom !== false
    }, [props.enableScrollZoom])

    useEffect(() => {
        scrollZoomRadiusRef.current = props.scrollZoomRadius || 150
    }, [props.scrollZoomRadius])

    useEffect(() => {
        if (!mountRef.current || !overlayRef.current) return

        const container = mountRef.current

        let width = container.clientWidth || 500
        let height = container.clientHeight || 500

        const scene = new THREE.Scene()
        scene.fog = new THREE.FogExp2(0xffffff, 0.012)

        const camera = new THREE.PerspectiveCamera(
            60,
            width / height,
            0.1,
            1000
        )
        camera.position.set(0, 0, 45)

        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
        })
        renderer.setClearColor(0x000000, 0)
        renderer.setSize(width, height)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

        while (container.firstChild) {
            container.removeChild(container.firstChild)
        }
        container.appendChild(renderer.domElement)

        const controls = new OrbitControls(camera, renderer.domElement)
        controls.enableDamping = true
        controls.dampingFactor = 0.05
        controls.autoRotate = true
        controls.autoRotateSpeed = 0.3
        controls.minDistance = 10
        controls.maxDistance = 80
        controls.enableZoom = false

        function onWheel(event) {
            if (!enableScrollZoomRef.current) return

            const rect = renderer.domElement.getBoundingClientRect()
            const mouseX = event.clientX - rect.left
            const mouseY = event.clientY - rect.top
            const centerX = rect.width / 2
            const centerY = rect.height / 2

            const dx = mouseX - centerX
            const dy = mouseY - centerY
            const radius = scrollZoomRadiusRef.current
            if (dx * dx + dy * dy > radius * radius) return

            event.preventDefault()
            event.stopPropagation()

            const zoomSpeed = 0.1
            const delta = event.deltaY > 0 ? 1 + zoomSpeed : 1 - zoomSpeed
            const newDistance = camera.position.length() * delta

            if (
                newDistance >= controls.minDistance &&
                newDistance <= controls.maxDistance
            ) {
                camera.position.multiplyScalar(delta)
            }
        }

        renderer.domElement.addEventListener("wheel", onWheel, {
            passive: false,
        })

        const particleCount = 20000
        const geometry = new THREE.BufferGeometry()
        const positions = new Float32Array(particleCount * 3)
        const colors = new Float32Array(particleCount * 3)
        const sizes = new Float32Array(particleCount)
        const randoms = new Float32Array(particleCount * 3)

        const colorBase = new THREE.Color(0x00bfff)
        const colorAccent = new THREE.Color(0x0055ff)
        const mixedColor = new THREE.Color()

        for (let i = 0; i < particleCount; i++) {
            const u = Math.random()
            const radius = Math.pow(u, 0.5) * 40
            const theta = Math.random() * Math.PI * 2
            const phi = Math.acos(2 * Math.random() - 1)

            const x = radius * Math.sin(phi) * Math.cos(theta)
            const y = radius * Math.sin(phi) * Math.sin(theta)
            const z = radius * Math.cos(phi)

            const i3 = i * 3
            positions[i3] = x
            positions[i3 + 1] = y
            positions[i3 + 2] = z

            const mixRatio = Math.random()
            mixedColor.copy(colorBase).lerp(colorAccent, mixRatio)
            colors[i3] = mixedColor.r
            colors[i3 + 1] = mixedColor.g
            colors[i3 + 2] = mixedColor.b

            const coreFactor = Math.pow(1.0 - u, 2)
            sizes[i] = coreFactor * 2.5 + (Math.random() * 1.0 + 0.3)

            randoms[i3] = Math.random() * 2 - 1
            randoms[i3 + 1] = Math.random() * 2 - 1
            randoms[i3 + 2] = Math.random() * 2 - 1
        }

        geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(positions, 3)
        )
        geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
        geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1))
        geometry.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 3))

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
                    float orbitSpeed = 1.0 / (dist + 2.0);
                    float angle = uTime * orbitSpeed * 2.0;
                    float s = sin(angle);
                    float c = cos(angle);
                    float x1 = pos.x * c - pos.z * s;
                    float z1 = pos.x * s + pos.z * c;
                    pos.x = x1;
                    pos.z = z1;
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
        })

        const particleSystem = new THREE.Points(geometry, shaderMaterial)
        scene.add(particleSystem)

        const globeGeometry = new THREE.SphereGeometry(24, 18, 18)
        const globeMaterial = new THREE.MeshBasicMaterial({
            color: 0x3b82f6,
            wireframe: true,
            transparent: true,
            opacity: 0.15,
        })
        const globeMesh = new THREE.Mesh(globeGeometry, globeMaterial)
        globeMesh.rotation.z = Math.PI / 8
        scene.add(globeMesh)

        const activeEntities = []
        const maxEntities = 8

        overlayRef.current.innerHTML = ""

        const centerLogo = document.createElement("div")
        centerLogo.id = "center-logo"
        if (props.centerLogoImage) {
            centerLogo.innerHTML = `<img src="${props.centerLogoImage}" alt="Logo" style="width: 55%; height: 55%; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2))" />`
        } else {
            centerLogo.innerHTML = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="width: 45px; height: 45px; fill: white; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2))"><path d="M25 45 L50 60 L60 45 L35 30 Z" /><path d="M70 30 L80 40 L55 75 L45 65 Z" /></svg>`
        }
        overlayRef.current.appendChild(centerLogo)
        centerLogoRef.current = centerLogo

        const sharedEntityGeo = new THREE.SphereGeometry(0.3, 12, 12)

        for (let i = 0; i < maxEntities; i++) {
            const mesh = new THREE.Mesh(
                sharedEntityGeo,
                new THREE.MeshBasicMaterial({
                    color: 0x3b82f6,
                    transparent: true,
                })
            )
            scene.add(mesh)

            const el = document.createElement("div")
            el.className = "company-card"
            overlayRef.current.appendChild(el)

            const entity = {
                mesh: mesh,
                el: el,
                isHidden: false,
                currentData: null,

                resetPosition: function () {
                    this.baseRadius = 18 + Math.random() * 12
                    this.yBase = (Math.random() - 0.5) * 16
                    this.orbitSpeed = (1.0 / (this.baseRadius + 2.0)) * 3.0
                },

                resetData: function () {
                    this.currentData =
                        companiesData[
                            Math.floor(Math.random() * companiesData.length)
                        ]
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
                    `
                },
            }

            entity.resetPosition()
            entity.resetData()
            entity.angleOffset = (i / maxEntities) * Math.PI * 2
            activeEntities.push(entity)
        }

        const resizeObserver = new ResizeObserver((entries) => {
            for (let entry of entries) {
                if (
                    entry.contentRect.width > 0 &&
                    entry.contentRect.height > 0
                ) {
                    width = entry.contentRect.width
                    height = entry.contentRect.height
                    renderer.setSize(width, height)
                    camera.aspect = width / height
                    camera.updateProjectionMatrix()
                }
            }
        })
        resizeObserver.observe(container)

        const clock = new THREE.Clock()
        const tempV = new THREE.Vector3()
        const originPos = new THREE.Vector3()
        let animationId

        function animate() {
            animationId = requestAnimationFrame(animate)
            const elapsedTime = clock.getElapsedTime()

            const currentScale = scaleRef.current

            if (camera.zoom !== currentScale) {
                camera.zoom = currentScale
                camera.updateProjectionMatrix()
            }

            shaderMaterial.uniforms.uTime.value = elapsedTime

            globeMesh.rotation.y += 0.002
            globeMesh.rotation.x += 0.0005

            const cameraToCenter = camera.position.length()

            if (centerLogoRef.current) {
                centerLogoRef.current.style.zIndex = Math.floor(
                    1000 - cameraToCenter * 10
                )
                originPos.set(0, 0, 0)
                originPos.project(camera)
                if (originPos.z < 1) {
                    const centerX = (originPos.x * 0.5 + 0.5) * width
                    const centerY = (originPos.y * -0.5 + 0.5) * height
                    centerLogoRef.current.style.left = `${centerX}px`
                    centerLogoRef.current.style.top = `${centerY}px`
                    centerLogoRef.current.style.opacity = "1"
                    centerLogoRef.current.style.transform = `translate(-50%, -50%) scale(${currentScale})`
                } else {
                    centerLogoRef.current.style.opacity = "0"
                }
            }

            activeEntities.forEach((entity) => {
                const currentAngle =
                    entity.angleOffset + elapsedTime * entity.orbitSpeed
                entity.mesh.position.x =
                    Math.cos(currentAngle) * entity.baseRadius
                entity.mesh.position.z =
                    Math.sin(currentAngle) * entity.baseRadius
                entity.mesh.position.y =
                    entity.yBase +
                    Math.sin(elapsedTime * 0.5 + entity.angleOffset) * 1.5

                tempV.copy(entity.mesh.position)
                tempV.project(camera)

                if (
                    tempV.z < 1 &&
                    tempV.x > -1 &&
                    tempV.x < 1 &&
                    tempV.y > -1 &&
                    tempV.y < 1
                ) {
                    const x = (tempV.x * 0.5 + 0.5) * width
                    const y = (tempV.y * -0.5 + 0.5) * height

                    entity.el.style.left = `${x}px`
                    entity.el.style.top = `${y}px`

                    const distToCamera = camera.position.distanceTo(
                        entity.mesh.position
                    )
                    entity.el.style.zIndex = Math.floor(
                        1000 - distToCamera * 10
                    )

                    const deltaZ = distToCamera - cameraToCenter
                    const baseScale = Math.max(
                        0.35,
                        Math.min(0.9, 0.72 - deltaZ * 0.012)
                    )

                    let blurAmount = 0
                    if (deltaZ > 0) {
                        blurAmount = Math.min(8, deltaZ * 0.35)
                    }

                    let opacity = 1.0
                    if (deltaZ > 4) {
                        opacity = 1.0 - (deltaZ - 4) / 12
                    }
                    opacity = Math.max(0, Math.min(1, opacity))

                    entity.el.style.opacity = opacity
                    entity.el.style.filter = `blur(${blurAmount}px)`
                    entity.el.style.transform = `translate(-50%, -50%) scale(${baseScale * currentScale})`
                    entity.mesh.material.opacity = opacity * 0.5

                    if (opacity === 0) {
                        if (!entity.isHidden) {
                            entity.isHidden = true
                            entity.resetData()
                        }
                    } else {
                        entity.isHidden = false
                    }
                } else {
                    entity.el.style.opacity = 0
                    entity.mesh.material.opacity = 0
                    entity.isHidden = true
                }
            })

            controls.update()
            renderer.render(scene, camera)
        }

        animate()

        return () => {
            cancelAnimationFrame(animationId)
            resizeObserver.disconnect()
            renderer.domElement.removeEventListener("wheel", onWheel)
            renderer.dispose()
            geometry.dispose()
            shaderMaterial.dispose()
            globeGeometry.dispose()
            globeMaterial.dispose()
            sharedEntityGeo.dispose()
        }
    }, [props.centerLogoImage])

    return (
        <div
            style={{
                ...props.style,
                width: "100%",
                height: "100%",
                minHeight: "400px",
                minWidth: "400px",
                position: "relative",
                overflow: "visible",
                fontFamily: "'Inter', sans-serif",
            }}
        >
            <style>{`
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
            `}</style>

            <div
                ref={mountRef}
                style={{ position: "absolute", inset: 0, zIndex: 1 }}
            />
            <div
                ref={overlayRef}
                style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 10,
                    pointerEvents: "none",
                }}
            />
        </div>
    )
}

addPropertyControls(OrbParticle, {
    globalScale: {
        type: ControlType.Number,
        title: "Global Scale",
        defaultValue: 1,
        min: 0.1,
        max: 3.0,
        step: 0.1,
        displayStepper: true,
    },
    enableScrollZoom: {
        type: ControlType.Boolean,
        title: "Scroll Zoom",
        defaultValue: true,
        enabledTitle: "On",
        disabledTitle: "Off",
    },
    scrollZoomRadius: {
        type: ControlType.Number,
        title: "Zoom Radius (px)",
        defaultValue: 150,
        min: 50,
        max: 500,
        step: 10,
        displayStepper: true,
        hidden: (props) => !props.enableScrollZoom,
    },
    centerLogoImage: {
        type: ControlType.Image,
        title: "Center Logo (Icon)",
    },
})
