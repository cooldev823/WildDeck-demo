import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import ExportGltf from './utils/ExportGltf.js'
import PdfExport from './utils/PdfExport.js'
import pillar from './models/parts/pillar_3.glb'
import platform from './models/parts/platform__01.glb'
import stair from './models/parts/stirs_01.glb'


// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x242424);

// Camera setup
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 10, 45);

// Renderer setup
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.getElementById('app').appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 5, 5);
scene.add(directionalLight);

// Orbit controls setup
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = true; // Disable zoom
controls.enablePan = true; // Disable panning
controls.enableDamping = true; // Add smooth damping effect
controls.dampingFactor = 0.05;

const exportPdfButton = document.getElementById('exportPdf');
const exportGltfButton = document.getElementById('exportGltf');

const exporter = new ExportGltf();
const pdfExporter = new PdfExport(scene, renderer);
let modelRef;
let scaleData;
let coordsData;
let pillarsGroup;
let globalPillarHeight = 0;
let stairsCopy;
let platformCopy;
let completeModelGroup;


// Add this before the model loader
fetch('/src/data.json')
    .then(response => response.json())
    .then(jsonData => {
        scaleData = jsonData.data;
        coordsData = jsonData.coords;
        console.log("Scale data loaded:", scaleData);
        loadModel()
    })
    .catch(error => console.error('Error loading scale data:', error));

// Load 3D Model

function loadModel() {
    const loader = new GLTFLoader();
    loader.load(
        '/src/models/Model_with_Stairs.glb', // Replace with your model path
        (gltf) => {
            const model = gltf.scene;

            model.visible = false;
            // Center the model
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            model.position.sub(center);

            // Log world position and pivot for each child in the model
            let baseCount = 0;
            let pillarCount = 0;
            let platformCount = 0;
            let stairsCount = 0;
            let slideCount = 0;
            const baseCoords = {};
            const pillarCoords = {};
            const platformCoords = {};
            const stairsCoords = {};
            const slideCoords = {};

            model.traverse((child) => {
                if (child.isMesh) {

                    // child.visible = false;

                    const worldPosition = new THREE.Vector3();
                    child.getWorldPosition(worldPosition);

                    // Check if mesh is a Base
                    if (child.name.includes('Base_')) {
                        baseCount++;
                        baseCoords[child.name] = {
                            worldPosition: {
                                x: worldPosition.x,
                                y: worldPosition.y,
                                z: worldPosition.z
                            },
                            pivot: {
                                x: child.position.x,
                                y: child.position.y,
                                z: child.position.z
                            }
                        };
                    }

                    // Check if mesh is a Pillar
                    if (child.name.includes('Pillar_')) {
                        pillarCount++;
                        pillarCoords[child.name] = {
                            worldPosition: {
                                x: worldPosition.x,
                                y: worldPosition.y,
                                z: worldPosition.z
                            },
                            pivot: {
                                x: child.position.x,
                                y: child.position.y,
                                z: child.position.z
                            }
                        };
                    }

                    // Check if mesh is a Platform
                    if (child.name.includes('Platform')) {
                        platformCount++;
                        platformCoords[child.name] = {
                            worldPosition: {
                                x: worldPosition.x,
                                y: worldPosition.y,
                                z: worldPosition.z
                            },
                            pivot: {
                                x: child.position.x,
                                y: child.position.y,
                                z: child.position.z
                            }
                        };
                    }

                    // Check if mesh is Stairs
                    if (child.name.includes('Stairs_')) {
                        stairsCount++;
                        stairsCoords[child.name] = {
                            worldPosition: {
                                x: worldPosition.x,
                                y: worldPosition.y,
                                z: worldPosition.z
                            },
                            pivot: {
                                x: child.position.x,
                                y: child.position.y,
                                z: child.position.z
                            }
                        };
                    }

                    // Check if mesh is a Slide
                    if (child.name.includes('Slides_')) {
                        slideCount++;
                        slideCoords[child.name] = {
                            worldPosition: {
                                x: worldPosition.x,
                                y: worldPosition.y,
                                z: worldPosition.z
                            },
                            pivot: {
                                x: child.position.x,
                                y: child.position.y,
                                z: child.position.z
                            }
                        };
                    }
                }
            });

            // createDeck(pillarCoords, baseCoords, platformCoords, stairsCoords, slideCoords);
            createDeck(coordsData);
            // console.log(`Total Bases: ${baseCount}`);
            // console.log(`Total Pillars: ${pillarCount}`);
            // console.log('Base Coordinates:', baseCoords);
            // console.log('Pillar Coordinates:', pillarCoords);
            // console.log('Platform Coordinates:', platformCoords);
            // console.log('Stairs Coordinates:', stairsCoords);
            // console.log('Slide Coordinates:', slideCoords);

            // Store model reference
            modelRef = model;

            // Adjust model scale if needed
            const scale = 1.0; // Adjust this value as needed
            model.scale.set(scale, scale, scale);

            console.log("Model :: ", model);
            scene.add(model);
        },
        (progress) => {
            console.log('Loading progress:', (progress.loaded / progress.total * 100) + '%');
        },
        (error) => {
            console.error('Error loading model:', error);
        }
    );
}

