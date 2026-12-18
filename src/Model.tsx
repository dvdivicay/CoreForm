import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { invoke } from "@tauri-apps/api/core";
export default function Model({
  owner,
  name,
}: {
  owner: string;
  name: string;
}) {
  const target = useRef<HTMLDivElement>(null),
    controls = useRef<OrbitControls | null>(null);
  const [info, show] = useState("Loading model…");
  useEffect(() => {
    let live = true,
      cleanup = () => {};
    const root = target.current!;
    invoke<string>("files", { owner, name })
      .then((value) => {
        if (!live) return;
        const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
        if (bytes.length < 15 || bytes.length > 24 * 1024 * 1024) throw Error();
        const size =
          bytes.length >= 84
            ? new DataView(bytes.buffer).getUint32(80, true) * 50 + 84
            : 0;
        if (
          size !== bytes.length &&
          !/^\s*solid\b/.test(new TextDecoder().decode(bytes.slice(0, 80)))
        )
          throw Error();
        const geometry = new STLLoader().parse(bytes.buffer);
        geometry.rotateX(-Math.PI / 2);
        geometry.center();
        geometry.computeBoundingSphere();
        const radius = geometry.boundingSphere?.radius || 0;
        if (!Number.isFinite(radius) || radius <= 0) throw Error();
        const renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
        });
        const scene = new THREE.Scene(),
          camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
        geometry.scale(1 / radius, 1 / radius, 1 / radius);
        const material = new THREE.MeshStandardMaterial({
          color: 0xffd400,
          roughness: 0.55,
          side: THREE.DoubleSide,
        });
        scene.add(
          new THREE.Mesh(geometry, material),
          new THREE.HemisphereLight(0xffffff, 0x666666, 1.6),
        );
        const light = new THREE.DirectionalLight(0xffffff, 2.3);
        light.position.set(3, 6, 4);
        scene.add(light);
        camera.position.set(2, 1.6, 2.35);
        root.appendChild(renderer.domElement);
        const orbit = new OrbitControls(camera, renderer.domElement);
        controls.current = orbit;
        orbit.enablePan = false;
        orbit.minDistance = 1.15;
        orbit.maxDistance = 9;
        const draw = () => renderer.render(scene, camera);
        orbit.addEventListener("change", draw);
        const resize = new ResizeObserver(() => {
          const w = root.clientWidth;
          renderer.setSize(w, 300);
          camera.aspect = w / 300;
          camera.updateProjectionMatrix();
          draw();
        });
        resize.observe(root);
        root.parentElement?.scrollIntoView({ block: "center" });
        cleanup = () => {
          resize.disconnect();
          orbit.dispose();
          material.dispose();
          geometry.dispose();
          renderer.dispose();
          renderer.domElement.remove();
          controls.current = null;
        };
        show(
          "Triangles: " +
            (geometry.getAttribute("position").count / 3).toLocaleString() +
            " · Drag to rotate, scroll to zoom",
        );
      })
      .catch(() => {
        if (live)
          show(
            "Cannot preview this STL. Check the file and WebGL availability.",
          );
      });
    return () => {
      live = false;
      cleanup();
    };
  }, [owner, name]);
  return (
    <div>
      <div ref={target} className="model" />
      <p role="status">{info}</p>
      <div className="toolbar">
        {[-1, 1].map((d) => (
          <button
            key={d}
            onClick={() => {
              const orbit = controls.current;
              if (!orbit) return;
              orbit.object.position.applyAxisAngle(
                new THREE.Vector3(0, 1, 0),
                (d * Math.PI) / 8,
              );
              orbit.update();
            }}
          >
            Rotate {d > 0 ? "right" : "left"}
          </button>
        ))}
        {[0.8, 1.25].map((d) => (
          <button
            key={d}
            onClick={() => {
              const orbit = controls.current;
              if (!orbit) return;
              orbit.object.position.multiplyScalar(d);
              orbit.update();
            }}
          >
            Zoom {d < 1 ? "in" : "out"}
          </button>
        ))}
        <button onClick={() => controls.current?.reset()}>Reset view</button>
      </div>
    </div>
  );
}
