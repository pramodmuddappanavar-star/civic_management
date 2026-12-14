import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Layers, RotateCcw, Sparkles } from 'lucide-react';

// Real Karnataka State WGS84 outline used for Three.js 3D extrusion
const DEFAULT_BORDER = [
  [18.45, 77.35], [18.30, 77.65], [17.85, 77.55], [17.45, 77.48], [17.10, 77.42],
  [16.65, 77.45], [16.25, 77.60], [15.90, 77.38], [15.55, 77.15], [15.15, 77.15],
  [14.70, 76.95], [14.35, 77.15], [14.15, 77.48], [13.95, 77.90], [13.55, 78.28],
  [13.15, 78.55], [12.90, 78.30], [12.68, 77.95], [12.30, 77.65], [12.02, 77.45],
  [11.75, 77.18], [11.65, 76.78], [11.82, 76.45], [12.05, 76.10], [12.18, 75.80],
  [12.48, 75.55], [12.65, 75.15], [12.78, 74.88], [13.35, 74.70], [13.95, 74.55],
  [14.55, 74.30], [14.88, 74.10], [15.25, 74.22], [15.55, 74.18], [15.92, 74.28],
  [16.38, 74.38], [16.72, 74.75], [16.95, 75.18], [17.25, 75.85], [17.48, 76.45],
  [17.95, 76.85], [18.35, 77.10], [18.45, 77.35]
];

const CENTER_LAT = 15.05;
const CENTER_LNG = 76.25;
const SCALE = 2.05;

function geoToShapeXY(lat, lng) {
  return [(lng - CENTER_LNG) * SCALE, (lat - CENTER_LAT) * SCALE];
}

// Converts geo coords into 3D scene coords after -90 deg X rotation
function geoToWorldXZ(lat, lng) {
  const [sx, sy] = geoToShapeXY(lat, lng);
  return { x: sx, z: -sy };
}