// Handle window resize
window.addEventListener('resize', onWindowResize, false);

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    controls.update(); // Required for damping
    renderer.render(scene, camera);
}

// Replace the existing scaleModelParts function
function scaleModelParts() {
    if (!modelRef || !scaleData) return;
    let pillarHeight = 0;
    let platformGroup = null;
    let slidesGroup = null;
    let stairsGroup = null;
    modelRef.traverse((child) => {
        if (child.isMesh) {
            // Check if child name includes any of the scale data keys
            for (const key in scaleData) {
                if (child.name.includes(key)) {
                    const meshScale = scaleData[key];
                    child.scale.set(
                        meshScale.scaleX,
                        meshScale.scaleY,
                        meshScale.scaleZ
                    );

                    // Get dimensions after scaling
                    const bbox = new THREE.Box3().setFromObject(child);
                    const dimensions = new THREE.Vector3();
                    bbox.getSize(dimensions);

                    // console.log(`Scaled ${child.name} using ${key} scale:`, child);

                    // Store pillar height when we find a pillar
                    if (child.name.includes('Pillar')) {
                        pillarHeight = dimensions.y;
                        // console.log('Pillar dimensions:', {
                        //     width: dimensions.x,
                        //     height: dimensions.y,
                        //     depth: dimensions.z
                        // });
                    }

                    break; // Stop checking once we find a match
                }
            }
        }

        // Store references to groups we need
        if (child.name.includes('PlatformGroup')) {
            platformGroup = child;
            console.log('PlatformGroup found:', child);
        }
        if (child.name.includes('SlidesGroup')) {
            slidesGroup = child;
            console.log('SlidesGroup found:', child);
        }
        if (child.name.includes('StairsGroup')) {
            stairsGroup = child;
            console.log('StairsGroup found:', child);
        }


    });

    // Set PlatformGroup position after getting pillar height
    if (platformGroup) {
        platformGroup.position.y = pillarHeight;
        console.log('Set PlatformGroup Y position to:', pillarHeight);

        // Get SlidesGroup height and set it as platform height
        if (slidesGroup) {
            const slidesBbox = new THREE.Box3().setFromObject(slidesGroup);
            const slidesHeight = slidesBbox.max.y - slidesBbox.min.y;
            slidesGroup.position.y = slidesHeight - (4.047 / 2);
            stairsGroup.position.y = slidesHeight - (3.547 * 2);
            console.log('Updated PlatformGroup Y position to slides height:', slidesHeight);
        }
    }
}

