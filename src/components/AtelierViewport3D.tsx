import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CameraPreset,
  FabricSpec,
  GarmentDesignState,
  GarmentZone,
  StudioLighting,
} from '../types/atelier';
import {
  applyExplodedOffsets,
  buildAtelierMannequinAndGarment,
  BuiltGarmentRig,
} from '../three/garmentMeshBuilder';
import {
  createContactShadowTexture,
  createRunwayFloorTexture,
  disposeAllCachedFabricTextures,
} from '../three/proceduralTextures';

interface AtelierViewport3DProps {
  design: GarmentDesignState;
  fabricMap: Record<string, FabricSpec>;
  selectedZone: GarmentZone | null;
  onSelectZone: (zone: GarmentZone | null) => void;
  explodedAmount: number; // 0..1
  cameraPreset: CameraPreset;
  cameraPresetNonce: number;
  lighting: StudioLighting;
  turntable: boolean;
  onRegisterCapture?: (fn: () => string | null) => void;
}

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  'three-quarter': { pos: [1.65, 1.48, 3.05], target: [0, 0.72, 0] },
  front: { pos: [0, 1.38, 3.35], target: [0, 0.72, 0] },
  back: { pos: [0, 1.42, -3.35], target: [0, 0.72, 0] },
  side: { pos: [3.25, 1.38, 0.2], target: [0, 0.72, 0] },
  'detail-bust': { pos: [0.68, 1.48, 1.15], target: [0, 1.32, 0] },
};

const LIGHTING_PRESETS: Record<
  StudioLighting,
  {
    bg: number;
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
  }
> = {
  'atelier-daylight': {
    bg: 0x0b0f17,
    keyColor: 0xfff5e8,
    keyIntensity: 2.35,
    hemiSky: 0xbae6fd,
    hemiGround: 0x1e293b,
    hemiIntensity: 1.05,
    rimColor: 0x38bdf8,
    rimIntensity: 1.65,
    exposure: 1.14,
  },
  'runway-obsidian': {
    bg: 0x07090e,
    keyColor: 0xe0f2fe,
    keyIntensity: 2.15,
    hemiSky: 0x67e8f9,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.78,
    rimColor: 0x06b6d4,
    rimIntensity: 2.2,
    exposure: 1.08,
  },
  'amber-sculpt': {
    bg: 0x0d0a08,
    keyColor: 0xfde68a,
    keyIntensity: 2.45,
    hemiSky: 0xfed7aa,
    hemiGround: 0x1c1917,
    hemiIntensity: 0.85,
    rimColor: 0xf59e0b,
    rimIntensity: 1.9,
    exposure: 1.12,
  },
};

const _camPosGoal = new THREE.Vector3();
const _camTargetGoal = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

