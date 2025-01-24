import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter'

export default class ExportGltf {
    constructor() {
        this.gltf = new GLTFExporter()
    }

    export(model) {
        const options = {
            binary: false,
            trs: false, // Keep transform, rotation, scale as separate properties
            onlyVisible: true,
            truncateDrawRange: false,
            maxTextureSize: 4096, // Maximum texture size
            animations: [],
            includeCustomExtensions: true,
            useTriangulate: true
        }

        this.gltf.parse(model, (gltf) => {
            // For non-binary export, gltf is a JSON string
            const output = JSON.stringify(gltf, null, 2);
            const blob = new Blob([output], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'scene.gltf';
            a.click();
            URL.revokeObjectURL(url); // Clean up the URL object
        }, options);
    }
}