// function createDeck(pillarCoords, baseCoords, platformCoords, stairsCoords, slideCoords) {
function createDeck(data) {
    console.log("Data :: ", data);
    const loader = new GLTFLoader();
    let baseModel, pillarModel, platformModel, stairsModel, slideModel;

    // Create groups
    pillarsGroup = new THREE.Group();
    pillarsGroup.name = 'PillarsGroup';

    // Add a new group for bases
    const basesGroup = new THREE.Group();
    basesGroup.name = 'BasesGroup';
    scene.add(basesGroup); // Add to scene early so we can reference it

    // Create the complete model group
    completeModelGroup = new THREE.Group();
    completeModelGroup.name = 'CompleteModelGroup';
    scene.add(completeModelGroup);

    // Modify the loader chain to add objects to the group

    loader.load(pillar, (gltf) => {
        pillarModel = gltf.scene;
        pillarModel.name = 'Pillar';

        Object.entries(data.pillars).forEach(([key, coords]) => {
            if (coords && typeof coords === 'object') {
                const pillarCopy = pillarModel.clone();
                pillarCopy.position.set(coords.x || 0, coords.y || 0, coords.z || 0);
                pillarsGroup.add(pillarCopy);
            }
        });

        completeModelGroup.add(pillarsGroup); // Add pillars to complete group
        scalePillars();

        loader.load(platform, (gltf) => {
            platformModel = gltf.scene;
            platformModel.name = 'Platform';

            platformCopy = platformModel.clone();
            platformCopy.position.set(
                data.platform.x || 0,
                data.platform.y || -2.115,
                data.platform.z || -3.451
            );
            completeModelGroup.add(platformCopy); // Add platform to complete group

            loader.load(stair, (gltf) => {
                stairsModel = gltf.scene;
                stairsModel.name = 'Stairs';

                stairsCopy = stairsModel.clone();
                stairsCopy.position.set(
                    data.stair.x || -0.101,
                    data.stair.y || 2.689,
                    data.stair.z || 7.715
                );

                scalePlatform();
                addRailings();
            });
        });
    });
}



function scalePillars() {
    if (!pillarsGroup || !scaleData) return;

    pillarsGroup.children.forEach((pillarGroup, index) => {
        if (!pillarGroup.children[0]) return;

        const pillarMeshContainer = pillarGroup.children[0];
        const originalPillarPos = pillarGroup.position.clone();
        const pillarScale = scaleData.Pillar;

        // Separate pillar and base meshes
        let pillarMesh, baseMesh;
        pillarMeshContainer.traverse((child) => {
            if (child.isMesh) {
                if (child.name.includes('Base_03')) {
                    baseMesh = child;
                } else {
                    pillarMesh = child;
                }
            }
        });

        // Scale only the pillar mesh
        if (pillarMesh) {
            pillarMesh.scale.set(
                pillarScale.scaleX,
                pillarScale.scaleY,
                pillarScale.scaleZ
            );
        }

        // Calculate pillar dimensions after scaling
        if (pillarMesh) {
            const bbox = new THREE.Box3().setFromObject(pillarMesh);
            const pillarHeight = bbox.max.y - bbox.min.y;
            const pillarDepth = bbox.max.z - bbox.min.z;

            // Store the height of the first pillar we process
            if (index === 0) {
                globalPillarHeight = pillarHeight;
                console.log("Global Pillar Height :: ", globalPillarHeight);
            }
            // Adjust base position based on pillar scale
            if (baseMesh) {
                // Adjust base position to match pillar's scaled depth
                const baseBox = new THREE.Box3().setFromObject(baseMesh);
                const baseDepth = baseBox.max.z - baseBox.min.z;
                baseMesh.position.y = bbox.min.y;
            }
        }
    });
}

function scalePlatform() {
    if (!platformCopy || !scaleData) return;

    // Store original platform dimensions before scaling
    const originalBox = new THREE.Box3().setFromObject(platformCopy);
    const originalSize = originalBox.getSize(new THREE.Vector3());
    const originalCenter = originalBox.getCenter(new THREE.Vector3());

    // Apply platform scaling
    const platformScale = scaleData.Platform;
    platformCopy.scale.set(
        platformScale.scaleX,
        platformScale.scaleY,
        platformScale.scaleZ
    );

    // Get new platform dimensions after scaling
    const newBox = new THREE.Box3().setFromObject(platformCopy);
    const newSize = newBox.getSize(new THREE.Vector3());
    const newCenter = newBox.getCenter(new THREE.Vector3());

    // Adjust pillars position based on platform scale
    if (pillarsGroup) {
        pillarsGroup.children.forEach((pillar) => {
            const pillarPos = pillar.position;
            // Handle X-axis scaling as before
            if (Math.abs(pillarPos.x) > 0.1) {
                pillarPos.x *= platformScale.scaleX;
            }
            // Improved Z-axis scaling
            if (Math.abs(pillarPos.z) > 0.1) {
                // Calculate relative position from center
                const relativeZ = pillarPos.z - originalCenter.z;
                // Scale the relative position
                const newRelativeZ = relativeZ * platformScale.scaleZ;
                // Apply new position
                pillarPos.z = newCenter.z + newRelativeZ;
            }
        });
    }

    // Update stairs position and recreate them
    if (stairsCopy) {
        console.log("stairsCopy :: ", stairsCopy);
        const stairsPos = stairsCopy.position;
        // Calculate new Z position based on platform edge
        if (stairsPos.z > 0) {
            stairsPos.z = newBox.max.z + 0.5; // Add small offset
        } else if (stairsPos.z < 0) {
            stairsPos.z = newBox.min.z - 0.5; // Add small offset
        }

        // Scale X position proportionally
        if (Math.abs(stairsPos.x) > 0.1) {
            stairsPos.x *= platformScale.scaleX;
        }

        // Update Y position based on platform height
        stairsPos.y = newBox.max.y;
        setStairs(stairsPos);
    }
}

