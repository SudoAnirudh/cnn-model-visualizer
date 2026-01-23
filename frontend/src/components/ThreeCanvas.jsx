import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, Grid, Text } from '@react-three/drei';
import * as THREE from 'three';

// Architectural Definitions (Simplified for visualization)
const ARCHITECTURES = {
    lenet: [
        { type: 'conv', filters: 6, size: 28, color: '#ff6b6b', name: 'Conv1' },
        { type: 'pool', filters: 6, size: 14, color: '#feca57', name: 'Pool1' },
        { type: 'conv', filters: 16, size: 10, color: '#ff6b6b', name: 'Conv2' },
        { type: 'pool', filters: 16, size: 5, color: '#feca57', name: 'Pool2' },
        { type: 'fc', filters: 120, size: 1, color: '#48dbfb', name: 'FC1' },
        { type: 'fc', filters: 84, size: 1, color: '#48dbfb', name: 'FC2' },
        { type: 'fc', filters: 10, size: 1, color: '#1dd1a1', name: 'Output' },
    ],
    alexnet: [
        { type: 'conv', filters: 64, size: 55, color: '#ff6b6b', name: 'Conv1' },
        { type: 'pool', filters: 64, size: 27, color: '#feca57', name: 'Pool1' },
        { type: 'conv', filters: 192, size: 27, color: '#ff6b6b', name: 'Conv2' },
        { type: 'pool', filters: 192, size: 13, color: '#feca57', name: 'Pool2' },
        { type: 'conv', filters: 384, size: 13, color: '#ff6b6b', name: 'Conv3' },
        { type: 'conv', filters: 256, size: 13, color: '#ff6b6b', name: 'Conv4' },
        { type: 'conv', filters: 256, size: 13, color: '#ff6b6b', name: 'Conv5' },
        { type: 'pool', filters: 256, size: 6, color: '#feca57', name: 'Pool3' },
        { type: 'fc', filters: 4096, size: 1, color: '#48dbfb', name: 'FC1' },
        { type: 'fc', filters: 4096, size: 1, color: '#48dbfb', name: 'FC2' },
        { type: 'fc', filters: 1000, size: 1, color: '#1dd1a1', name: 'Output' },
    ],
    vgg16: [
        { type: 'conv', filters: 64, size: 224, color: '#ff6b6b' },
        { type: 'conv', filters: 64, size: 224, color: '#ff6b6b' },
        { type: 'pool', filters: 64, size: 112, color: '#feca57' },
        { type: 'conv', filters: 128, size: 112, color: '#ff6b6b' },
        { type: 'conv', filters: 128, size: 112, color: '#ff6b6b' },
        { type: 'pool', filters: 128, size: 56, color: '#feca57' },
        { type: 'conv', filters: 256, size: 56, color: '#ff6b6b' },
        { type: 'conv', filters: 256, size: 56, color: '#ff6b6b' },
        { type: 'pool', filters: 256, size: 28, color: '#feca57' },
        { type: 'fc', filters: 4096, size: 1, color: '#48dbfb' },
    ],
    resnet18: [
        { type: 'conv', filters: 64, size: 112, color: '#ff9f43' },
        { type: 'pool', filters: 64, size: 56, color: '#feca57' },
        { type: 'block', filters: 64, size: 56, color: '#54a0ff' },
        { type: 'block', filters: 128, size: 28, color: '#54a0ff' },
        { type: 'block', filters: 256, size: 14, color: '#54a0ff' },
        { type: 'block', filters: 512, size: 7, color: '#54a0ff' },
        { type: 'pool', filters: 512, size: 1, color: '#feca57' },
        { type: 'fc', filters: 1000, size: 1, color: '#1dd1a1' },
    ],
    mobilenet_v2: [
        { type: 'conv', filters: 32, size: 112, color: '#00d2d3' },
        { type: 'block', filters: 16, size: 112, color: '#54a0ff' },
        { type: 'block', filters: 24, size: 56, color: '#54a0ff' },
        { type: 'block', filters: 32, size: 28, color: '#54a0ff' },
        { type: 'block', filters: 64, size: 28, color: '#54a0ff' },
        { type: 'block', filters: 96, size: 14, color: '#54a0ff' },
        { type: 'block', filters: 160, size: 7, color: '#54a0ff' },
        { type: 'conv', filters: 1280, size: 7, color: '#00d2d3' },
        { type: 'pool', filters: 1280, size: 1, color: '#feca57' },
        { type: 'fc', filters: 1000, size: 1, color: '#1dd1a1' },
    ]
};

