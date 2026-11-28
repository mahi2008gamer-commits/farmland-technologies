"use client";

import { useEffect } from "react";
import * as THREE from "three";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const earthVertex = `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vPosition = position;
  gl_Position = projectionMatrix * mvPosition;
}
`;

const earthFragment = `
precision highp float;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
uniform float uTime;
float hash(vec3 p) { p = fract(p * 0.3183099 + vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x) {
  vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main() {
  vec3 n = normalize(vPosition);
  float continent = noise(n*vec3(5.5,8.0,5.5)+vec3(0.0,uTime*.012,0.0));
  continent += .48*noise(n*13.0);
  float land = smoothstep(.66,.76,continent);
  float detail = noise(n*42.0);
  vec3 oceanA = vec3(.012,.075,.14);
  vec3 oceanB = vec3(.018,.22,.31);
  vec3 landA = vec3(.035,.25,.19);
  vec3 landB = vec3(.22,.48,.30);
  vec3 color = mix(oceanA,oceanB,smoothstep(-.5,.8,n.y));
  color = mix(color,mix(landA,landB,detail),land);
  float cloud = smoothstep(.72,.84,noise(n*31.0+vec3(uTime*.018,0.0,0.0)));
  color = mix(color,vec3(.65,.83,.84),cloud*.17);
  float light = max(dot(normalize(vNormal),normalize(vec3(-.55,.45,1.0))),0.0);
  color *= .34 + .78*light;
  float fresnel = pow(1.0-max(dot(normalize(vNormal),vec3(0.0,0.0,1.0)),0.0),2.4);
  color += vec3(.12,.62,.53)*fresnel*.85;
  gl_FragColor = vec4(color,1.0);
}
`;

export default function AscendMotion() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    let rafId = 0;
    if (!reduceMotion) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false, wheelMultiplier: .9 });
      const tick = (time: number) => { lenis?.raf(time); rafId = requestAnimationFrame(tick); };
      rafId = requestAnimationFrame(tick);
    }

    const canvas = document.querySelector<HTMLCanvasElement>(".ascend-earth-canvas");
    if (!canvas) return () => { lenis?.destroy(); if (rafId) cancelAnimationFrame(rafId); };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      canvas.dataset.webgl = "unavailable";
      return () => { lenis?.destroy(); if (rafId) cancelAnimationFrame(rafId); };
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
    camera.position.set(0, 0, 10);
    const world = new THREE.Group();
    scene.add(world);

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(2.05, 96, 96),
      new THREE.ShaderMaterial({ vertexShader: earthVertex, fragmentShader: earthFragment, uniforms: { uTime: { value: 0 } } })
    );
    world.add(earth);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.12, 64, 64),
      new THREE.MeshBasicMaterial({ color: 0x53dcb3, transparent: true, opacity: .09, side: THREE.BackSide })
    );
    world.add(atmosphere);

    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x6de5c0, transparent: true, opacity: .26 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.75, .008, 8, 180), ringMaterial);
    ring.rotation.set(1.12, .18, -.28);
    world.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.05, .004, 6, 180), new THREE.MeshBasicMaterial({ color: 0x7bbce7, transparent: true, opacity: .18 }));
    ring2.rotation.set(.92, -.3, .38);
    world.add(ring2);

    const starCount = 900;
    const starPositions = new Float32Array(starCount * 3);
    for (let i=0;i<starCount;i++) {
      const radius = 7 + Math.random()*16;
      const theta = Math.random()*Math.PI*2;
      const phi = Math.acos(2*Math.random()-1);
      starPositions[i*3] = radius*Math.sin(phi)*Math.cos(theta);
      starPositions[i*3+1] = radius*Math.sin(phi)*Math.sin(theta);
      starPositions[i*3+2] = radius*Math.cos(phi);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions,3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xb9e8e3, size: .018, transparent: true, opacity: .72 }));
    scene.add(stars);

    let width = 1, height = 1, scrollProgress = 0, pointerX = 0;
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      renderer.setSize(width,height,false);
      camera.aspect = width/height; camera.updateProjectionMatrix();
      const mobile = width < 700;
      world.position.set(mobile ? 1.35 : 2.35, mobile ? .25 : .2, 0);
      world.scale.setScalar(mobile ? .86 : 1.02);
    };
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight-window.innerHeight);
      scrollProgress = Math.max(0,Math.min(1,window.scrollY/max));
    };
    const onPointer = (event: PointerEvent) => { pointerX = (event.clientX/window.innerWidth-.5)*.12; };
    resize(); onScroll();
    window.addEventListener("resize",resize);
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("pointermove",onPointer,{passive:true});
    const clock = new THREE.Clock();
    let frame = 0;
    const render = () => {
      frame = requestAnimationFrame(render);
      const t = clock.getElapsedTime();
      if (!reduceMotion) {
        earth.rotation.y = t*.055 + scrollProgress*.72;
        earth.rotation.x = Math.sin(t*.12)*.035;
        ring.rotation.z = -.28 + scrollProgress*.24;
        world.rotation.y += (pointerX-world.rotation.y)*.012;
        world.rotation.z = Math.sin(scrollProgress*Math.PI)*.11;
        world.position.y = .2 + Math.sin(scrollProgress*Math.PI*2)*.22;
        world.scale.setScalar((window.innerWidth<700?.86:1.02) + scrollProgress*.12);
      }
      (earth.material as THREE.ShaderMaterial).uniforms.uTime.value = reduceMotion ? 0 : t;
      stars.rotation.y = reduceMotion ? 0 : t*.003;
      renderer.render(scene,camera);
    };
    render();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize",resize);
      window.removeEventListener("scroll",onScroll);
      window.removeEventListener("pointermove",onPointer);
      earth.geometry.dispose(); (earth.material as THREE.Material).dispose();
      atmosphere.geometry.dispose(); (atmosphere.material as THREE.Material).dispose();
      ring.geometry.dispose(); ring.material.dispose(); ring2.geometry.dispose(); ring2.material.dispose();
      starGeometry.dispose(); (stars.material as THREE.Material).dispose();
      renderer.dispose(); lenis?.destroy(); if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas className="ascend-earth-canvas" aria-hidden="true" />;
}
