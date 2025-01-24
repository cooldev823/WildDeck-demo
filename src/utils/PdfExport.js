import { PerspectiveCamera, WebGLRenderTarget, LinearFilter, RGBAFormat, OrthographicCamera } from 'three'
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

const WIDTH = 1024;
const HEIGHT = 1024;

export default class PdfExport {
    scene
    renderer
    labelRenderer
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;

        this.renderTarget = new WebGLRenderTarget(WIDTH, HEIGHT, {
            minFilter: LinearFilter,
            magFilter: LinearFilter,
            format: RGBAFormat,
            preserveDrawingBuffer: true
        });
        this.cameras = []
        this.setupCameras();

        // Add CSS2D renderer
        this.labelRenderer = new CSS2DRenderer();
        this.labelRenderer.setSize(WIDTH, HEIGHT);
        this.labelRenderer.domElement.style.position = 'absolute';
        this.labelRenderer.domElement.style.top = '0';
        this.labelRenderer.domElement.style.pointerEvents = 'none';
        // Hide the label renderer element but keep it in DOM
        this.labelRenderer.domElement.style.visibility = 'hidden';
        document.body.appendChild(this.labelRenderer.domElement);
    }


    setupCameras() {
        // Camera setup
        const directions = [
            { pos: [15, 0, 0], lookAt: [0, 0, 0] }, // Right
            { pos: [-15, 0, 0], lookAt: [0, 0, 0] }, // Left
            { pos: [0, 15, 0], lookAt: [0, 0, 0] }, // Top
            { pos: [0, -15, 0], lookAt: [0, 0, 0] }, // Bottom
            { pos: [0, 0, 15], lookAt: [0, 0, 0] }, // Front
            { pos: [0, 0, -15], lookAt: [0, 0, 0] } // Back
        ];

        directions.forEach((dir) => {
            // OrthographicCamera parameters: left, right, top, bottom, near, far
            const camera = new OrthographicCamera(-20, 20, 20, -20, 0.1, 100);
            camera.position.set(...dir.pos);
            camera.lookAt(...dir.lookAt);
            this.cameras.push(camera);
        });
    }

    async exportImage(camera, index) {
        // Store original renderer size
        const originalWidth = this.renderer.domElement.width;
        const originalHeight = this.renderer.domElement.height;

        // Set size for export
        this.renderer.setSize(WIDTH, HEIGHT);
        this.labelRenderer.setSize(WIDTH, HEIGHT);

        // Render 3D scene to render target
        const currentRenderTarget = this.renderer.getRenderTarget();
        this.renderer.setRenderTarget(this.renderTarget);
        this.renderer.clear();
        this.renderer.render(this.scene, camera);

        // Get the pixel data directly from the render target's texture
        const canvas = document.createElement('canvas');
        canvas.width = WIDTH;
        canvas.height = HEIGHT;
        const context = canvas.getContext('2d');

        // Render directly to the canvas
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, camera);

        // Copy the renderer's canvas to our export canvas
        context.drawImage(this.renderer.domElement, 0, 0);

        // Render labels
        this.labelRenderer.render(this.scene, camera);

        // Restore original sizes
        this.renderer.setSize(originalWidth, originalHeight);
        this.labelRenderer.setSize(originalWidth, originalHeight);

        // Instead of downloading, return the canvas promise
        return new Promise((resolve, reject) => {
            html2canvas(this.labelRenderer.domElement, {
                backgroundColor: null,
                logging: true,
                scale: 1
            }).then(labelCanvas => {
                context.drawImage(labelCanvas, 0, 0);
                resolve(canvas);
            }).catch(error => {
                reject(error);
            });
        });
    }

    async exportImageHandler() {

        if (this._isExporting) {
            console.log('Export already in progress, skipping');
            return;
        }

        this._isExporting = true;

        try {
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const margin = 10; // margin in mm
            const imageSize = pageWidth - (2 * margin);

            for (let i = 0; i < this.cameras.length; i++) {
                await new Promise(resolve => setTimeout(resolve, 1000));

                const canvas = await this.exportImage(this.cameras[i], i);
                const imageData = canvas.toDataURL('image/png');

                // Add new page if not first image
                if (i > 0) {
                    pdf.addPage();
                }

                // Add camera view label
                const viewLabels = ['Right View', 'Left View', 'Top View', 'Bottom View', 'Front View', 'Back View'];
                pdf.setFontSize(16);
                pdf.text(viewLabels[i], pageWidth / 2, margin, { align: 'center' });

                // Add image centered on page
                pdf.addImage(
                    imageData,
                    'PNG',
                    margin,
                    margin + 10,
                    imageSize,
                    imageSize
                );
            }

            // Save the PDF
            pdf.save('3d_model_views.pdf');
        } finally {
            this._isExporting = false;
            console.log('Export process completed');
        }
    }
}