export function AtelierViewport3D({
  design,
  fabricMap,
  selectedZone,
  onSelectZone,
  explodedAmount,
  cameraPreset,
  cameraPresetNonce,
  lighting,
  turntable,
  onRegisterCapture,
}: AtelierViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs for stable WebGL lifecycle without tearing down renderer on React updates
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;

  const stateRef = useRef({
    design,
    fabricMap,
    selectedZone,
    explodedTarget: explodedAmount,
    explodedCurrent: explodedAmount,
    lighting,
    turntable,
    cameraAnimating: false,
  });
  stateRef.current.design = design;
  stateRef.current.fabricMap = fabricMap;
  stateRef.current.selectedZone = selectedZone;
  stateRef.current.explodedTarget = explodedAmount;
  stateRef.current.lighting = lighting;
  stateRef.current.turntable = turntable;

  const sceneApiRef = useRef<{
    rebuildGarment: () => void;
    applyLighting: (mode: StudioLighting) => void;
    triggerCameraPreset: (preset: CameraPreset) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    camera.position.set(1.65, 1.48, 3.05);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.72, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.9;
    controls.maxDistance = 4.6;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.enablePan = false;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.9;

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.35);
    keyLight.position.set(2.4, 3.8, 2.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.65);
    rimLight.position.set(-2.4, 2.5, -2.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxL = new THREE.RectAreaLight(0xffffff, 2.2, 1.4, 2.4);
      softboxL.position.set(-2.6, 1.6, 1.2);
      softboxL.lookAt(0, 1.1, 0);
      scene.add(softboxL);

      const softboxR = new THREE.RectAreaLight(0xe0f2fe, 1.8, 1.2, 2.2);
      softboxR.position.set(2.4, 1.5, -1.0);
      softboxR.lookAt(0, 1.1, 0);
      scene.add(softboxR);
    }

    // Runway Studio Floor & Contact Shadow (disjoint Y offsets >= 0.015)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createRunwayFloorTexture(maxAniso);
    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    const contactTex = createContactShadowTexture();
    const contactGeo = new THREE.CircleGeometry(0.95, 40);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    scene.add(contactShadow);

    // Garment + Mannequin Rig
    let activeRig: BuiltGarmentRig | null = null;
    const rebuildGarment = () => {
      if (activeRig) {
        scene.remove(activeRig.root);
        activeRig.dispose();
        activeRig = null;
      }
      const { design: d, fabricMap: fm, selectedZone: sz } = stateRef.current;
      activeRig = buildAtelierMannequinAndGarment(d, fm, maxAniso, isSoftwareGl, sz);
      applyExplodedOffsets(
        activeRig.garmentZones,
        stateRef.current.explodedCurrent,
        d.measurements.torsoHeightCm / 43,
      );
      scene.add(activeRig.root);
      requestRender();
    };

    const applyLighting = (mode: StudioLighting) => {
      const cfg = LIGHTING_PRESETS[mode];
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.FogExp2(cfg.bg, 0.085);
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      renderer.toneMappingExposure = cfg.exposure;
      requestRender();
    };

    // Frame pacing & coalesced on-demand rendering
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth camera preset damping
        if (stateRef.current.cameraAnimating) {
          const factor = isSoftwareGl ? 0.45 : 1 - Math.exp(-7 * dt);
          camera.position.lerp(_camPosGoal, factor);
          controls.target.lerp(_camTargetGoal, factor);
          if (
            camera.position.distanceTo(_camPosGoal) < 0.008 &&
            controls.target.distanceTo(_camTargetGoal) < 0.008
          ) {
            camera.position.copy(_camPosGoal);
            controls.target.copy(_camTargetGoal);
            stateRef.current.cameraAnimating = false;
          } else {
            needsMoreFrames = true;
          }
        }

        // Smooth exploded layer separation damping
        const expDiff = Math.abs(
          stateRef.current.explodedCurrent - stateRef.current.explodedTarget,
        );
        if (expDiff > 0.002 && activeRig) {
          stateRef.current.explodedCurrent = isSoftwareGl
            ? stateRef.current.explodedTarget
            : THREE.MathUtils.damp(
                stateRef.current.explodedCurrent,
                stateRef.current.explodedTarget,
                9,
                dt,
              );
          applyExplodedOffsets(
            activeRig.garmentZones,
            stateRef.current.explodedCurrent,
            stateRef.current.design.measurements.torsoHeightCm / 43,
          );
          if (
            Math.abs(
              stateRef.current.explodedCurrent - stateRef.current.explodedTarget,
            ) > 0.002
          ) {
            needsMoreFrames = true;
          } else {
            stateRef.current.explodedCurrent = stateRef.current.explodedTarget;
          }
        }

        // Turntable rotation (only on GPU; kept off or gentle on software WebGL)
        if (stateRef.current.turntable && !isSoftwareGl && activeRig) {
          activeRig.root.rotation.y += dt * 0.45;
          needsMoreFrames = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const triggerCameraPreset = (preset: CameraPreset) => {
      const cfg = CAMERA_TARGETS[preset];
      _camPosGoal.set(...cfg.pos);
      _camTargetGoal.set(...cfg.target);
      stateRef.current.cameraAnimating = true;
      requestRender();
    };

    controls.addEventListener('start', () => {
      // Cancel scripted camera transition immediately so user orbit never fights
      stateRef.current.cameraAnimating = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    // Raycast click to select garment zone directly on 3D model
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (!activeRig) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(activeRig.interactableMeshes, false);
      if (hits.length > 0) {
        const zone = hits[0].object.userData.zone as GarmentZone | undefined;
        if (zone) {
          onSelectZoneRef.current(zone);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    sceneApiRef.current = {
      rebuildGarment,
      applyLighting,
      triggerCameraPreset,
      requestRender,
    };

    if (onRegisterCapture) {
      onRegisterCapture(() => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      });
    }

    rebuildGarment();
    applyLighting(stateRef.current.lighting);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      if (activeRig) {
        activeRig.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      contactTex.dispose();
      envTex.dispose();
      disposeAllCachedFabricTextures();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // React to design / fabric / selection changes without recreating WebGL context
  useEffect(() => {
    sceneApiRef.current?.rebuildGarment();
  }, [design, fabricMap, selectedZone]);

  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [explodedAmount, turntable]);

  useEffect(() => {
    sceneApiRef.current?.applyLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    if (cameraPresetNonce > 0) {
      sceneApiRef.current?.triggerCameraPreset(cameraPreset);
    }
  }, [cameraPreset, cameraPresetNonce]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#090B10]">
      <div
        ref={mountRef}
        data-testid="atelier-3d-viewport"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090B10]/90 text-slate-200">
          <div className="max-w-sm border border-white/10 bg-[#11141C] p-6 text-center rounded-xl">
            <h2 className="font-display text-lg font-semibold text-white">
              3D Viewport Paused
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Graphics context was suspended. Restore the window or switch to Pattern Blueprint to continue drafting.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