function setStairs(stairsPos) {
    console.log("Stairs Position :: ", stairsPos);
    if (!stairsCopy || !globalPillarHeight) return;

    const totalRise = globalPillarHeight;
    console.log("Total rise (pillar height):", totalRise);

    const standardStepRise = 0.3; // meters
    const standardStepRun = 0.6;  // meters

    const numSteps = Math.ceil(totalRise / standardStepRise);
    const actualStepRise = totalRise / numSteps;

    // Clear existing stairs group if it exists
    completeModelGroup.traverse((object) => {
        if (object.name === 'StairsGroup') {
            completeModelGroup.remove(object);
        }
    });

    // Create new stairs group
    const stairsGroup = new THREE.Group();
    stairsGroup.name = 'StairsGroup';

    // Get the starting position
    const startX = stairsPos ? stairsPos.x : stairsCopy.position.x;
    const startY = stairsPos ? stairsPos.y : stairsCopy.position.y;
    const startZ = stairsPos ? stairsPos.z : stairsCopy.position.z;
    console.log("Start position:", { x: startX, y: startY, z: startZ });

    // Determine direction of stairs based on position
    const isPositiveZ = stairsPos && stairsPos.z < 0;
    const runDirection = isPositiveZ ? -1 : 1;
    console.log("Run direction:", runDirection);

    // Use the existing stairsCopy as our base model
    const baseStep = stairsCopy.clone();
    // Reset base step position and rotation
    baseStep.position.set(0, 0, 0);
    baseStep.rotation.set(0, 0, 0);
    baseStep.updateMatrix();

    for (let i = 0; i < numSteps; i++) {
        const stepModel = baseStep.clone();

        // Calculate new position - starting from top and moving down
        const xPos = startX;
        const yPos = startY - (i * actualStepRise);
        const zPos = startZ + (i * standardStepRun * runDirection);

        stepModel.position.set(xPos, yPos, zPos);
        stepModel.updateMatrix();
        stairsGroup.add(stepModel);
    }

    // Add stairsGroup to completeModelGroup instead of scene
    completeModelGroup.add(stairsGroup);
    console.log("Final stairs group:", stairsGroup);
}

function addRailings() {
    if (!platformCopy) return;

    const bbox = new THREE.Box3().setFromObject(platformCopy);
    const padding = 0.5; // Adjust this value to move railings inward/outward

    const vertices = [
        new THREE.Vector3(bbox.min.x + padding, 4, bbox.min.z + padding),
        new THREE.Vector3(bbox.max.x - padding, 4, bbox.min.z + padding),
        new THREE.Vector3(bbox.max.x - padding, 4, bbox.max.z - padding),
        new THREE.Vector3(bbox.min.x + padding, 4, bbox.max.z - padding),
    ];

    const edgeGeometry = new THREE.BufferGeometry();
    const points = [];

    // Connect vertices to form a closed loop
    for (let i = 0; i < vertices.length; i++) {
        const currentVertex = vertices[i];
        const nextVertex = vertices[(i + 1) % vertices.length];
        points.push(currentVertex, nextVertex);
    }

    edgeGeometry.setFromPoints(points);
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xff0000 });
    const edgeLines = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    // scene.add(edgeLines);
}

// Add keyboard event listener before animate()
// window.addEventListener('keydown', (event) => {
//     if (event.key.toLowerCase() === 'o') {
//         scaleModelParts();
//     }
// });

// window.addEventListener('keydown', (event) => {
//     if (event.key.toLowerCase() === 'p') {
//         exporter.export(completeModelGroup);
//     }
// });

exportPdfButton.addEventListener('click', () => {
    pdfExporter.exportImageHandler();
});

exportGltfButton.addEventListener('click', () => {
    exporter.export(completeModelGroup);
});



animate();