const LayerBlock = ({ position, layer, index, activation, isActive }) => {
    const width = Math.max(0.5, layer.size / 20);
    const height = Math.max(0.5, layer.size / 20);
    const depth = Math.max(0.2, Math.log2(layer.filters || 1) / 3);

    const meshRef = useRef();

    useFrame((state) => {
        if (meshRef.current) {
            // Idle float
            meshRef.current.position.y = Math.sin(state.clock.elapsedTime + index * 0.5) * 0.1;

            // Activation Pulse
            if (isActive) {
                const pulse = 0.5 + Math.sin(state.clock.elapsedTime * 10) * 0.5; // Very Fast pulse
                meshRef.current.material.emissive.setHex(0xffff00); // Yellow highlight
                meshRef.current.material.emissiveIntensity = 1 + pulse;
                meshRef.current.scale.setScalar(1.2);
            } else if (activation) {
                // Passive display if data is present
                meshRef.current.material.emissive.setHex(0x00ff00);
                meshRef.current.material.emissiveIntensity = 0.2;
                meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
            } else {
                meshRef.current.material.emissive.setHex(0x000000);
                meshRef.current.material.emissiveIntensity = 0;
                meshRef.current.scale.setScalar(1);
            }

        }
    });

    const texture = useMemo(() => {
        if (activation && activation.image) {
            const loader = new THREE.TextureLoader();
            return loader.load(activation.image);
        }
        return null;
    }, [activation]);

    return (
        <group position={position}>
            <mesh ref={meshRef}>
                <boxGeometry args={[depth, height, width]} />
                <meshPhongMaterial
                    color={layer.color}
                    opacity={0.9}
                    transparent
                    shininess={100}
                    map={texture}
                />
            </mesh>
            <lineSegments>
                <edgesGeometry args={[new THREE.BoxGeometry(depth, height, width)]} />
                <lineBasicMaterial color="white" opacity={0.3} transparent />
            </lineSegments>

            <Text
                position={[0, height / 2 + 0.8, 0]}
                fontSize={0.25}
                color="white"
                anchorX="center"
                anchorY="bottom"
                billboard
            >
                {layer.name || layer.type}
            </Text>
            <Text
                position={[0, -height / 2 - 0.4, 0]}
                fontSize={0.2}
                color="gray"
                anchorX="center"
                anchorY="top"
                billboard
            >
                {`${layer.size}x${layer.size}x${layer.filters}`}
            </Text>
        </group>
    );
};

const Connection = ({ start, end, active }) => {
    const points = useMemo(() => [new THREE.Vector3(...start), new THREE.Vector3(...end)], [start, end]);
    return (
        <line>
            <bufferGeometry setFromPoints={points} />
            <lineBasicMaterial color={active ? "#00ff00" : "gray"} opacity={active ? 0.8 : 0.2} transparent linewidth={1} />
        </line>
    )
}

const ModelBuilder = ({ modelName, layerData, activeLayerIndex }) => {
    const layers = ARCHITECTURES[modelName] || ARCHITECTURES['alexnet'];

    let currentX = -(layers.length * 1.5) / 2;
    const layerPositions = [];

    return (
        <group>
            {layers.map((layer, i) => {
                const depth = Math.max(0.2, Math.log2(layer.filters || 1) / 3);
                const spacing = depth + 1.5;
                const pos = [currentX, 0, 0];
                layerPositions.push(pos);
                currentX += spacing;

                // Active Logic
                const isActive = activeLayerIndex === i;
                const activation = layerData && i < layerData.length ? layerData[i] : null;

                // Propagate activation only if it's the active index or if we want to show all (let's show active specially)
                // Actually, let's show all textures if available, but "Pulse" ONLY the active one.

                return <LayerBlock key={i} index={i} position={pos} layer={layer} activation={activation} isActive={isActive} />
            })}

            {layerPositions.map((pos, i) => {
                if (i === layerPositions.length - 1) return null;
                const nextPos = layerPositions[i + 1];
                // Connection active if the flow has passed this point
                const active = activeLayerIndex !== null && i < activeLayerIndex;
                return <Connection key={`line-${i}`} start={[pos[0] + 0.5, 0, 0]} end={[nextPos[0] - 0.5, 0, 0]} active={active} />
            })}
        </group>
    )
}

const ThreeCanvas = ({ modelName, layerData, isProcessing, activeLayerIndex }) => {
    return (
        <Canvas shadows gl={{ antialias: true }} camera={{ position: [0, 5, 20], fov: 50 }}>
            <OrbitControls enableDamping dampingFactor={0.05} minDistance={5} maxDistance={60} />

            <ambientLight intensity={0.4} />
            <spotLight position={[10, 20, 10]} angle={0.3} penumbra={1} intensity={2} castShadow />
            <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4cd137" />

            <Environment preset="night" />

            <group position={[0, 0, 0]}>
                <ModelBuilder modelName={modelName} layerData={layerData} activeLayerIndex={activeLayerIndex} />
            </group>

            <Grid position={[0, -5, 0]} args={[100, 100]} infiniteGrid fadeDistance={50} sectionColor="#444" cellColor="#111" />
        </Canvas>
    )
};

export default ThreeCanvas;
