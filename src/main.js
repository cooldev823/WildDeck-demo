import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import ExportGltf from './utils/ExportGltf.js'
import PdfExport from './utils/PdfExport.js'
import base from './models/parts/base.glb'
import pillar from './models/parts/pillar.glb'
import platform from './models/parts/platform.glb'
import stair from './models/parts/stair.glb'
import slide from './models/parts/slides.glb'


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

const exporter = new ExportGltf();
const pdfExporter = new PdfExport(scene, renderer);
let modelRef;
let scaleData;
let coordsData;
let pillarsGroup;
// createDeck()

// Add this before the model loader
fetch('/src/data.json')
    .then(response => response.json())
    .then(jsonData => {
        scaleData = jsonData.data;
        coordsData = jsonData.coords;
        console.log("Scale data loaded:", scaleData);
    })
    .catch(error => console.error('Error loading scale data:', error));

// Load 3D Model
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

    // Load base model first
    loader.load(base, (gltf) => {
        baseModel = gltf.scene;
        baseModel.name = 'Base';

        // Create bases at each coordinate and store reference to corresponding pillar position
        Object.entries(data.bases).forEach(([key, coords]) => {
            if (coords && typeof coords === 'object') {
                const baseCopy = baseModel.clone();
                baseCopy.position.set(coords.x || 0, coords.y || 0, coords.z || 0);
                baseCopy.userData.originalPosition = { ...coords }; // Store original position
                basesGroup.add(baseCopy);
            }
        });

        // Load pillar model after bases
        loader.load(pillar, (gltf) => {
            pillarModel = gltf.scene;
            pillarModel.name = 'Pillar';

            // Create pillars at each coordinate
            Object.entries(data.pillars).forEach(([key, coords]) => {
                if (coords && typeof coords === 'object') {
                    const pillarCopy = pillarModel.clone();
                    pillarCopy.position.set(coords.x || 0, coords.y || 0, coords.z || 0);
                    pillarsGroup.add(pillarCopy); // Add to group instead of scene
                }
            });

            scene.add(pillarsGroup); // Add the entire group to the scene
            scalePillars();
            // Load platform model after pillars
            loader.load(platform, (gltf) => {
                platformModel = gltf.scene;
                platformModel.name = 'Platform';

                // Create platform at specified coordinate
                const platformCopy = platformModel.clone();
                platformCopy.position.set(
                    data.platform.x || 0,
                    data.platform.y || -2.115,
                    data.platform.z || -3.451
                );
                scene.add(platformCopy);

                // Load stairs model last
                loader.load(stair, (gltf) => {
                    stairsModel = gltf.scene;
                    stairsModel.name = 'Stairs';

                    // Create stairs at specified coordinate
                    const stairsCopy = stairsModel.clone();
                    console.log("Stairs Coordinates :: ", data.stair);
                    stairsCopy.position.set(
                        data.stair.x || -0.101,
                        data.stair.y || 2.689,
                        data.stair.z || 7.715
                    );
                    scene.add(stairsCopy);

                    // Load and position slide model
                    loader.load(slide, (gltf) => {
                        slideModel = gltf.scene;
                        slideModel.name = 'Slide';

                        // Create slide at specified coordinate
                        const slideCopy = slideModel.clone();
                        slideCopy.position.set(
                            data.sliders.x || 0,
                            data.sliders.y || -2.115,
                            data.sliders.z || 0
                        );
                        scene.add(slideCopy);
                    });
                });
            });
        });
    });
}

function scalePillars() {
    if (!pillarsGroup || !scaleData) return;

    const scaleOffset = 6; // Scaling multiplier for pillar height
    const basesGroup = scene.getObjectByName('BasesGroup');
    if (!basesGroup) return;

    pillarsGroup.children.forEach((pillarGroup, index) => {
        if (!pillarGroup.children[0]) return;

        const pillarMeshContainer = pillarGroup.children[0];

        // Get the original pillar position
        const originalPillarPos = pillarGroup.position.clone();

        // Get scale values from scaleData
        const pillarScale = scaleData.Pillar;

        // Scale the pillar using data from scaleData
        pillarMeshContainer.traverse((child) => {
            if (child.isMesh) {
                child.scale.set(
                    pillarScale.scaleX,
                    pillarScale.scaleY, // Apply scaleOffset to height only
                    pillarScale.scaleZ * scaleOffset
                );
            }
        });

        // Calculate pillar height after scaling
        const bbox = new THREE.Box3().setFromObject(pillarMeshContainer);
        const pillarHeight = bbox.max.y - bbox.min.y;

        // Find and adjust corresponding base
        if (basesGroup.children[index]) {
            const base = basesGroup.children[index];
            const baseScale = scaleData.Base;

            // Scale the base
            base.traverse((child) => {
                if (child.isMesh) {
                    child.scale.set(
                        baseScale.scaleX,
                        baseScale.scaleY,
                        baseScale.scaleZ
                    );
                }
            });

            // Calculate base height after scaling
            const baseBbox = new THREE.Box3().setFromObject(base);
            const baseHeight = baseBbox.max.y - baseBbox.min.y;

            // Position base below the pillar with an additional offset of 0.085
            const basePosition = originalPillarPos.clone();
            basePosition.y = originalPillarPos.y - (pillarHeight / 2) - (baseHeight / 2) - 14.8;
            base.position.copy(basePosition);
        }
    });
}

// Add keyboard event listener before animate()
window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'o') {
        scaleModelParts();
    }
});

window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'p') {
        exporter.export(modelRef);
    }
});

window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'i') {
        pdfExporter.exportImageHandler();
    }
});



animate();

