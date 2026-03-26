import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Search, Package, Globe, Clock, Plane, Zap, MapPin } from 'lucide-react';

/**
 * latLngToVector3 Utility
 * Converts latitude and longitude to 3D coordinates on a sphere.
 */
function latLngToVector3(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * setGlobeToOman Utility
 * Orients the globe so Oman is centered.
 */
function setGlobeToOman(group: THREE.Group) {
  const lat = 23.5880;
  const lng = 58.3829;

  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  group.rotation.y = -theta;
  group.rotation.x = phi - Math.PI / 2;
}

/**
 * HeroSection Component - "Oman Soul" Concept
 * Ancient heritage meets modern world-class logistics.
 */
const HeroSection: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // --- THREE.JS LOGIC ---
  useEffect(() => {
    if (!canvasRef.current) return;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // 2. Globe Base
    const radius = 2;
    const globeGeom = new THREE.SphereGeometry(radius, 64, 64);
    const globeMat = new THREE.MeshPhongMaterial({
      color: "#0A1628",
      emissive: "#0D1F3C",
      shininess: 25
    });
    const globe = new THREE.Mesh(globeGeom, globeMat);
    globeGroup.add(globe);

    // Wireframe Overlay (Subtle)
    const wireGeom = new THREE.SphereGeometry(radius * 1.01, 64, 64);
    const wireMat = new THREE.MeshBasicMaterial({
      color: "#F97316",
      transparent: true,
      opacity: 0.05,
      wireframe: true
    });
    const wireframe = new THREE.Mesh(wireGeom, wireMat);
    globeGroup.add(wireframe);

    // 3. Cinematic Lighting
    const dirLight = new THREE.DirectionalLight("#F5A623", 1.2);
    dirLight.position.set(5, 3, 5);
    scene.add(dirLight);

    const omanLight = new THREE.PointLight("#F97316", 1.0);
    omanLight.position.set(-3, -2, -3);
    scene.add(omanLight);

    const ambient = new THREE.AmbientLight("#1A2A4A", 0.3);
    scene.add(ambient);

    // Oman Visual Focus Glow
    const omanGlow = new THREE.PointLight("#F97316", 1.5, 2);
    omanGlow.position.copy(latLngToVector3(23.5880, 58.3829, 2.1));
    globeGroup.add(omanGlow);

    // 4. Atmosphere (Outer Glow)
    const createAtmosphereTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      grad.addColorStop(0, 'rgba(245, 166, 35, 0.12)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(canvas);
    };
    const atmosphereMat = new THREE.SpriteMaterial({ map: createAtmosphereTexture(), transparent: true });
    const atmosphere = new THREE.Sprite(atmosphereMat);
    atmosphere.scale.set(5.5, 5.5, 1);
    scene.add(atmosphere);

    // 5. City Nodes
    const cities = [
      { name: 'Muscat', lat: 23.5880, lng: 58.3829, role: 'HQ', size: 0.09 },
      { name: 'Dubai', lat: 25.2048, lng: 55.2708, role: 'Hub', size: 0.05 },
      { name: 'Riyadh', lat: 24.7136, lng: 46.6753, role: 'Hub', size: 0.05 },
      { name: 'London', lat: 51.5074, lng: -0.1278, role: 'Intl', size: 0.04 },
      { name: 'Singapore', lat: 1.3521, lng: 103.8198, role: 'Intl', size: 0.04 },
      { name: 'Frankfurt', lat: 50.1109, lng: 8.6821, role: 'Intl', size: 0.04 },
      { name: 'Mumbai', lat: 19.0760, lng: 72.8777, role: 'Hub', size: 0.045 },
      { name: 'Nairobi', lat: -1.2921, lng: 36.8219, role: 'Hub', size: 0.04 }
    ];

    const pulses: THREE.Mesh[] = [];
    cities.forEach(city => {
      const pos = latLngToVector3(city.lat, city.lng, radius);
      const isHQ = city.role === 'HQ';
      
      const nodeGeom = new THREE.SphereGeometry(city.size, 16, 16);
      const nodeMat = new THREE.MeshBasicMaterial({ color: isHQ ? 0xFFB347 : 0xF97316 });
      const node = new THREE.Mesh(nodeGeom, nodeMat);
      node.position.copy(pos);
      globeGroup.add(node);

      // Muscat Glow
      if (isHQ) {
        const hqGlow = new THREE.PointLight(0xF97316, 1.5, 1);
        hqGlow.position.copy(pos);
        globeGroup.add(hqGlow);
      }

      // Pulse Ring
      const pulseGeom = new THREE.RingGeometry(city.size * 1.1, city.size * 1.2, 32);
      const pulseMat = new THREE.MeshBasicMaterial({ color: 0xF97316, transparent: true, side: THREE.DoubleSide });
      const pulse = new THREE.Mesh(pulseGeom, pulseMat);
      pulse.position.copy(pos);
      pulse.lookAt(new THREE.Vector3(0, 0, 0));
      pulse.userData = { scale: 1, opacity: 1, speed: isHQ ? 0.02 : 0.01 };
      globeGroup.add(pulse);
      pulses.push(pulse);

      if (isHQ) {
        const pulse2 = pulse.clone();
        pulse2.userData = { scale: 1.5, opacity: 0.5, speed: 0.015 };
        globeGroup.add(pulse2);
        pulses.push(pulse2);
      }
    });

    // 6. Nizwa Fort Silhouette
    const muscatPos = latLngToVector3(23.5880, 58.3829, radius);
    const fortGroup = new THREE.Group();
    
    // Tower
    const towerGeom = new THREE.CylinderGeometry(0.04, 0.045, 0.08, 16);
    const fortMat = new THREE.MeshPhongMaterial({ color: 0xC4930A, emissive: 0xF5A623, emissiveIntensity: 0.3 });
    const tower = new THREE.Mesh(towerGeom, fortMat);
    tower.rotation.x = Math.PI / 2;
    fortGroup.add(tower);
    
    // Battlements (top of tower)
    const battlementGeom = new THREE.CylinderGeometry(0.048, 0.048, 0.015, 16);
    const battlement = new THREE.Mesh(battlementGeom, fortMat);
    battlement.position.z = 0.045;
    battlement.rotation.x = Math.PI / 2;
    fortGroup.add(battlement);
    
    // Walls
    const wallGeom = new THREE.BoxGeometry(0.1, 0.04, 0.03);
    const wall = new THREE.Mesh(wallGeom, fortMat);
    wall.position.y = -0.04;
    fortGroup.add(wall);

    fortGroup.position.copy(muscatPos);
    fortGroup.lookAt(new THREE.Vector3(0, 0, 0));
    fortGroup.scale.set(0.8, 0.8, 0.8);
    globeGroup.add(fortGroup);

    // Label for Nizwa
    const createTextTexture = (text: string, color: string = 'white') => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = color;
      ctx.font = 'bold 32px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(text, 128, 64);
      return new THREE.CanvasTexture(canvas);
    };
    const labelMat = new THREE.SpriteMaterial({ map: createTextTexture('نزوى | NIZWA'), transparent: true });
    const label = new THREE.Sprite(labelMat);
    label.scale.set(0.4, 0.2, 1);
    label.position.copy(muscatPos.clone().multiplyScalar(1.15));
    globeGroup.add(label);

    // 7. Arc Routes (Permanent)
    const routes = [
      { from: 'Muscat', to: 'Dubai', color: 0xF97316, opacity: 0.6 },
      { from: 'Muscat', to: 'Riyadh', color: 0xF97316, opacity: 0.5 },
      { from: 'Muscat', to: 'London', color: 0xFF8C42, opacity: 0.4 },
      { from: 'Dubai', to: 'Singapore', color: 0xF97316, opacity: 0.35 },
      { from: 'Mumbai', to: 'Frankfurt', color: 0xF5A623, opacity: 0.3 }
    ];

    const curves: THREE.QuadraticBezierCurve3[] = [];
    const routeMeshes: THREE.Mesh[] = [];
    
    routes.forEach(route => {
      const startCity = cities.find(c => c.name === route.from)!;
      const endCity = cities.find(c => c.name === route.to)!;
      const start = latLngToVector3(startCity.lat, startCity.lng, radius);
      const end = latLngToVector3(endCity.lat, endCity.lng, radius);
      
      const mid = start.clone().lerp(end, 0.5).normalize().multiplyScalar(radius + start.distanceTo(end) * 0.5);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      curves.push(curve);

      const tubeGeom = new THREE.TubeGeometry(curve, 64, 0.004, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({ 
        color: route.color, 
        transparent: true, 
        opacity: route.opacity,
      });
      const tube = new THREE.Mesh(tubeGeom, tubeMat);
      globeGroup.add(tube);
      routeMeshes.push(tube);
    });

    // 8. Flying Shipping Boxes
    const boxes: { 
      mesh: THREE.Group, 
      curve: THREE.QuadraticBezierCurve3, 
      t: number, 
      speed: number, 
      trail: THREE.Mesh[] 
    }[] = [];
    
    const boxGeom = new THREE.BoxGeometry(0.08, 0.06, 0.06);
    const boxMat = new THREE.MeshPhongMaterial({ color: 0x8B6914, emissive: 0xF97316, emissiveIntensity: 0.1 });
    const tapeMat = new THREE.MeshBasicMaterial({ color: 0xF97316 });
    
    // Create PE Logo Texture
    const createLogoTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#F97316';
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 40px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('PE', 32, 45);
      return new THREE.CanvasTexture(canvas);
    };
    const logoTex = createLogoTexture();

    for (let i = 0; i < 4; i++) {
      const boxGroup = new THREE.Group();
      const box = new THREE.Mesh(boxGeom, boxMat);
      boxGroup.add(box);

      // Tape Lines
      const tape1 = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.01, 0.01), tapeMat);
      tape1.position.y = 0.031;
      boxGroup.add(tape1);
      
      const tape2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.062), tapeMat);
      tape2.position.y = 0.031;
      boxGroup.add(tape2);

      // Logo on side
      const logoGeom = new THREE.PlaneGeometry(0.04, 0.04);
      const logoMat = new THREE.MeshBasicMaterial({ map: logoTex, transparent: true });
      const logo = new THREE.Mesh(logoGeom, logoMat);
      logo.position.z = 0.031;
      boxGroup.add(logo);
      
      const curve = curves[Math.floor(Math.random() * curves.length)];
      
      // Trail
      const trail: THREE.Mesh[] = [];
      for (let j = 0; j < 5; j++) {
        const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshBasicMaterial({ color: 0xF97316, transparent: true, opacity: 0.8 - j * 0.15 }));
        scene.add(tMesh);
        trail.push(tMesh);
      }

      boxes.push({ mesh: boxGroup, curve, t: Math.random(), speed: 0.002 + Math.random() * 0.002, trail });
      globeGroup.add(boxGroup);
    }

    // Particle Burst System
    const particles: { mesh: THREE.Mesh, velocity: THREE.Vector3, life: number }[] = [];
    const triggerBurst = (pos: THREE.Vector3) => {
      for (let i = 0; i < 5; i++) {
        const pGeom = new THREE.SphereGeometry(0.01, 8, 8);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xF97316, transparent: true });
        const pMesh = new THREE.Mesh(pGeom, pMat);
        pMesh.position.copy(pos);
        scene.add(pMesh);
        particles.push({
          mesh: pMesh,
          velocity: new THREE.Vector3((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05),
          life: 1.0
        });
      }
    };

    // 9. Starfield
    const starGeom = new THREE.BufferGeometry();
    const starCount = 3000;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) starPos[i] = (Math.random() - 0.5) * 100;
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.1, transparent: true, opacity: 0.6 });
    const stars = new THREE.Points(starGeom, starMat);
    scene.add(stars);

    // 10. Oman Quote Ribbon
    const ribbonCanvas = document.createElement('canvas');
    ribbonCanvas.width = 1024;
    ribbonCanvas.height = 128;
    const ribbonCtx = ribbonCanvas.getContext('2d')!;
    ribbonCtx.fillStyle = 'rgba(245,166,35,0.35)';
    ribbonCtx.font = 'bold 32px Arial';
    ribbonCtx.textAlign = 'center';
    ribbonCtx.fillText('سلطنة عُمان  •  بوابة العالم  •  SULTANATE OF OMAN  •  GATEWAY TO THE WORLD  •', 512, 80);
    const ribbonTex = new THREE.CanvasTexture(ribbonCanvas);
    ribbonTex.wrapS = THREE.RepeatWrapping;
    
    const ribbonGeom = new THREE.RingGeometry(3.4, 3.6, 64);
    const ribbonMat = new THREE.MeshBasicMaterial({ map: ribbonTex, transparent: true, side: THREE.DoubleSide });
    const ribbon = new THREE.Mesh(ribbonGeom, ribbonMat);
    ribbon.rotation.x = Math.PI / 2;
    scene.add(ribbon);

    // Set Initial Orientation to Oman
    setGlobeToOman(globeGroup);

    // 11. Animation Loop
    camera.position.set(0, 0, 5);
    let isDragging = false;
    let prevMouseX = 0;

    const animate = () => {
      requestAnimationFrame(animate);

      // NO AUTOMATIC ROTATION
      // globeGroup.rotation.y += 0.0006;
      // stars.rotation.y -= 0.0001;
      // ribbon.rotation.z += 0.001;

      // Pulses
      pulses.forEach(p => {
        p.userData.scale += p.userData.speed;
        p.userData.opacity -= p.userData.speed * 0.5;
        if (p.userData.scale > 3) {
          p.userData.scale = 1;
          p.userData.opacity = 1;
        }
        p.scale.set(p.userData.scale, p.userData.scale, 1);
        (p.material as THREE.MeshBasicMaterial).opacity = p.userData.opacity;
      });

      // Boxes
      boxes.forEach(box => {
        const prevT = box.t;
        box.t += box.speed;
        
        if (box.t >= 1) {
          triggerBurst(box.mesh.position.clone());
          box.t = 0;
          box.curve = curves[Math.floor(Math.random() * curves.length)];
        }
        
        const pos = box.curve.getPoint(box.t);
        box.mesh.position.copy(pos);
        
        // Orient box to curve tangent
        const tangent = box.curve.getTangent(box.t).normalize();
        box.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        
        // Add some tumble
        box.mesh.rotation.x += 0.02;
        box.mesh.rotation.z += 0.03;

        // Trails
        box.trail.forEach((tMesh, i) => {
          const trailT = Math.max(0, box.t - (i + 1) * 0.015);
          tMesh.position.copy(box.curve.getPoint(trailT));
          tMesh.scale.setScalar(1 - i * 0.15);
        });
      });

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.mesh.position.add(p.velocity);
        p.life -= 0.02;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = p.life;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
        }
      }

      // Route Dash Effect (Simulated by opacity pulse)
      routeMeshes.forEach((mesh, i) => {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = routes[i].opacity + Math.sin(Date.now() * 0.002 + i) * 0.1;
      });

      renderer.render(scene, camera);
    };
    animate();

    // 12. Handlers
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      if (w < 768) {
        globeGroup.position.set(0, 0, 0);
        globeGroup.scale.set(0.8, 0.8, 0.8);
        globeMat.opacity = 0.25;
        globeMat.transparent = true;
      } else if (w < 1024) {
        globeGroup.position.set(2.5, 0, 0);
        globeGroup.scale.set(1.2, 1.2, 1.2);
        globeMat.opacity = 1;
        globeMat.transparent = false;
      } else {
        globeGroup.position.set(2.5, 0, 0);
        globeGroup.scale.set(1.5, 1.5, 1.5);
        globeMat.opacity = 1;
        globeMat.transparent = false;
      }
    };

    const onMouseDown = (e: MouseEvent) => { isDragging = true; prevMouseX = e.clientX; };
    const onMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const delta = e.clientX - prevMouseX;
        globeGroup.rotation.y += delta * 0.005;
        prevMouseX = e.clientX;
      }
      // Negate mousePos for opposite movement (parallax effect)
      setMousePos({ 
        x: -(e.clientX / window.innerWidth - 0.5) * 16, 
        y: -(e.clientY / window.innerHeight - 0.5) * 16 
      });
    };
    const onMouseUp = () => { isDragging = false; };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div className="relative h-screen w-full bg-[#05080F] overflow-hidden flex flex-col text-white font-sans">
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@900&family=Inter:wght@400;700;900&display=swap');
        
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(50px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse-glow {
          0%, 100% { text-shadow: 0 0 10px rgba(249, 115, 22, 0.4); }
          50% { text-shadow: 0 0 30px rgba(249, 115, 22, 0.8); }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes plane-move {
          0% { transform: translateX(0); }
          100% { transform: translateX(10px); }
        }
        
        .animate-slide-up { animation: slide-up 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .delay-200 { animation-delay: 0.2s; }
        .delay-400 { animation-delay: 0.4s; }
        .delay-600 { animation-delay: 0.6s; }
        
        .glass-bar {
          background: rgba(255, 255, 255, 0.06);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(249, 115, 22, 0.25);
        }
      `}} />

      {/* THREE.JS CANVAS */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 outline-none" />

      {/* NAVBAR */}
      <nav className={`absolute top-0 left-0 w-full z-50 px-8 py-6 flex items-center justify-between transition-all duration-1000 ${isLoaded ? 'translate-y-0 opacity-100' : '-translate-y-10 opacity-0'}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#F97316] rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Package className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-black tracking-tighter">PARCEL<span className="text-[#F97316]">EXPRESS</span></span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-widest text-white/60">
          <a href="#" className="hover:text-[#F97316] transition-colors">Services</a>
          <a href="#" className="hover:text-[#F97316] transition-colors">About</a>
          <a href="#" className="hover:text-[#F97316] transition-colors">Contact</a>
          <button className="px-6 py-2 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-all">Login</button>
        </div>
      </nav>

      {/* HERO CONTENT */}
      <main className="relative z-10 flex-1 container mx-auto px-6 flex flex-col justify-center items-start pointer-events-none">
        <div 
          className="max-w-3xl pointer-events-auto"
          style={{ transform: `translateX(${mousePos.x}px) translateY(${mousePos.y}px)` }}
        >
          <h1 className={`text-[clamp(2.8rem,5.5vw,5rem)] font-black leading-[0.9] mb-6 opacity-0 ${isLoaded ? 'animate-slide-up' : ''}`} style={{ fontFamily: 'Montserrat, sans-serif' }}>
            From the <br />
            <span className="text-[#F97316] animate-[pulse-glow_3s_infinite]">World</span>, <br />
            To Your Door
          </h1>

          <p className={`text-lg text-white/60 mb-10 max-w-lg opacity-0 ${isLoaded ? 'animate-slide-up delay-200' : ''}`}>
            Parcel Express is Oman's gateway to global logistics. We blend ancient Omani heritage with world-class delivery technology.
          </p>

          {/* TRACKING BAR */}
          <div className={`w-full max-w-xl mb-12 opacity-0 ${isLoaded ? 'animate-slide-up delay-400' : ''}`}>
            <div className={`glass-bar p-2 rounded-2xl flex flex-col md:flex-row gap-2 transition-all duration-300 ${isFocused ? 'ring-2 ring-orange-500/40 shadow-[0_8px_32px_rgba(249,115,22,0.15)]' : ''}`}>
              <div className="flex-1 flex items-center px-4 gap-4">
                <Plane className={`w-5 h-5 transition-colors ${isFocused ? 'text-[#F97316]' : 'text-white/30'} group-hover:animate-[plane-move_0.5s_infinite_alternate]`} />
                <input 
                  type="text" 
                  placeholder="Enter Tracking Number" 
                  value={trackingNumber}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="bg-transparent border-none outline-none w-full py-4 text-white placeholder:text-white/20 font-bold"
                />
              </div>
              <button className="relative overflow-hidden bg-[#F97316] hover:bg-orange-600 text-white px-10 py-4 rounded-xl font-black transition-all group">
                <span className="relative z-10 flex items-center gap-2 uppercase tracking-widest text-xs">
                  Track <Package className="w-4 h-4" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
              </button>
            </div>
          </div>

          {/* STATS ROW */}
          <div className={`flex items-center gap-8 md:gap-16 opacity-0 ${isLoaded ? 'animate-slide-up delay-600' : ''}`}>
            <StatItem icon={<Globe className="w-5 h-5" />} value={150} suffix="+" label="Countries" />
            <div className="w-[1px] h-10 bg-orange-500/30" />
            <StatItem icon={<Package className="w-5 h-5" />} value={10} suffix="M+" label="Parcels" />
            <div className="w-[1px] h-10 bg-orange-500/30" />
            <StatItem icon={<Zap className="w-5 h-5" />} value={99.9} suffix="%" label="On-Time" />
          </div>
        </div>
      </main>

      {/* FOOTER INFO */}
      <div className="absolute bottom-10 left-10 z-20 flex items-center gap-4 text-[10px] uppercase tracking-[0.4em] font-black text-white/30">
        <MapPin className="w-3 h-3 text-[#F97316]" />
        Muscat, Sultanate of Oman
      </div>
    </div>
  );
};

const StatItem: React.FC<{ icon: React.ReactNode, value: number, suffix: string, label: string }> = ({ icon, value, suffix, label }) => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    let start = 0;
    const duration = 2000;
    const increment = value / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-[#F97316]">{icon}</span>
        <span className="text-3xl font-black tabular-nums">
          {Number.isInteger(value) ? Math.floor(count) : count.toFixed(1)}{suffix}
        </span>
      </div>
      <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40">{label}</span>
    </div>
  );
};

export default HeroSection;
