import React, { Suspense, useMemo } from 'react';
import { Canvas, useLoader } from '@react-three/fiber';
import { Center, OrbitControls, Environment, Bounds } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import * as THREE from 'three';

const API_URL = import.meta.env.VITE_API_URL || '';

function Model({ url }) {
    const isStl = url.toLowerCase().endsWith('.stl');
    const fullUrl = url.startsWith('http') ? url : `${API_URL}${url}`;
    
    // Select the appropriate loader
    const loader = isStl ? STLLoader : OBJLoader;
    const data = useLoader(loader, fullUrl);

    // If it's an STL, the loader returns a BufferGeometry. We wrap it in a mesh.
    // If it's an OBJ, the loader returns a Group. We can use a primitive.
    
    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#0ED3CF', // Neon Cyan
        emissive: '#0ED3CF',
        emissiveIntensity: 0.2, // Glow effect
        roughness: 0.1, // Shiny
        metalness: 0.8, // Metallic look
        wireframe: false
    }), []);

    if (isStl) {
        return (
            <mesh geometry={data} material={material} castShadow receiveShadow />
        );
    } else {
        // For OBJ, traverse and apply material
        const obj = data.clone();
        obj.traverse((child) => {
            if (child.isMesh) {
                child.material = material;
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        return <primitive object={obj} />;
    }
}

export default function ModelViewer({ url, className = "w-full h-full" }) {
    if (!url) return null;

    return (
        <div className={`relative ${className} bg-background/50 rounded-xl overflow-hidden shadow-inner`}>
            <div className="absolute inset-0 pointer-events-none rounded-xl border border-primary/20 shadow-[inset_0_0_20px_rgba(14,211,207,0.1)] z-10" />
            <Canvas shadows camera={{ position: [0, 0, 150], fov: 50 }}>
                {/* Iluminação ambiente e luzes pontuais focadas nas "bordas" neon */}
                <ambientLight intensity={0.5} />
                <pointLight position={[100, 100, 100]} color="#0ED3CF" intensity={2} />
                <pointLight position={[-100, -100, 100]} color="#E966FF" intensity={2} />
                
                <Suspense fallback={
                    <mesh>
                        <boxGeometry args={[10, 10, 10]} />
                        <meshBasicMaterial color="#333" wireframe />
                    </mesh>
                }>
                    <Bounds fit clip observe margin={1.2}>
                        <Center>
                            {/* AutoRotate makes it spin elegantly on idle */}
                            <group rotation={[0, 0, 0]}>
                                <Model url={url} />
                            </group>
                        </Center>
                    </Bounds>
                </Suspense>

                {/* OrbitControls to let it auto-rotate gently, interactions allowed but minimal by default */}
                <OrbitControls 
                    autoRotate 
                    autoRotateSpeed={2} 
                    enableZoom={false} 
                    enablePan={false}
                />
            </Canvas>
        </div>
    );
}