export default function Karnataka3DMap({
  districts = [],
  complaints = [],
  projects = [],
  borderCoords = DEFAULT_BORDER,
  mode = 'hero', // 'hero' | 'cockpit' | 'village'
  selectedDistrictId = null,
  onSelectDistrict,
  onSelectComplaint,
  className = 'h-[430px]'
}) {
  const containerRef = useRef(null);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [autoSpin, setAutoSpin] = useState(mode === 'hero');
  const autoSpinRef = useRef(autoSpin);
  const [wireframeMode, setWireframeMode] = useState(false);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    const defaultRadius = mode === 'hero' ? 16.5 : 14.5;
    let spherical = {
      radius: defaultRadius,
      theta: mode === 'hero' ? 0.25 : 0.42,
      phi: mode === 'hero' ? 0.86 : 0.78
    };

    const updateCamera = () => {
      const sinPhi = Math.sin(spherical.phi);
      camera.position.set(
        spherical.radius * sinPhi * Math.sin(spherical.theta),
        spherical.radius * Math.cos(spherical.phi),
        spherical.radius * sinPhi * Math.cos(spherical.theta)
      );
      camera.lookAt(0, 0.3, 0);
    };
    updateCamera();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0x93c5fd, 0.95);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(8, 16, 10);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x00d4ff, 2.2, 32);
    cyanRim.position.set(-7, 6, 5);
    scene.add(cyanRim);

    const amberRim = new THREE.PointLight(0xf59e0b, 1.2, 26);
    amberRim.position.set(7, 4, -6);
    scene.add(amberRim);

    // Holographic base grid
    const grid = new THREE.GridHelper(26, 26, 0x0ea5e9, 0x102a56);
    grid.position.y = -0.35;
    grid.material.transparent = true;
    grid.material.opacity = mode === 'hero' ? 0.28 : 0.48;
    scene.add(grid);

    const mapGroup = new THREE.Group();
    scene.add(mapGroup);

    // Extruded Karnataka landmass
    const coords = borderCoords?.length ? borderCoords : DEFAULT_BORDER;
    const shape = new THREE.Shape();
    coords.forEach(([lat, lng], idx) => {
      const [sx, sy] = geoToShapeXY(lat, lng);
      if (idx === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    });

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 2
    });
    extrudeGeo.rotateX(-Math.PI / 2);

    const landColor =
      mode === 'village'
        ? 0x0f3b32
        : wireframeMode
          ? 0x07234d
          : 0x0e3468;

    const landMat = new THREE.MeshStandardMaterial({
      color: landColor,
      emissive: mode === 'village' ? 0x064e3b : 0x092452,
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.28,
      wireframe: wireframeMode
    });

    const landMesh = new THREE.Mesh(extrudeGeo, landMat);
    landMesh.position.y = 0;
    mapGroup.add(landMesh);

    // Glowing Cyan Karnataka Border Outline
    const borderPoints = coords.map(([lat, lng]) => {
      const { x, z } = geoToWorldXZ(lat, lng);
      return new THREE.Vector3(x, 0.56, z);
    });
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPoints);
    const borderLine = new THREE.Line(
      borderGeo,
      new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.95 })
    );
    mapGroup.add(borderLine);

    // Second outer soft halo border
    const haloLine = new THREE.Line(
      borderGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
    );
    haloLine.position.y = -0.25;
    haloLine.scale.set(1.015, 1, 1.015);
    mapGroup.add(haloLine);

    // 3D Landmark Towers (Bengaluru, Mysuru, Hampi, Mangaluru, Hubballi, Kalaburagi)
    const landmarks = [
      { lat: 12.9716, lng: 77.5946, h: 1.05, color: 0x38bdf8, label: 'Bengaluru Smart Hub' },
      { lat: 12.2958, lng: 76.6394, h: 0.72, color: 0xfbbf24, label: 'Mysuru Heritage Palace' },
      { lat: 15.3350, lng: 76.4600, h: 0.65, color: 0xf59e0b, label: 'Hampi Vijayanagara' },
      { lat: 12.9141, lng: 74.8560, h: 0.68, color: 0x22d3ee, label: 'Mangaluru Port Grid' },
      { lat: 15.3647, lng: 75.1240, h: 0.70, color: 0x60a5fa, label: 'Hubballi-Dharwad Hub' },
      { lat: 17.3297, lng: 76.8343, h: 0.66, color: 0x34d399, label: 'Kalaburagi Kalyana Hub' }
    ];

    const animatedObjects = [];
    landmarks.forEach((lm) => {
      const { x, z } = geoToWorldXZ(lm.lat, lm.lng);
      const towerGeo = new THREE.BoxGeometry(0.24, lm.h, 0.24);
      const towerMat = new THREE.MeshStandardMaterial({
        color: lm.color,
        emissive: lm.color,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.88
      });
      const tower = new THREE.Mesh(towerGeo, towerMat);
      tower.position.set(x, 0.55 + lm.h / 2, z);
      mapGroup.add(tower);

      // Cyan wireframe cage on landmark like Image 3
      const cage = new THREE.LineSegments(
        new THREE.EdgesGeometry(towerGeo),
        new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.8 })
      );
      cage.position.copy(tower.position);
      mapGroup.add(cage);
    });

    // Wind turbines for renewable energy visual in northern/central plateau (matching Image 5)
    const turbineCoords = [
      [14.22, 76.39],
      [15.43, 75.63],
      [16.18, 75.69]
    ];
    turbineCoords.forEach(([lat, lng]) => {
      const { x, z } = geoToWorldXZ(lat, lng);
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.035, 0.75, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
      );
      mast.position.set(x, 0.9, z);
      mapGroup.add(mast);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(x, 1.25, z + 0.03);
      for (let b = 0; b < 3; b += 1) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.28, 0.015),
          new THREE.MeshBasicMaterial({ color: 0xf8fafc })
        );
        blade.position.y = 0.14;
        const pivot = new THREE.Group();
        pivot.rotation.z = (b * Math.PI * 2) / 3;
        pivot.add(blade);
        rotorGroup.add(pivot);
      }
      mapGroup.add(rotorGroup);
      animatedObjects.push({ type: 'rotor', obj: rotorGroup });
    });

    // Interactive District Pins & Complaint/Project Pins
    const interactiveMeshes = [];

    districts.forEach((d) => {
      const { x, z } = geoToWorldXZ(d.latitude, d.longitude);
      const isSelected = selectedDistrictId === d.id;
      const pending = d.stats?.pending || 0;
      const total = d.stats?.total || 0;

      const pinColor = isSelected
        ? 0xfacc15
        : pending > 0
          ? 0x22d3ee
          : total > 0
            ? 0x34d399
            : 0x60a5fa;

      const pinHead = new THREE.Mesh(
        new THREE.SphereGeometry(isSelected ? 0.17 : 0.11, 14, 14),
        new THREE.MeshStandardMaterial({
          color: pinColor,
          emissive: pinColor,
          emissiveIntensity: isSelected ? 1.0 : 0.65
        })
      );
      pinHead.position.set(x, isSelected ? 1.15 : 0.85, z);
      pinHead.userData = { kind: 'district', item: d };
      mapGroup.add(pinHead);
      interactiveMeshes.push(pinHead);

      // Vertical stem
      const stemGeo = new THREE.CylinderGeometry(0.015, 0.015, isSelected ? 0.6 : 0.32, 6);
      const stem = new THREE.Mesh(
        stemGeo,
        new THREE.MeshBasicMaterial({ color: pinColor, transparent: true, opacity: 0.7 })
      );
      stem.position.set(x, isSelected ? 0.85 : 0.7, z);
      mapGroup.add(stem);

      if (isSelected) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.22, 0.3, 24),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.58, z);
        mapGroup.add(ring);
        animatedObjects.push({ type: 'pulse', obj: ring });
      }
    });

    // Complaint Markers in Cockpit / Village HUD modes
    if (mode !== 'hero') {
      complaints.slice(0, 35).forEach((c) => {
        const { x, z } = geoToWorldXZ(c.latitude, c.longitude);
        const color = ['Resolved', 'Citizen Verified'].includes(c.status)
          ? 0x10b981
          : ['In Progress', 'Assigned'].includes(c.status)
            ? 0x38bdf8
            : c.isEscalated
              ? 0xf43f5e
              : 0xf59e0b;

        const beacon = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.32, 8),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 })
        );
        beacon.rotation.x = Math.PI;
        beacon.position.set(x + 0.08, 1.05, z - 0.05);
        beacon.userData = { kind: 'complaint', item: c };
        mapGroup.add(beacon);
        interactiveMeshes.push(beacon);
      });

      projects.forEach((p) => {
        const { x, z } = geoToWorldXZ(p.latitude, p.longitude);
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.13, 0),
          new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x8b5cf6, emissiveIntensity: 0.85 })
        );
        gem.position.set(x - 0.1, 1.1, z + 0.08);
        gem.userData = { kind: 'project', item: p };
        mapGroup.add(gem);
        interactiveMeshes.push(gem);
      });
    }

    // Mouse / Touch Orbit + Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;

    const getPointerCoords = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e) => {
      isDragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          moved = true;
          autoSpinRef.current = false;
          setAutoSpin(false);
        }
        spherical.theta -= dx * 0.008;
        spherical.phi = Math.max(0.35, Math.min(1.35, spherical.phi - dy * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
        updateCamera();
        return;
      }

      getPointerCoords(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredItem(hits[0].object.userData);
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (e) => {
      if (!moved) {
        getPointerCoords(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const hit = hits[0].object.userData;
          setHoveredItem(hit);
          if (hit.kind === 'district' && onSelectDistrict) onSelectDistrict(hit.item);
          if (hit.kind === 'complaint' && onSelectComplaint) onSelectComplaint(hit.item);
        }
      }
      isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      spherical.radius = Math.max(8, Math.min(24, spherical.radius + e.deltaY * 0.01));
      updateCamera();
    };

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (autoSpinRef.current) {
        spherical.theta += 0.0022;
        updateCamera();
      }

      animatedObjects.forEach((entry) => {
        if (entry.type === 'rotor') entry.obj.rotation.z = t * 2.4;
        if (entry.type === 'pulse') {
          const s = 1 + Math.sin(t * 3.5) * 0.16;
          entry.obj.scale.set(s, s, 1);
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [districts, complaints, projects, borderCoords, mode, selectedDistrictId, wireframeMode]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl ${className}`}>
      <div ref={containerRef} className="w-full h-full" />

      {/* Interactive 3D Controls */}
      <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
        <button
          type="button"
          onClick={() => setWireframeMode((v) => !v)}
          title="Toggle 3D Grid Mesh"
          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#071633]/85 border border-cyan-400/30 text-cyan-200 hover:bg-cyan-500/20 flex items-center gap-1.5 backdrop-blur-md"
        >
          <Layers className="w-3.5 h-3.5" />
          {wireframeMode ? 'Solid 3D' : 'Mesh Grid'}
        </button>
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          title="Toggle Orbit Spin"
          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#071633]/85 border border-cyan-400/30 text-cyan-200 hover:bg-cyan-500/20 flex items-center gap-1.5 backdrop-blur-md"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {autoSpin ? 'Pause Orbit' : 'Auto Orbit'}
        </button>
      </div>

      {/* Floating Glassmorphic Asset / District Inspection Callout (Image 1 & Image 3 style) */}
      {hoveredItem && (
        <div className="absolute left-3 bottom-3 max-w-xs z-10 glass-panel rounded-xl p-3 text-xs border border-cyan-400/40 pointer-events-auto">
          {hoveredItem.kind === 'district' && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-cyan-300 text-sm">{hoveredItem.item.nameEn}</span>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px]">
                  {hoveredItem.item.region}
                </span>
              </div>
              <div className="text-slate-300 mt-0.5">{hoveredItem.item.nameKn} • HQ: {hoveredItem.item.hqName}</div>
              <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-white/10">
                <div>
                  <div className="text-slate-400 text-[10px]">Total</div>
                  <div className="font-bold text-white">{hoveredItem.item.stats?.total || 0}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px]">Active</div>
                  <div className="font-bold text-amber-300">
                    {(hoveredItem.item.stats?.pending || 0) + (hoveredItem.item.stats?.inProgress || 0)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px]">Resolved</div>
                  <div className="font-bold text-emerald-300">{hoveredItem.item.stats?.resolved || 0}</div>
                </div>
              </div>
            </div>
          )}

          {hoveredItem.kind === 'complaint' && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-amber-300">{hoveredItem.item.trackingId}</span>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px]">
                  {hoveredItem.item.status}
                </span>
              </div>
              <div className="font-semibold text-white mt-1 line-clamp-2">{hoveredItem.item.title}</div>
              <div className="text-slate-300 mt-1">
                {hoveredItem.item.localityName}, {hoveredItem.item.districtName}
              </div>
            </div>
          )}

          {hoveredItem.kind === 'project' && (
            <div>
              <div className="flex items-center gap-1.5 text-purple-300 font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Completed Public Project
              </div>
              <div className="font-semibold text-white mt-1">{hoveredItem.item.titleEn}</div>
              <div className="text-slate-300 mt-0.5">
                ₹{hoveredItem.item.budgetLakhs} Lakhs • {hoveredItem.item.districtName}
              </div>
            </div>
          )}
        </div>
      )}

      {!hoveredItem && (
        <div className="absolute left-3 bottom-3 px-2.5 py-1 rounded-lg bg-[#071633]/80 border border-white/10 text-[11px] text-slate-300 flex items-center gap-1.5 pointer-events-none">
          <Compass className="w-3.5 h-3.5 text-cyan-400" />
          Drag to orbit • Scroll to zoom • Click any 3D Karnataka district pin
        </div>
      )}
    </div>
  );
}
